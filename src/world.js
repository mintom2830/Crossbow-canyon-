// The living world: streamed terrain chunks with grass, flowers, trees, rocks, breakable props and
// landmarks; rivers with bridges and waterfalls; sky, sun, fog, clouds and weather; and the impact
// effects (dust, splashes, ground marks, falling leaves). Everything off-screen is recycled.
import * as THREE from 'three';
import { hash2, fbm, rng, smooth } from './noise.js';
import { toonGradient, canvasTex, splitGeo, part, merge } from './geo.js';
import * as T from './terrain.js';
import * as M from './models.js';
import { MESHY, meshyMat } from './meshy.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createDebris } from './debris.js';
import { boxPoints, cylPoints, hullPoints, exchange } from './physics.js';
import { slotsIn } from './discover.js';
import { NO_LINE, noLine } from './look.js';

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
    shake: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, shakeH: { value: [1, 1, 1, 1] },
    trail: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0)) },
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
  // Painterly ground: soft patches of lighter, darker and sun-dried colour at two sizes (two turned, scaled samples
  // of the same blob texture), so fields, sand and snow aren't one flat colour. Grass blades follow the patches.
  const PATCH_FRAG = `{
    vec2 pw = vWP.xz;
    float pn1 = texture2D(uCloudTex, pw / 150.0 + vec2(0.37, 0.11)).r;
    float pn2 = texture2D(uCloudTex, mat2(0.8, -0.6, 0.6, 0.8) * pw / 23.0 + vec2(0.71, 0.29)).r;
    float pn3 = texture2D(uCloudTex, mat2(0.6, 0.8, -0.8, 0.6) * pw / 5.5).r;
    diffuseColor.rgb *= 0.86 + 0.16 * pn1 + 0.1 * pn2 + 0.06 * pn3;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.14, 1.04, 0.7), 0.5 * smoothstep(0.25, 0.85, pn2) * (1.0 - pn1));
  }\n`;
  const addU = (sh, keys) => { for (const k of keys) sh.uniforms['u' + k[0].toUpperCase() + k.slice(1)] = U[k]; };

  // ---------- Materials ----------
  // (MeshToonMaterial takes no flatShading option, but the renderer honours the flag: faceted low-poly look)
  const toon = ({ flatShading, ...extra } = {}) => { const m = new THREE.MeshToonMaterial({ gradientMap: GRAD, vertexColors: true, ...extra }); if (flatShading) m.flatShading = true; return m; };
  // Ground: toon shading plus moving cloud shadows.
  const terrainMat = toon();
  terrainMat.onBeforeCompile = sh => {
    addU(sh, ['cloudTex', 'cloudOff', 'cloudAmt']);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = CLOUD_PARS + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + CLOUD_FRAG + PATCH_FRAG);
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
  // Trees sway in the wind (more at the top), each branch on its own rhythm, and spring away from a hit and
  // back (the trunk shuddering after a hard one): uShake holds each shaken tree's spot and how far its top is
  // pushed right now (worked out as damped springs in update), uShakeH its height.
  const swayPatch = (mat, key) => {
    mat.onBeforeCompile = sh => {
      addU(sh, ['time', 'wind', 'shake', 'shakeH']);
      sh.vertexShader = 'uniform float uTime; uniform vec3 uWind; uniform vec4 uShake[4]; uniform float uShakeH[4];\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec3 root = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float hh = max(position.y - 1.0, 0.0);
          float ph = root.x * 0.11 + root.z * 0.07;
          float s = sin(uTime * 1.4 + ph) * 0.6 + sin(uTime * 2.9 + ph * 1.7) * 0.25 + 0.35;
          transformed.xz += uWind.xy * uWind.z * s * hh * min(hh, 5.0) * 0.014;
          float br = hh * min(hh, 4.0) * 0.0045 * (0.45 + uWind.z);
          transformed.x += sin(uTime * 2.3 + position.x * 1.9 + position.y * 0.8 + ph * 3.0) * br;
          transformed.z += cos(uTime * 1.9 + position.z * 1.7 + position.y * 0.6 + ph * 2.0) * br;
          transformed.y += sin(uTime * 2.6 + position.x * 1.3 + position.z * 1.1) * br * 0.4;
          float sc = length(instanceMatrix[0].xyz);
          mat3 toLocal = transpose(mat3(instanceMatrix)) / (sc * sc);
          for (int i = 0; i < 4; i++) {
            vec4 S = uShake[i];
            float m = 1.0 - step(0.8, distance(root.xz, S.xy));
            float k = m * pow(clamp(position.y * sc / uShakeH[i], 0.0, 1.4), 1.6);
            transformed += toLocal * vec3(S.z, 0.0, S.w) * k;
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
      addU(sh, ['time', 'wind', 'push', 'trail', 'shock', 'fade', 'cloudTex', 'cloudOff', 'cloudAmt']);
      let vs = 'uniform float uTime; uniform vec3 uWind; uniform vec4 uPush[4]; uniform vec4 uTrail[16]; uniform vec4 uShock; uniform vec2 uFade; varying vec3 vWP;\n' + (petals ? 'attribute float aPetal;\n' : '') + sh.vertexShader;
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
        for (int i = 0; i < 16; i++) {
          vec4 P = uTrail[i];
          if (P.z <= 0.0) continue;
          vec2 d = root.xz - P.xy; float dist = length(d);
          float f = (1.0 - smoothstep(P.z * 0.3, P.z, dist)) * P.w;
          wp.xz += (d / max(dist, 0.001)) * f * bend * (0.25 + hw * 0.9);
          wp.y -= max(f, 0.0) * bend * hw * 0.55;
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
      sh.fragmentShader = CLOUD_PARS + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + CLOUD_FRAG + PATCH_FRAG)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>' + NO_LINE); // (grass and flowers get no outline)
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
  // so reaching a new area doesn't stutter. Only while no throw is under way (ctx.calm): one model can take
  // 20 ms on a phone, and a hitch then would be seen.
  const warm = [...Object.keys(M.TREE_DEFS).flatMap(t => [() => M.treeGeo(t, 1), () => M.treeGeo(t, 0)]),
    ...Object.keys(M.PROP_DEFS).map(t => () => M.propGeo(t)), ...[...new Set(BIOMES.flatMap(b => b.landmarks.map(l => l[0])))].map(t => () => M.landmark(t))];

  // ---------- Building the world a slice at a time ----------
  // A new stretch of land (its ground, trees, rocks, props, grass) takes tens of milliseconds to work out on a phone,
  // far more than one frame has. So the builders below are generators: they pause (yield) once this frame's time
  // for building is used up and carry on next frame, and a throw racing over new land never stalls a frame.
  // Pauses only fall between whole items, so the shared scratch results of the terrain lookups never straddle one.
  let sliceEnd = Infinity;
  const late = () => performance.now() > sliceEnd;
  function drain(gen) { // run a builder to the end right now (loading, and land needed on screen at once)
    const keep = sliceEnd; sliceEnd = Infinity;
    try { let r; while (!(r = gen.next()).done); return r.value; } finally { sliceEnd = keep; }
  }

  // ---------- Terrain chunks ----------
  function* terrainGeo(ci, lod) {
    const xs = COLS[lod], nx = xs.length, dz = ROWSTEP[lod], nr = Math.round(CH / dz) + 1, z0 = ci * CH;
    const H = new Float32Array((nr + 2) * nx);
    for (let r = -1; r <= nr; r++) { if (late()) yield; const z = z0 + r * dz; for (let c = 0; c < nx; c++) H[(r + 1) * nx + c] = T.terrainH(xs[c], z); }
    const nv = nr * nx + 2 * nx;
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    for (let r = 0; r < nr; r++) {
      if (late()) yield;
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
  function* populate(ch) {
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
      if (late()) yield;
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
    // the discoveries along the lane (trees, rocks and props keep clear of them)
    const discs = ch.discs = planDiscs(ch, ao, clear);

    // now and then a giant springy toadstool (the Meshy mushroom, grown huge) beside the lane in the meadows
    if (trampMat && Wc[0] > 0.5 && ch.ci >= 2 && hash2(ch.ci, 91) < 0.2) {
      const side = R() < 0.5 ? -1 : 1, x = side * (4 + R() * 10), z = z0 + 6 + R() * (CH - 12);
      if (!nearRiver(x, z, 6) && !T.onLake(x, z, 1.5) && clear(x, z, 3) && quickSlope(x, z) < 1.3) {
        const d = M.PROP_DEFS.mushroom, cap = d.cap, s = 2.5 + R() * 0.6, yaw = R() * 6.28, gy = T.groundHeight(x, z) - 0.05;
        const mesh = new THREE.Mesh(d.geo, trampMat);
        mesh.position.set(x, gy, z); mesh.rotation.y = yaw; mesh.scale.setScalar(s); mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
        const cs = Math.cos(yaw), sn = Math.sin(yaw), cx = x + (cap.x * cs + cap.z * sn) * s, cz = z + (-cap.x * sn + cap.z * cs) * s, hs = cap.top * s * 0.32;
        (ch.tramps = ch.tramps || []).push({ cx, cz, r: cap.r * s, top: gy + cap.top * s, mesh, s, tramp: true });
        ch.boxes.push({ x: cx, y: gy + hs, y0: gy + hs, z: cz, hx: cap.r * s * 0.28, hy: hs, hz: cap.r * s * 0.28 }); // the stalk
        ch.excl.push([x, z, cap.r * s + 1.5]);
        ao.push([cx, cz, cap.r * s * 1.1]);
      }
    }

    // trees
    const trees = {};
    for (let bi = 0; bi < 5; bi++) {
      if (Wc[bi] < 0.01) continue;
      for (const [type, n0] of BIOMES[bi].trees) {
        const n = Math.round(n0 * Wc[bi] * (0.8 + R() * 0.4));
        for (let i = 0; i < n; i++) {
          if ((i & 7) === 7 && late()) yield;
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
    for (const d of discs) if (d.trees) for (const t of d.trees) (trees[t.type] = trees[t.type] || []).push(t); // (the bushes hiding the secret chest)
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
        if ((i & 7) === 7 && late()) yield;
        const side = R() < 0.5 ? -1 : 1, z = z0 + R() * CH, x = side * (LANE + 3 + Math.pow(R(), 1.5) * 150);
        if (!clear(x, z) || nearRiver(x, z, 2) || T.terrainH(x, z) < WL + 0.3 || (T.LK.L && T.LK.d < 1.3)) continue;
        const s = 0.35 + Math.pow(R(), 2.2) * 2.4, pb = T.pickBiome(x, z);
        rocks.push({ x, y: T.terrainH(x, z) - 0.1 * s, z, s, yaw: R() * 6.28, col: BIOMES[pb].col.rock, b: 0.9 + R() * 0.2, painted: !!rockTexMat && pb <= 1, breakable: s < 0.85 });
      }
    }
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
        if ((sgi & 3) === 3 && late()) yield;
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
        if (nearRiver(x, z, 7) || !clear(x, z, 1)) continue;
        const type = propType(x, z), s = 0.9 + R() * 0.3, p = addProp(type, x, z, R() * 6.28, s);
        if (type === 'crate' && R() < 0.4) addProp('crate', x + (R() - 0.5) * 0.2, z + (R() - 0.5) * 0.2, R() * 6.28, s * 0.9, p.gy + 1.0 * s + 0.5 * s * 0.9 - 0.5 * s * 0.9).base = p;
      }
    }
    let groupsK = 0; for (let i = 0; i < 5; i++) groupsK += Wc[i] * (BIOMES[i].propGroups || 1);
    for (let i = 0, n = Math.round((2 + Math.floor(R() * 4)) * groupsK); i < n; i++) { // little groups beside the lane
      const side = R() < 0.5 ? -1 : 1, x = side * (LANE + 5 + R() * 22), z = z0 + R() * CH;
      if (nearRiver(x, z, 4) || !clear(x, z) || quickSlope(x, z) > 1.8) continue;
      const type = propType(x, z);
      if (late()) yield;
      for (let k = 0, m = 1 + Math.floor(R() * 3); k < m; k++) addProp(type, x + (R() - 0.5) * 3, z + (R() - 0.5) * 3, R() * 6.28, 0.85 + R() * 0.35);
    }
    for (const d of discs) if (d.props) d.props.forEach(([type, x, z, yaw, s], i) => { const p = addProp(type, x, z, yaw, s); if (!i) d.p = p; });
    const byType = {};
    for (const p of props) (byType[p.type] = byType[p.type] || []).push(p);
    for (const [type, list] of Object.entries(byType)) {
      const geo = M.propGeo(type);
      const mesh = instanced(geo, propMatFor(M.PROP_DEFS[type]) || (geo.attributes.aGlow ? propGlowMat : propMat), list, (p, m) => composeYaw(p.x, p.gy + p.def.base * p.s, p.z, p.yaw, p.s, p.s, p.s, m), null, true);
      ch.propMeshes.push(mesh);
    }
    ch.props = props;
    if (knollMat && Wc[0] > 0.5 && ch.ci > 0) yield* addKnolls(ch, R);
  }
  // Rolling hills: the Meshy hill module draped over the valley sides (stretched up), so only its painted
  // mounds rise out of the ground, with soft uneven edges where they sink back in. Far off the lane, where
  // nothing thrown ever lands: they are only for the view.
  function* addKnolls(ch, R) {
    const src = MESHY.hills.parts.hi;
    for (let i = 0, n = R() < 0.6 ? 1 : 2; i < n; i++) {
      const side = R() < 0.5 ? -1 : 1, W = 70 + R() * 50, x = side * (125 + W * 0.4 + R() * 110), z = ch.z0 + R() * CH, yaw = R() * 6.28;
      if (!ch.excl.every(([ex, ez, er]) => (x - ex) ** 2 + (z - ez) ** 2 > (er + W * 0.7) ** 2) || nearRiver(x, z, W * 0.8)) continue;
      const g = src.clone(), p = g.attributes.position, cs = Math.cos(yaw), sn = Math.sin(yaw), up = 2.2 + R() * 1.2;
      const col = new Float32Array(p.count * 3), avg = MESHY.hills.ex.avg || [0.15, 0.25, 0.04];
      for (let k = 0; k < p.count; k++) {
        if ((k & 63) === 63 && late()) yield;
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

  function* addGrass(ch) {
    const R = rng(ch.ci * 4721 + 77), z0 = ch.z0, zc = z0 + CH / 2, Wc = Array.from(T.weights(zc));
    let dens = 0, flowD = 0; for (let i = 0; i < 5; i++) { dens += Wc[i] * BIOMES[i].grassD; flowD += Wc[i] * BIOMES[i].flowerD; }
    const grass = [], flowers = [];
    const nLane = Math.round(780 * dens), nOff = Math.round(900 * dens);
    for (let i = 0; i < nLane + nOff; i++) {
      if ((i & 31) === 31 && late()) yield;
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
      if ((i & 31) === 31 && late()) yield;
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
      if ((i & 15) === 15 && late()) yield;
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
        if ((i & 15) === 15 && late()) yield;
        const tuft = i < nT, z = z0 + R2() * CH, x = (R2() < 0.5 ? -1 : 1) * (LANE + 0.6 + Math.pow(R2(), 1.4) * 55);
        if (T.surfaceAt(x, z) !== SURF.grass || T.pickBiome(x, z) > 1) continue;
        const h = tuft ? 0.4 + R2() * 0.45 : 0.5 + R2() * 0.35, tip = BIOMES[T.pickBiome(x, z)].col.tip;
        (tuft ? tufts : blooms).push({ x, y: T.terrainH(x, z) - 0.05, z, h, yaw: R2() * 6.28, col: tip, k: 0.82 + R2() * 0.3 });
      }
    }
    const tuftM = (g, m) => composeYaw(g.x, g.y, g.z, g.yaw, g.h * 1.15, g.h, g.h * 1.15, m), tuftC = (g, c) => c.copy(WHITE).lerp(g.col, 0.3).multiplyScalar(g.k);
    ch.tufts = [instanced(MESHY.grass ? MESHY.grass.parts.hi : GRASS, tuftMat, tufts, tuftM, tuftC, false), instanced(MESHY.flowers ? MESHY.flowers.parts.hi : FLOWER, bloomMat, blooms, tuftM, tuftC, false)].filter(Boolean);
    ch.small = [grass, flowers, ...shrooms, tufts, blooms];
    // dandelion clocks in the countryside meadows: knock one (or let a gust catch it) and its seeds float off
    const dandy = [];
    if (Wc[0] > 0.2) {
      const RD = rng(ch.ci * 313 + 9);
      for (let i = 0, n = Math.round(70 * Wc[0]); i < n; i++) {
        if ((i & 15) === 15 && late()) yield;
        const z = z0 + RD() * CH, x = (RD() < 0.5 ? -1 : 1) * (0.5 + Math.pow(RD(), 1.3) * 42);
        if (T.surfaceAt(x, z) !== SURF.grass || T.pickBiome(x, z) !== 0) continue;
        dandy.push({ x, y: T.terrainH(x, z) - 0.02, z, h: 0.34 + RD() * 0.18, k: 0.42 + RD() * 0.12, yaw: RD() * 6.28, blown: false });
      }
    }
    if (dandy.length) {
      const full = instanced(DANDY, grassMat, dandy, dandyM, null, false);
      const bald = new THREE.InstancedMesh(DANDY_BALD, grassMat, dandy.length);
      for (let i = 0; i < dandy.length; i++) bald.setMatrixAt(i, ZERO);
      bald.frustumCulled = false; scene.add(bald);
      ch.dandy = [full, bald]; ch.dandyList = dandy;
    } else { ch.dandy = null; ch.dandyList = []; }
    // pebbles lying in the grass in little clusters (countryside and forest): part of the ground until
    // something lands or rolls next to them (see scatter)
    const pebbles = [], pk = Wc[0] + Wc[1], clear = (x, z) => ch.excl.every(([ex, ez, er]) => (x - ex) ** 2 + (z - ez) ** 2 >= er * er);
    if (pk > 0.3 && ch.ci >= 0) {
      const RP = rng(ch.ci * 6151 + 3);
      for (let i = 0, n = Math.round(34 * Math.min(1, pk)); i < n; i++) {
        if ((i & 3) === 3 && late()) yield;
        const cx = (RP() < 0.6 ? (RP() - 0.5) * 2 * (LANE + 6) : (RP() < 0.5 ? -1 : 1) * (LANE + 6 + RP() * 30)), cz = z0 + RP() * CH;
        for (let k = 0, m = 2 + Math.floor(RP() * 4); k < m; k++) {
          const x = cx + (RP() - 0.5) * 2.4, z = cz + (RP() - 0.5) * 2.4;
          if (nearRiver(x, z, 1) || T.terrainH(x, z) < WL + 0.2 || !clear(x, z)) continue;
          const sf = T.surfaceAt(x, z).id;
          if (sf !== 'grass' && sf !== 'dirt' && sf !== 'rock' && sf !== 'sand') continue;
          const s = 0.08 + RP() ** 2 * 0.17, pb = T.pickBiome(x, z);
          pebbles.push({ x, y: T.groundHeight(x, z) + s * STONE_H.y * 0.35, z, s, yaw: RP() * 6.28, rx: (RP() - 0.5) * 0.7, rz: (RP() - 0.5) * 0.7,
            col: _c2.copy(BIOMES[pb].col.rock).lerp(WHITE, 0.25).multiplyScalar(0.8 + RP() * 0.35).getHex() });
        }
      }
    }
    // stone outcrops in the meadows are strewn with loose stones of all sizes
    if (Wc[0] > 0.3 && ch.ci >= 1) {
      const RS = rng(ch.ci * 977 + 41);
      for (let i = 0; i < 320; i++) {
        if ((i & 31) === 31 && late()) yield;
        const x = (RS() - 0.5) * 90, z = z0 + RS() * CH;
        if (T.surfaceAt(x, z).id !== 'rock' || T.pickBiome(x, z) !== 0 || !clear(x, z) || (Math.abs(x) > LANE + 3 && quickSlope(x, z) > 1.5)) continue;
        for (let k = 0, m = 1 + Math.floor(RS() * 3); k < m; k++) {
          const px = x + (RS() - 0.5) * 1.6, pz = z + (RS() - 0.5) * 1.6, s = 0.1 + RS() ** 1.6 * 0.3;
          pebbles.push({ x: px, y: T.groundHeight(px, pz) + s * STONE_H.y * 0.3, z: pz, s, yaw: RS() * 6.28, rx: (RS() - 0.5) * 0.6, rz: (RS() - 0.5) * 0.6,
            col: _c2.copy(BIOMES[0].col.rock).lerp(WHITE, 0.15 + RS() * 0.2).multiplyScalar(0.8 + RS() * 0.3).getHex() });
        }
      }
    }
    ch.pebbles = pebbles;
    ch.pebbleMesh = instanced(PEBBLE_GEO, rockMat, pebbles, (q, m) => m.compose(_p.set(q.x, q.y, q.z), _q.setFromEuler(_e.set(q.rx, q.yaw, q.rz)), _s.set(q.s, q.s, q.s)), (q, c) => c.set(q.col), false);
    hideIn(ch);
  }
  const fbmF = (x, z) => fbm(x * 0.045 + 40, z * 0.045 - 13, 2);
  function removeGrass(ch) {
    for (const k of ['grass', 'flowers']) if (ch[k]) { scene.remove(ch[k]); ch[k].dispose(); ch[k] = null; }
    if (ch.shrooms) { for (const m of ch.shrooms) { scene.remove(m); m.dispose(); } ch.shrooms = null; }
    if (ch.tufts) { for (const m of ch.tufts) { scene.remove(m); m.dispose(); } ch.tufts = null; }
    if (ch.dandy) { for (const m of ch.dandy) { scene.remove(m); m.dispose(); } ch.dandy = null; ch.dandyList = []; }
    if (ch.pebbleMesh) { scene.remove(ch.pebbleMesh); ch.pebbleMesh.dispose(); ch.pebbleMesh = null; ch.pebbles = null; }
    ch.small = null; // (no petals off flowers that are gone)
  }
  function* setLod(ch, lod) {
    if (ch.lod === lod) return;
    const geo = yield* terrainGeo(ch.ci, lod); // (the old ground stays up until the new one is ready)
    if (ch.terrain) { scene.remove(ch.terrain); ch.terrain.geometry.dispose(); }
    ch.terrain = new THREE.Mesh(geo, terrainMat);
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
  const newChunk = (ci, near) => ({ ci, z0: ci * CH, lod: -1, near, terrain: null, grass: null, flowers: null, trees: [], treeMeshes: {}, rocks: [], rockMesh: null,
    props: [], propMeshes: [], lms: [], boxes: [], anims: [], excl: [], pastures: [], falls: [], smokes: [], sparks: [], knolls: [], rockMeshM: null,
    dandy: null, dandyList: [] }); // (the grass, flowers and dandelions come in a job of their own, a little later)
  // The ground goes in first, so whatever is still being placed over the next few frames never hangs over nothing;
  // the chunk joins the world (collisions, discoveries) once it is complete.
  function* buildChunk(ch, lod) {
    yield* setLod(ch, lod);
    yield* populate(ch);
    setNear(ch, ch.near, true); // (the trees just placed: near or far versions)
    chunks.set(ch.ci, ch);
    hideIn(ch);
    if (hooks.discAdd) for (const d of ch.discs) hooks.discAdd(d);
    return ch;
  }
  function freeChunk(ch) {
    removeGrass(ch);
    if (ch.terrain) { scene.remove(ch.terrain); ch.terrain.geometry.dispose(); }
    for (const m of [...Object.values(ch.treeMeshes), ch.rockMesh, ch.rockMeshM, ch.aoMesh, ...ch.propMeshes]) if (m) { scene.remove(m); m.dispose(); }
    if (ch.tramps) for (const tp of ch.tramps) { scene.remove(tp.mesh); jigs.delete(tp); }
    if (ch.discMeshes) for (const m of ch.discMeshes) { scene.remove(m); m.dispose(); }
    if (ch.discs && hooks.discFree) for (const d of ch.discs) hooks.discFree(d);
    for (const m of ch.knolls) { scene.remove(m); m.geometry.dispose(); }
    for (const g of ch.lms) scene.remove(g);
    for (const c of ch.falls) cascades.delete(c);
    for (const c of ch.smokes) chimneys.delete(c);
    for (const c of ch.sparks) sparkles.delete(c);
    chunks.delete(ch.ci);
  }
  // Streams chunks around the camera: builds the most important missing work first, within a time budget.
  // The job being built over several frames ({ gen, ch, ci }); nothing else touches its chunk until it is done.
  let cur = null;
  function* grassJob(ch) { yield* addGrass(ch); if (!ch.grass && !ch.flowers) ch.noGrass = true; }
  function startJob([, kind, ci, ch, lod, near]) {
    if (kind === 'make') ch = newChunk(ci, near);
    return { gen: kind === 'make' ? buildChunk(ch, lod) : kind === 'lod' ? setLod(ch, lod) : grassJob(ch), ch, ci };
  }
  function stream(cz, budgetMs, cy = 0) {
    const t0 = performance.now();
    const lo = Math.floor((cz - 280) / CH), hi = Math.floor((cz + 660 + Math.min(450, Math.max(0, cy - 10) * 2.2)) / CH); // see further ahead when high up
    // Land left out of range is taken down a little at a time, farthest first: freeing many chunks in one frame (as
    // when a round starts again after a long throw, and the whole stretch round the landing goes at once) stalled
    // phones for a tenth of a second. What waits is out of sight. (The start area is kept: every round begins there.)
    let gone = null;
    for (const ch of chunks.values()) if ((ch.ci < lo - 1 || ch.ci > hi + 1) && (ch.ci < -6 || ch.ci > 13) && !(cur && cur.ch === ch)) (gone || (gone = [])).push(ch);
    if (gone) {
      const mid = (lo + hi) / 2;
      gone.sort((a, b) => Math.abs(b.ci - mid) - Math.abs(a.ci - mid));
      const n = gone.length > 30 ? 3 : gone.length > 12 ? 2 : 1; // (more at once only if a lot has piled up)
      for (let i = 0; i < n && i < gone.length; i++) freeChunk(gone[i]);
    }
    const jobs = []; // [priority, kind, ci, chunk, lod, near, urgent]
    let curUrgent = false;
    for (let ci = lo; ci <= hi; ci++) {
      const z0 = ci * CH, z1 = z0 + CH;
      // (the detailed ground reaches less far ahead seen from high up, where the rough version looks the same)
      const lod = z1 > cz - 70 && z0 < cz + 240 - Math.min(150, Math.max(0, cy - 40) * 1.5) ? 0 : 1, near = z1 > cz - 40 && z0 < cz + 125;
      // grass only matters close to the camera, and not from high up, where the blades are too small to see
      const grassZone = z1 > cz - 45 && z0 < cz + 150, wantGrass = grassZone && cy < 80;
      // land missing right in view is built at once: a hole in the ground is worse than a slow frame
      const urgent = z0 < cz + 320 && z1 > cz - 60;
      const ch = chunks.get(ci), pri = Math.abs(z0 + CH / 2 - (cz + 50));
      if (cur && cur.ci === ci) { if (!ch && urgent) curUrgent = true; continue; } // (being built right now)
      if (!ch) jobs.push([pri, 'make', ci, null, lod, near, urgent]);
      else {
        // (land behind the camera is not taken back down to the rough version: it is out of sight and soon dropped)
        if (ch.lod !== lod && !(lod && z1 <= cz - 70)) jobs.push([pri + (lod ? 400 : 0), 'lod', ci, ch, lod, near, false]);
        if (ch.near !== near) setNear(ch, near); // (quick: swaps models)
        if (wantGrass && !ch.grass && !ch.flowers && !ch.noGrass) jobs.push([pri - 20, 'grass', ci, ch, lod, near, false]);
        // (the start area keeps its grass: every round and every replay comes back to it)
        if (!grassZone && (ch.grass || ch.flowers) && (ci < -1 || ci > 3)) { removeGrass(ch); ch.noGrass = false; }
      }
    }
    jobs.sort((a, b) => a[0] - b[0]);
    if (curUrgent) { drain(cur.gen); cur = null; }
    for (const j of jobs) if (j[6]) drain(startJob(j).gen); // (urgent; building one chunk never touches another)
    // falling behind (a fast throw racing towards land not built yet): build faster for now
    const behind = jobs.some(j => j[1] === 'make' && j[2] * CH < cz + 500);
    sliceEnd = t0 + budgetMs * (behind ? 1.8 : 1);
    try {
      if (cur) { if (!cur.gen.next().done) return; cur = null; } // the job left over from last frame comes first
      for (const j of jobs) {
        if (j[6]) continue;
        if (performance.now() > sliceEnd) return;
        const job = startJob(j);
        if (!job.gen.next().done) { cur = job; return; }
      }
    } finally { sliceEnd = Infinity; }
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
  function* meshyDeckGeo(halfW, span, deckFn, z0, part) {
    const src = MESHY.bridge.parts[part], ex = MESHY.bridge.ex, L = ex.size[2];
    const n = Math.max(1, Math.round((2 * span) / L)), len = (2 * span) / n, sx = halfW, sy = part === 'hi' ? halfW : 1.5, gs = [];
    for (let i = 0; i < n; i++) {
      if (late()) yield;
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
  function* buildRiver(r) { // (a generator, built a slice at a time like the land)
    const vis = { r, objs: [], props: [], propMesh: null, mist: null, fallX: 0 };
    const add = o => { scene.add(o); vis.objs.push(o); return o; };
    const x0 = r.fall && r.side < 0 ? -(r.fallX + 1) : -XMAX, x1 = r.fall && r.side > 0 ? r.fallX + 1 : XMAX;
    const water = add(new THREE.Mesh(stripGeo(r, x0, x1), r.frozen ? iceMat : waterMat));
    water.renderOrder = 1; water.receiveShadow = !!r.frozen;
    if (r.bridge) {
      if (late()) yield;
      const b = add(new THREE.Mesh(M.bridgeGeo(BRIDGE_HW, r.span, z => T.deckY(r, z), r.z0, WL, !MZ('bridge')), landMat));
      b.position.z = r.z0; b.castShadow = true; b.receiveShadow = true;
      if (late()) yield;
      if (MZ('bridge')) { const d = add(new THREE.Mesh(yield* meshyDeckGeo(BRIDGE_HW + 0.15, r.span, z => T.deckY(r, z), r.z0, 'deck'), meshyMat('bridge'))); d.position.z = r.z0; d.castShadow = true; d.receiveShadow = true; }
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
        if (late()) yield;
        const x = -r.side * (34 + i * 24 + hash2(r.k, 40 + i) * 10);
        const zr = T.riverZ(r, x), sl = (T.riverZ(r, x + 1) - T.riverZ(r, x - 1)) * 0.5, n = Math.hypot(1, sl), span = r.hw + 2.8;
        const ux = -sl / n, uz = 1 / n, hA = T.terrainH(x - ux * span, zr - uz * span), hB = T.terrainH(x + ux * span, zr + uz * span);
        if (Math.abs(hA - hB) > 1.0 || Math.min(hA, hB) < WL + 0.2 || Math.max(hA, hB) > 6) continue;
        const base = Math.max(hA, hB) - 0.1, deck = z => base + 0.75 * (1 - Math.min(1, (z / span) ** 2));
        const fb = add(new THREE.Mesh(M.bridgeGeo(1.15, span, deck, 0, WL, !MZ('bridge')), landMat));
        fb.position.set(x, 0, zr); fb.rotation.y = Math.atan2(ux, uz); fb.castShadow = true; fb.receiveShadow = true;
        if (MZ('bridge')) { const d = add(new THREE.Mesh(yield* meshyDeckGeo(1.15, span, deck, 0, 'hi'), meshyMat('bridge'))); d.position.copy(fb.position); d.rotation.y = fb.rotation.y; d.castShadow = true; d.receiveShadow = true; }
        const fr = add(new THREE.Mesh(M.bridgeFrameGeo(1.15, span, deck, 0, 1.5), landGlowMat));
        fr.position.copy(fb.position); fr.rotation.y = fb.rotation.y; fr.castShadow = true;
        made++; i++;
      }
    }
    if (r.fall) {
      if (late()) yield;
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
  let rcur = null; // the river being built over several frames ({ r, gen })
  function streamRivers(cz, all, budgetMs = 2.5) {
    const want = T.riversBetween(cz - 300, cz + 700), keep = new Set(want.map(r => r.k));
    // (the rivers round the start are kept, like its land: every round begins there, and building them again all at
    // once when a round starts after a long throw was a stall)
    for (const r of T.riversBetween(-300, 700)) keep.add(r.k);
    for (const vis of [...riverVis.values()]) if (!keep.has(vis.r.k)) freeRiver(vis);
    want.sort((a, b) => Math.abs(a.z0 - cz) - Math.abs(b.z0 - cz)); // nearest first
    // a river right in view (or everything, when loading) is built at once; the rest a slice at a time
    const now = r => all || Math.abs(r.z0 - cz) < 320;
    if (rcur && now(rcur.r)) { drain(rcur.gen); rcur = null; }
    for (const r of want) if (!riverVis.has(r.k) && now(r) && !(rcur && rcur.r === r)) drain(buildRiver(r));
    sliceEnd = performance.now() + budgetMs;
    try {
      if (rcur) { if (!rcur.gen.next().done) return; rcur = null; }
      const r = want.find(q => !riverVis.has(q.k));
      if (r) { const gen = buildRiver(r); if (!gen.next().done) rcur = { r, gen }; }
    } finally { sliceEnd = Infinity; }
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
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3.5; // soft edges (PCF over a small disc)
  sun.shadow.intensity = 0.82; // shadows let a little sun through: softer, airier shade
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
      const a = (i / 24) * Math.PI * 2 + hash2(i, 1) * 0.2, h = 60 + hash2(i, 2) * 100, r = h * (0.9 + hash2(i, 3) * 0.6);
      const seg = 6 + Math.floor(hash2(i, 4) * 4), d = 1440 + hash2(i, 5) * 120;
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
  // The hand-painted Meshy mountain, as one low, misty range of 22 on the far horizon (no big peaks looming
  // over the field). They are hazed with the biome's mountain colour and capped (above 60% of their height,
  // much lower in the Snow Mountains) with its snow colour. For a cleaner cartoon look the painted texture is
  // flattened toward its average colour, and aerial perspective melts them into the sky's horizon colour,
  // more toward their misty feet.
  const mtnCap = { value: new THREE.Color('#ffffff') }, mtnLine = { value: 0.6 }, mtnHaze = { value: new THREE.Color('#cfe3f2') };
  const mtnMats = [];
  function mtnMat(key, hazeK, flat) {
    const m = texToon('mountain', { fog: false }), hk = { value: hazeK }, fl = { value: flat };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uCap: mtnCap, uLine: mtnLine, uHaze: mtnHaze, uHazeK: hk, uFlat: fl });
      sh.vertexShader = 'varying float vH, vDist;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvDist = -mvPosition.z;');
      sh.fragmentShader = 'uniform vec3 uCap, uHaze; uniform float uLine, uHazeK, uFlat; varying float vH, vDist;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 mtnT = texture2D( map, vMapUv ).rgb;
          diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * vec3( dot( mtnT, vec3( 0.3, 0.5, 0.2 ) ) * 1.05 ), uFlat ); // calmer paint
          diffuseColor.rgb = mix( diffuseColor.rgb, uCap * ( 0.84 + 0.16 * mtnT.g ), smoothstep( uLine, uLine + 0.2, vH ) * 0.9 );`)
        .replace('#include <opaque_fragment>', `float mtnHz = uHazeK + ( 1.0 - uHazeK ) * 0.42 * ( 1.0 - smoothstep( 0.0, 0.35, vH ) ); // misty feet
          mtnHz += smoothstep( 1050.0, 1650.0, vDist ) * 0.22; // and farther is paler
          outgoingLight = mix( outgoingLight, uHaze, clamp( mtnHz, 0.0, 0.9 ) );
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'mtn-tex-' + key;
    mtnMats.push(m);
    return m;
  }
  const mtnTex = MZ('mountain') && mtnMat('far', 0.52, 0.7);
  if (mtnTex) {
    const mm = new THREE.InstancedMesh(MESHY.mountain.parts.hi, mtnTex, 22);
    for (let i = 0; i < 22; i++) {
      const a = (i + 0.5) / 22 * Math.PI * 2 + hash2(i, 11) * 0.12, d = 1440 + hash2(i, 15) * 120;
      const h = 120 + hash2(i, 12) * 104, w = h * (0.95 + hash2(i, 13) * 0.4);
      mm.setMatrixAt(i, composeYaw(Math.sin(a) * d, -10, Math.cos(a) * d, hash2(i, 16) * 6.28, w, h, w, _m4));
    }
    mm.frustumCulled = false;
    mountains.add(mm);
  }
  scene.add(mountains);

  // ---------- Clouds (instanced puffs drifting with the wind) ----------
  const CLOUDS = 30, PUFFS = 5;
  // Clouds are shaded by the sun: bright tops, soft blue-grey bellies, and a glowing silver lining when the sun is
  // behind them (bright enough to bloom). color/emissive/emissiveIntensity work as they did on the old material.
  const cloudU = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    uCol: { value: new THREE.Color(1, 1, 1) }, uEm: { value: new THREE.Color(0xe8f0fa) }, uEmI: { value: 0.72 },
    uLight: { value: sunDir }, uSun: { value: SKY_SUN }, uSunCol: { value: skyU.sunCol.value }, uSky: { value: hemi.color }, uSunI: { value: 1 },
  };
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudU, fog: true,
    vertexShader: `#include <common>
      #include <fog_pars_vertex>
      varying vec3 vN; varying vec3 vW;
      void main(){
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = m * instanceMatrix;
        #endif
        vec4 wp = m * vec4(position, 1.0);
        vW = wp.xyz; vN = normalize(mat3(m) * normal);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <fog_pars_fragment>
      uniform vec3 uCol, uEm, uLight, uSun, uSunCol, uSky; uniform float uEmI, uSunI; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
        float lit = smoothstep(-0.35, 0.5, dot(n, uLight)) * 0.75 + 0.25 * smoothstep(-0.6, 0.9, n.y);
        vec3 base = uEm * uEmI + uSunCol * 0.32 * uSunI;
        vec3 col = uCol * mix(base * mix(vec3(0.8, 0.84, 0.95), uSky, 0.25) * 0.82, base, lit);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 2.0);
        float back = max(dot(-v, uSun), 0.0);
        col += uSunCol * uSunI * fres * (0.08 + 2.4 * pow(back, 8.0));
        gl_FragColor = vec4(col, 0.5); // (0.5: a faint outline, see look.js)
        #include <fog_fragment>
      }`,
  });
  cloudMat.color = cloudU.uCol.value; cloudMat.emissive = cloudU.uEm.value;
  Object.defineProperty(cloudMat, 'emissiveIntensity', { get: () => cloudU.uEmI.value, set: v => { cloudU.uEmI.value = v; } });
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
  // an uneven, soft-edged splat: overlapping soft blobs (none of them centred, so the outline wobbles), a few
  // flecks thrown out around it, and no hard rim
  const markTex = canvasTex(128, 128, (x, w) => {
    const blob = (cx, cy, r, a) => {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.5, `rgba(255,255,255,${a * 0.75})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    };
    blob(64, 64, 40, 0.5);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283 + hash2(i, 71) * 0.6, d = 10 + hash2(i, 72) * 16;
      blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 14 + hash2(i, 73) * 14, 0.28 + hash2(i, 74) * 0.2);
    }
    for (let i = 0; i < 16; i++) {
      const a = hash2(i, 75) * 6.283, d = 34 + hash2(i, 76) * 22;
      blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 2.5 + hash2(i, 77) * 4, 0.35);
    }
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
  // (in a deep cool blue-grey, as shade looks outdoors under a blue sky, not black)
  const SHADE = new THREE.Color('#1b2633');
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
  const shadowMesh = new THREE.InstancedMesh(shGeo, iaPatch(new THREE.MeshBasicMaterial({ color: SHADE, map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'cshadow'), MAXS);
  shadowMesh.frustumCulled = false; shadowMesh.renderOrder = 1; shadowMesh.count = 0;
  scene.add(shadowMesh);
  let nShadow = 0;
  // (g: a body's own ground under it, as the physics last looked it up: no need to read the terrain again)
  function shadow(x, y, z, r, a, g) {
    if (nShadow >= MAXS || a <= 0.01) return;
    let gy, wet = false;
    if (g) gy = g.h;
    else { const w = T.waterAt(x, z); wet = w && !w.frozen; gy = wet ? w.level : T.groundHeight(x, z); }
    const hgt = Math.max(0, y - gy), fade = Math.exp(-hgt * 0.085);
    if (fade < 0.04) return;
    if (wet) _n.set(0, 1, 0); else if (g && g.nOk) _n.copy(g.n); else T.groundNormal(x, z, _n);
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
  const aoMat = new THREE.MeshBasicMaterial({ color: SHADE, map: shadowTex, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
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
  const leafMesh = new THREE.InstancedMesh(leafGeo, noLine(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), MAXL);
  leafMesh.frustumCulled = false;
  for (let i = 0; i < MAXL; i++) { leafMesh.setMatrixAt(i, ZERO); leafMesh.setColorAt(i, _c.set('#8bc34a')); }
  scene.add(leafMesh);
  const leaves = Array.from({ length: MAXL }, () => ({ on: false, p: V3(), v: V3(), ph: 0, spin: 0, rest: 0, s: 1, ax: V3(1, 0, 0), gx: 1e9, gz: 0, gy: 0 }));
  // The ground under a drifting leaf or seed: looked up again only when it is near the ground or has drifted
  // a little way (high in the air an approximate height is plenty), and never while it lies on the ground.
  function groundFor(L, y) {
    const dx = L.p.x - L.gx, dz = L.p.z - L.gz;
    if (y - L.gy < 0.7 || dx * dx + dz * dz > 0.36) { L.gx = L.p.x; L.gz = L.p.z; L.gy = T.groundHeight(L.gx, L.gz); }
    return L.gy;
  }
  let lNext = 0;
  function leaf(x, y, z, color, vx = 0, vy = 0, vz = 0, size = 1) {
    const li = lNext, L = leaves[li]; lNext = (lNext + 1) % MAXL;
    L.on = true; L.p.set(x, y, z); L.v.set(vx, vy, vz); L.ph = Math.random() * 6.28; L.spin = 2 + Math.random() * 4; L.rest = 0; L.s = (0.8 + Math.random() * 0.7) * size; L.gx = 1e9;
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
      if (L.rest > 0) {
        const gy = L.gy;
        L.rest += dt;
        if (L.rest > 5) { L.on = false; leafMesh.setMatrixAt(i, ZERO); continue; }
        const s = L.s * Math.min(1, (5 - L.rest) * 1.5);
        leafMesh.setMatrixAt(i, _m4.compose(_p.set(L.p.x, gy + 0.03, L.p.z), _q.setFromAxisAngle(UPV, L.ph), _s.set(s, s, s)));
        continue;
      }
      L.v.y += (-1.0 - L.v.y) * Math.min(1, dt * 2.5); // falls gently, at about 1 m/s (after any kick dies away)
      L.v.x += (w.x * w.z * 1.6 + Math.sin(t * 2.3 + L.ph) * 1.4 - L.v.x) * Math.min(1, dt * 1.5);
      L.v.z += (w.y * w.z * 1.6 + Math.cos(t * 1.9 + L.ph) * 1.4 - L.v.z) * Math.min(1, dt * 1.5);
      L.p.addScaledVector(L.v, dt);
      const gy = groundFor(L, L.p.y);
      if (L.p.y < gy + 0.03) { L.rest = 0.001; continue; }
      _q.setFromAxisAngle(L.ax, t * L.spin + L.ph);
      leafMesh.setMatrixAt(i, _m4.compose(L.p, _q, _s.set(L.s, L.s, L.s)));
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Effects ----------
  const SPLAT = { mud: 1, sand: 1, snow: 1, dirt: 1, grass: 1, ice: 1 };
  // each ground has its own landing sound (synth.js): grass crunching, gravel, a puff of sand, snow, a splat
  // of mud, ringing ice, a stone clack, hollow planks, a wet riverbed
  const SURF_SOUND = new Set(['grass', 'dirt', 'mud', 'sand', 'snow', 'ice', 'wood', 'rock', 'bed']);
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
    sfx.snd.impact(SURF_SOUND.has(surf.id) ? surf.id : 'grass', s, fxp);
    // the ground reacts, in proportion to the hit: grass pressed flat around it (springing back up after),
    // pebbles and loose pieces thrown up and away, petals knocked off, dandelion seeds sent flying...
    if (impact < 2.5) return;
    flatten(x, z, 0.8 + s * 2, 0.2 + s * 0.6, true);
    scatter(x, y, z, 1 + s * 2.6, 1.5 + impact * 0.32);
    if (impact > 5) { petals(x, z, 0.8 + s * 2.2, Math.round(2 + s * 10)); puff(x, z, 1 + s * 2.6, 0.5 + s * 2); }
    // ...and a hard landing in soft ground digs a little crater, throwing out clods of earth
    if (impact > 11 && CRATER[surf.id]) {
      const cs = 0.55 + s * 1.15, col = CRATER[surf.id];
      crater(x, z, cs, col);
      mark(x, z, cs * 1.5, surf.mark, Math.min(0.9, surf.markA + 0.25), 28);
      for (let i = 0, n = Math.round(3 + s * 7); i < n; i++) {
        const a = Math.random() * 6.28, sp = 1.5 + Math.random() * (2 + 5 * s);
        _vel.set(Math.cos(a) * sp + vx * 0.06, 3 + Math.random() * (2 + 6 * s), Math.sin(a) * sp + vz * 0.06);
        _w.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
        debris.spawn('clod', _p.set(x + Math.cos(a) * cs * 0.5, y + 0.12, z + Math.sin(a) * cs * 0.5), randQ(), _vel, _w, { s: 0.09 + Math.random() * 0.12 * (0.6 + s), color: col });
      }
      debris.blast(x, y, z, 3 + impact * 0.25, 2.5 + s * 2.5);
    }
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
    // rolling through the meadow: the grass bends down under it and springs back behind; pebbles get
    // nudged aside, petals and seeds shaken loose
    if (surf.id === 'grass' || surf.id === 'dirt' || surf.id === 'sand') {
      flatten(x, z, Math.max(0.5, r * 2.2), 0.12);
      if (Math.random() < 0.25) scatter(x, y, z, r + 0.5, 1 + speed * 0.25);
      if (speed > 4 && Math.random() < 0.2) { petals(x, z, r + 0.6, 2); puff(x, z, r + 0.7, 0.4); }
    }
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
  // Trees that get hit: two damped springs per tree. The canopy is pushed over the way the hit went and
  // swings back and forth a few times as it settles (the branches keep swaying on their own on top, in the
  // shader); a hard knock on the trunk also sets the whole tree shuddering fast for a moment.
  const shakes = [];
  function shakeTree(t, amt, dx = 0, dz = 0) {
    let s = shakes.find(q => q.t === t);
    if (!s) {
      if (shakes.length >= 4) shakes.shift();
      const H = Math.max(1, ((t.def.canY || 1) + (t.def.canR || 0) * 0.6) * t.s);
      s = { t, x: 0, z: 0, vx: 0, vz: 0, hx: 0, hz: 0, hvx: 0, hvz: 0, H, w: 4.2 / Math.sqrt(Math.max(0.6, H / 6)) }; // taller trees swing slower
      shakes.push(s);
    }
    let d = Math.hypot(dx, dz);
    if (d < 1e-4) { const a = Math.random() * 6.28; dx = Math.cos(a); dz = Math.sin(a); d = 1; }
    const ux = dx / d, uz = dz / d, k = Math.min(1.2, amt);
    s.vx += ux * k * 4.2 * Math.sqrt(s.H / 6); s.vz += uz * k * 4.2 * Math.sqrt(s.H / 6);
    if (amt > 0.4) { const j = (amt - 0.3) * 9; s.hvx += ux * j; s.hvz += uz * j; }
  }
  function updateShakes(dt) {
    for (let i = 0; i < 4; i++) {
      const s = shakes[i];
      if (!s) { U.shake.value[i].set(0, 0, 0, 0); continue; }
      for (let k = 0, h = dt / 4; k < 4; k++) {
        const w = s.w, W = 30;
        s.vx += (-w * w * s.x - 2 * 0.13 * w * s.vx) * h; s.vz += (-w * w * s.z - 2 * 0.13 * w * s.vz) * h;
        s.x += s.vx * h; s.z += s.vz * h;
        s.hvx += (-W * W * s.hx - 2 * 0.09 * W * s.hvx) * h; s.hvz += (-W * W * s.hz - 2 * 0.09 * W * s.hvz) * h;
        s.hx += s.hvx * h; s.hz += s.hvz * h;
      }
      const lim = s.H * 0.22, m = Math.hypot(s.x, s.z);
      if (m > lim) { s.x *= lim / m; s.z *= lim / m; }
      U.shake.value[i].set(s.t.x, s.t.z, s.x + s.hx, s.z + s.hz);
      U.shakeH.value[i] = s.H;
    }
    while (shakes.length && Math.abs(shakes[0].x) + Math.abs(shakes[0].z) + Math.abs(shakes[0].vx) * 0.2 + Math.abs(shakes[0].vz) * 0.2 + Math.abs(shakes[0].hx) + Math.abs(shakes[0].hz) < 0.003) shakes.shift();
  }

  // =====================================================================================================
  // ---------- The reactive world: things that bend, squash, break apart, scatter and roll ----------
  // =====================================================================================================
  // ---- Debris (debris.js): broken boards, staves and panels, rock chunks, pebbles, dirt clods, and the
  // barrels, crates, hay bales and pumpkins that get shoved along. Real rigid bodies, pooled and sleeping.
  const debris = createDebris({
    scene, waterAt: T.waterAt, sfx,
    splash: (x, z, s, small) => splash(x, z, s, small),
    collideStatic: (b, S) => collide(b, 0, null, S.mass, S),
    onBreak: (S, v) => breakDebris(S, v),
    onLand: (S, imp) => { if (S.K.push) { fxp.copy(S.b.pos); fxp.y -= S.b.R * 0.6; burst(fxp, (S.b.surf || SURF.grass).dust, 4 + imp * 0.4, 2.5, 0.35, 0.6); } },
  });
  const ZV = V3(), _w = V3(), _vel = V3(), _t = V3(), _cr = V3(), _cp = V3();
  const dsMat = (src) => { const m = src.clone(); m.side = THREE.DoubleSide; return m; }; // broken pieces are open where they snapped
  // the pieces each breakable prop falls apart into: { kind, c: its centre in the model, h: half-size }
  const PIECES = {};
  function pieceKinds(type, pieces, mat, cap) {
    if (!pieces || !pieces.length) return;
    PIECES[type] = pieces.map((pc, k) => {
      const name = type + '#' + k, h = pc.h;
      // wood (~450 kg/m3), a bit lighter for the cartoon world
      debris.addKind(name, pc.geo, mat, cap, { pts: boxPoints(Math.max(0.03, h.x), Math.max(0.03, h.y), Math.max(0.03, h.z)) },
        { mass: Math.max(0.6, 8 * h.x * h.y * h.z * 450), e: 0.35, mu: 0.7, roll: 2.5, density: 0.6, sound: 'wood', shadow: true, kick: true, life: 28, air: 0.3 });
      return { kind: name, c: pc.c, h };
    });
  }
  {
    const fd = M.PROP_DEFS.fence, rd = M.PROP_DEFS.rail, pm = dsMat(propMat);
    if (fd.pieces && fd.tex) pieceKinds('fence', fd.pieces, dsMat(meshyMat(fd.tex)), 12);
    if (rd.pieces && rd.tex) pieceKinds('rail', rd.pieces, dsMat(meshyMat(rd.tex)), 8);
    const cd = M.PROP_DEFS.cart; // the abandoned cart: wheels, handles and the two halves of its bed
    if (cd.pieces && cd.tex) pieceKinds('cart', cd.pieces, dsMat(meshyMat(cd.tex)), 5);
    // crates come apart into their six sides, barrels into staves and two lids
    pieceKinds('crate', splitGeo(M.propGeo('crate'), (x, y, z) => { const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); return ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : (z > 0 ? 4 : 5); }), pm, 6);
    pieceKinds('barrel', splitGeo(M.propGeo('barrel'), (x, y, z) => Math.hypot(x, z) < 0.3 ? (y > 0.53 ? 8 : 9) : Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 8), pm, 6);
  }
  // stones: the hand-painted rock (its light copy) at any size, from pebbles and dirt clods to rock chunks
  // Stones and pebbles: low-poly copies of the Meshy rock (an icosahedron pulled out to the rock's own outline
  // in every direction), 80 triangles for the debris pieces and 20 for the pebbles lying in the grass, so
  // thousands of them stay cheap to draw. Centred, 1 m across at scale 1.
  const rockShape = detail => {
    const src = MZ('rocks') ? MESHY.rocks.parts.lo : ROCK, sp = src.attributes.position;
    src.computeBoundingBox();
    const c = src.boundingBox.getCenter(V3()), dirs = [], rads = [];
    for (let i = 0; i < sp.count; i++) { const v = V3(sp.getX(i) - c.x, sp.getY(i) - c.y, sp.getZ(i) - c.z); rads.push(v.length()); dirs.push(v.normalize()); }
    const ico = new THREE.IcosahedronGeometry(1, detail), p = ico.attributes.position, d = V3();
    for (let i = 0; i < p.count; i++) {
      d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      let best = -2, r = 1;
      for (let k = 0; k < dirs.length; k++) { const dd = dirs[k].dot(d); if (dd > best) { best = dd; r = rads[k]; } }
      p.setXYZ(i, d.x * r, d.y * r, d.z * r);
    }
    const g = part(ico, '#ffffff', { grad: [0.8, 1.06] });
    g.computeVertexNormals(); g.computeBoundingBox();
    const b = g.boundingBox, cc = b.getCenter(V3()), sz = b.getSize(V3()), k = 1 / Math.max(sz.x, sz.y, sz.z);
    g.translate(-cc.x, -cc.y, -cc.z); g.scale(k, k, k); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };
  const STONE_GEO = rockShape(1), PEBBLE_GEO = rockShape(0);
  const STONE_H = STONE_GEO.boundingBox.getSize(V3()).multiplyScalar(0.5);
  {
    const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = new Set(), pts = [];
    for (let i = 0; i < ico.count; i++) {
      const key = `${ico.getX(i).toFixed(3)},${ico.getY(i).toFixed(3)},${ico.getZ(i).toFixed(3)}`;
      if (!seen.has(key)) { seen.add(key); pts.push(V3(ico.getX(i) * STONE_H.x * 0.92, ico.getY(i) * STONE_H.y * 0.92, ico.getZ(i) * STONE_H.z * 0.92)); }
    }
    // granite: ~2600 kg/m3 (a 1 m stone weighs most of a tonne; a 10 cm pebble about a kilo)
    debris.addKind('stone', STONE_GEO, rockMat, 120, { pts }, { mass: 900, e: 0.42, mu: 0.6, roll: 2.6, density: 2.6, sound: 'stone', kick: true, tint: true, life: 35 });
    // clods of earth thrown out of a crater: soft, they thud down, barely bounce and crumble away soon
    debris.addKind('clod', STONE_GEO, rockMat, 50, { pts }, { mass: 700, e: 0.12, mu: 1.1, roll: 6, density: 1.8, sound: 'soft', tint: true, life: 7 });
  }
  // shards: little chunks in the colours of whatever broke (a thrown object, a prop), and flat chips for
  // boards, plastic, leather and glass. Pooled like the rest, so a big smash creates nothing new: no meshes,
  // no bodies, no materials. Quiet (their clatter is part of the break's own sound).
  {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, flatShading: true });
    const SH = { mass: 600, e: 0.25, mu: 0.7, roll: 2.2, density: 1.25, air: 0.2, tint: true, shadow: true, quiet: true, life: 20 };
    [new THREE.DodecahedronGeometry(1, 0), new THREE.TetrahedronGeometry(1, 0), new THREE.OctahedronGeometry(1, 0)].forEach((g, i) => {
      g.scale(1, 0.75, 1);
      debris.addKind('shard' + i, g, mat, 24, { pts: hullPoints(g) }, SH);
    });
    const chip = new THREE.DodecahedronGeometry(1, 0).scale(1, 0.2, 1);
    debris.addKind('chip', chip, mat, 40, { pts: hullPoints(chip) }, SH);
  }
  // whole props that the thrown object shoves along: they tip over, roll (barrels and round hay bales roll a
  // long way, crates tumble) and can still break if they hit something hard enough
  const MOVABLE = {
    crate: { mass: 12, shape: { pts: boxPoints(0.5, 0.5, 0.5) }, roll: 2.2, sound: 'wood' },
    barrel: { mass: 16, shape: { pts: cylPoints(0.45, 0.53, 10) }, roll: 0.5, sound: 'barrel' },
    hay: { mass: 22, shape: { pts: cylPoints(0.75, 0.55, 10, 'x') }, roll: 0.9, sound: 'soft' },
    pumpkin: { mass: 6, shape: { pts: cylPoints(0.48, 0.34, 8) }, roll: 1.2, sound: 'soft' },
  };
  for (const [type, m] of Object.entries(MOVABLE)) {
    const d = M.PROP_DEFS[type], g = M.propGeo(type).clone();
    g.translate(0, -(d.cy - d.base), 0); // the body turns about the middle
    debris.addKind('move:' + type, g, propMatFor(d) || propMat, 5, m.shape,
      { mass: m.mass, e: 0.25, mu: 0.7, roll: m.roll, density: 0.75, sound: m.sound, shadow: true, push: true, breakAt: d.breakAt * 1.6, life: 45, type });
  }

  // Breaks a prop apart at its spot (origin: the model's own origin; quat: its turn), flying off with the hit.
  const BREAK_SHARDS = { fence: 3, rail: 3, crate: 3, barrel: 3, cart: 5 };
  function breakApart(type, d, s, origin, quat, vx, vy, vz, hard) {
    const pcs = PIECES[type];
    fxp.set(0, (d.cy - d.base) * s, 0).applyQuaternion(quat).add(origin); // its middle
    const cx = fxp.x, cy = fxp.y, cz = fxp.z;
    if (pcs) for (const pc of pcs) {
      _p.copy(pc.c).multiplyScalar(s).applyQuaternion(quat).add(origin);
      _n.set(_p.x - cx, 0, _p.z - cz); const l = _n.length() || 1;
      const pop = 1.2 + Math.random() * 2.6 * hard;
      _vel.set(vx * 0.42 + (_n.x / l) * pop, Math.max(0, vy * 0.3) + 1.8 + Math.random() * 3.2 * hard, vz * 0.42 + (_n.z / l) * pop);
      _w.set((Math.random() - 0.5) * 14 * hard, (Math.random() - 0.5) * 8 * hard, (Math.random() - 0.5) * 14 * hard);
      debris.spawn(pc.kind, _p, quat, _vel, _w, { s });
    }
    const n = BREAK_SHARDS[type] && pcs ? BREAK_SHARDS[type] : Math.min(9, 4 + Math.round(d.hx * d.hy * 8 * s));
    for (let i = 0; i < n; i++) {
      const col = d.shards[i % d.shards.length];
      spawnShard(_t.set(cx + (Math.random() - 0.5) * d.hx * s * 1.6, cy + (Math.random() - 0.3) * d.hy * s * 1.4, cz + (Math.random() - 0.5) * d.hz * s * 1.6),
        _cr.set(vx * 0.4 + (Math.random() - 0.5) * 7, 3 + Math.random() * 6, vz * 0.4 + (Math.random() - 0.5) * 7), 0.08 + Math.random() * 0.12 * s, col, type === 'fence' || type === 'rail');
    }
    fxp.set(cx, cy, cz);
    burst(fxp, d.shards[0], 14 + 6 * hard, 6, 0.3, 0.8);
    burst(fxp, '#e8dcc4', 10, 3, 0.55, 1);
    if (type === 'crystal' || type === 'glowshroom' || type === 'iceblock') for (let i = 0; i < 24; i++) emit(fxp, _v.set((Math.random() - 0.5) * 8, Math.random() * 7, (Math.random() - 0.5) * 8), d.shards[i % d.shards.length], 1.2, 0.16, -2);
    if (type === 'hay') for (let i = 0; i < 26; i++) emit(fxp, _v.set((Math.random() - 0.5) * 7, 1 + Math.random() * 5, (Math.random() - 0.5) * 7), '#f0d070', 1.6, 0.14, -2.5);
    const hs = Math.min(1, Math.hypot(vx, vy, vz) / 20);
    if (d.sound === 'wood') sfx.snd.woodBreak(type, 0.4 + 0.6 * hs, fxp); // the crack, splinters and boards clattering
    else (PROP_SOUND[d.sound] || PROP_SOUND.wood)(hs);
    hooks.onSmash(d, Math.round(d.bonus * (1 + Math.max(0, cz) / 500)), fxp);
  }
  // A shoved prop hits something hard: it breaks apart where it is.
  function breakDebris(S, v) {
    const type = S.K.type;
    if (!type) return;
    const d = M.PROP_DEFS[type], b = S.b;
    _cp.set(0, -(d.cy - d.base) * S.s, 0).applyQuaternion(b.q).add(b.pos);
    _q.copy(b.q);
    const vx = b.vel.x, vy = b.vel.y, vz = b.vel.z;
    debris.free(S);
    breakApart(type, d, S.s, _cp, _q, vx, vy, vz, Math.min(1.5, v / 10));
  }
  // A prop standing in the world becomes a rigid body (and whatever is stacked on it comes along).
  function pushProp(p, list) {
    if (p.broken || !MOVABLE[p.type]) return null;
    p.broken = true;
    if (p.mesh) { p.mesh.setMatrixAt(p.idx, ZERO); p.mesh.instanceMatrix.needsUpdate = true; }
    jigs.delete(p);
    const S = debris.spawn('move:' + p.type, _cp.set(p.x, p.y, p.z), _q.setFromAxisAngle(UPV, p.yaw), ZV, ZV, { s: p.s });
    for (const q of list) if (q.base === p) { const S2 = pushProp(q, list); if (S2) S2.b.vel.y += 1; }
    return S;
  }

  // ---- Rocks: small ones shatter into chunks and pebbles; big ones are hard and slippery and send things
  // off at an angle ----
  const ROCK_DEF = { label: 'Rock', bonus: 10 };
  const rockM = (r, m) => composeYaw(r.x, r.y, r.z, r.yaw, r.s, r.s * (0.7 + hash2(r.x | 0, r.z | 0) * 0.5), r.s, m);
  const rockTint = (r, c) => (r.painted ? c.copy(r.col).lerp(WHITE, 0.55) : c.copy(r.col)).multiplyScalar(r.b);
  const randQ = () => _q.setFromEuler(_e.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
  function shatterRock(r, vx, vy, vz) {
    r.gone = true; r.broken = true;
    if (r.mesh) { r.mesh.setMatrixAt(r.idx, ZERO); r.mesh.instanceMatrix.needsUpdate = true; }
    const col = rockTint(r, _c2).getHex(), n = 5 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n + 6; i++) {
      const chunk = i < n, a = (i / n) * 6.28 + Math.random() * 0.6, sp = chunk ? 2 + Math.random() * 4 : 3 + Math.random() * 6;
      _p.set(r.x + Math.cos(a) * r.s * 0.35, r.y + r.s * (0.25 + Math.random() * 0.4), r.z + Math.sin(a) * r.s * 0.35);
      _vel.set(vx * 0.3 + Math.cos(a) * sp, 2.5 + Math.random() * 4.5, vz * 0.3 + Math.sin(a) * sp);
      _w.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
      debris.spawn('stone', _p, randQ(), _vel, _w, { s: chunk ? r.s * (0.3 + Math.random() * 0.2) : 0.05 + Math.random() * 0.08, color: col, life: 40 });
    }
    fxp.set(r.x, r.y + r.s * 0.4, r.z);
    burst(fxp, '#cfc8bb', 22, 6, 0.5, 1); burst(fxp, '#a29c90', 12, 3.5, 0.9, 1.4);
    sfx.snd.impact('rock', 1, fxp); sfx.snd.hit('stone', 1, fxp); sfx.noiseBurst(0.28, 'lowpass', 1800, 160, 0.2);
    hooks.onSmash(ROCK_DEF, Math.round(ROCK_DEF.bonus * (1 + Math.max(0, r.z) / 500)), fxp);
  }
  // Pebbles lying in the grass are part of the ground until something lands or rolls next to them: then
  // they become little rigid bodies, thrown away from the hit (and the loose ones nearby are kicked again).
  function scatter(x, y, z, r, strength) {
    for (let ci = Math.floor((z - r) / CH); ci <= Math.floor((z + r) / CH); ci++) {
      const ch = chunks.get(ci);
      if (!ch || !ch.pebbles) continue;
      for (const q of ch.pebbles) {
        if (q.gone) continue;
        const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz);
        if (d > r) continue;
        q.gone = q.moved = true;
        q.mesh.setMatrixAt(q.idx, ZERO); q.mesh.instanceMatrix.needsUpdate = true;
        const k = strength * (1 - d / r) * (0.6 + Math.random() * 0.8);
        _vel.set((dx / (d || 1)) * k + (Math.random() - 0.5), k * (0.5 + Math.random() * 0.7), (dz / (d || 1)) * k + (Math.random() - 0.5));
        _w.set((Math.random() - 0.5) * k * 6, (Math.random() - 0.5) * k * 6, (Math.random() - 0.5) * k * 6);
        debris.spawn('stone', _p.set(q.x, q.y + 0.03, q.z), _q.setFromEuler(_e.set(q.rx, q.yaw, q.rz)), _vel, _w, { s: q.s, color: q.col, life: 40 });
      }
    }
    debris.blast(x, y, z, strength * 0.6, r);
  }

  // ---- Squash and stretch: mushrooms, bushes, hay and pumpkins squash when hit and wobble back ----
  const jigs = new Map(); // thing -> its spring { a: squash (+) / stretch (-), v }
  function jiggle(o, amt) {
    let j = jigs.get(o);
    if (!j) jigs.set(o, j = { a: 0, v: 0 });
    j.v += Math.min(1.4, amt) * 7;
  }
  function shapeOf(o, a) {
    const sy = 1 - a, sx = 1 + a * 0.55;
    if (o.tramp) { o.mesh.scale.set(o.s * sx, o.s * sy, o.s * sx); return; }
    if (o.broken || o.gone || !o.mesh) return;
    if (o.def && o.def.breakAt != null) composeYaw(o.x, o.gy + o.def.base * o.s, o.z, o.yaw, o.s * sx, o.s * sy, o.s * sx, _m4);
    else composeYaw(o.x, o.y, o.z, o.yaw, o.s * sx, o.s * sy, o.s * sx, _m4);
    o.mesh.setMatrixAt(o.idx, _m4); o.mesh.instanceMatrix.needsUpdate = true;
  }
  function updateJiggles(dt) {
    for (const [o, j] of jigs) {
      const w = o.tramp ? 11 : 15, zt = 0.15; // a springy cap: about 2 wobbles a second, dying away
      for (let h = dt, k = 0; k < 3; k++) { const st = h / 3; j.v += (-w * w * j.a - 2 * zt * w * j.v) * st; j.a += j.v * st; }
      j.a = Math.max(-0.35, Math.min(0.55, j.a));
      if (Math.abs(j.a) < 0.003 && Math.abs(j.v) < 0.03) { shapeOf(o, 0); jigs.delete(o); continue; }
      shapeOf(o, j.a);
    }
  }
  const boing = v => { sfx.sweep(180, 520 + Math.min(400, v * 25), 0.22, 'sine', 0.08 + Math.min(0.1, v * 0.006)); sfx.noiseBurst(0.08, 'lowpass', 900, 200, 0.05); };

  // ---- Trampoline mushrooms: giant springy toadstools in the meadows. Land on the cap and it squashes and
  // throws you high and on down the field ----
  const trampMat = MZ('mushrooms') ? (() => { const m = texToon('mushrooms'); m.color.set('#ffd9ef'); m.emissive = new THREE.Color('#ff4fa8'); m.emissiveIntensity = 0.12; return m; })() : null;
  function trampHit(b, tp) {
    if (tp.gone) return 0;
    const dx = b.pos.x - tp.cx, dz = b.pos.z - tp.cz, d = Math.hypot(dx, dz);
    if (d > tp.r + b.R * 0.5 || b.vel.y > 2) return 0;
    const top = tp.top - (d / tp.r) ** 2 * tp.r * 0.3; // the cap is a dome
    if (b.pos.y - b.R > top || b.pos.y < top - 1.4) return 0;
    _n.set((dx / tp.r) * 0.6, 1, (dz / tp.r) * 0.6).normalize();
    const vn = -b.vel.dot(_n);
    b.pos.y = top + b.R;
    if (vn < 0.5) return 0;
    // like a trampoline it gives back more than it got (the springy cap), and at least enough to fly
    // (the giant mushroom of the discoveries throws it even higher)
    b.vel.addScaledVector(_n, vn * (tp.mega ? 2.6 : 2.1));
    b.vel.y = Math.min(tp.mega ? 58 : 44, Math.max(b.vel.y, tp.mega ? 26 : 18));
    b.vel.z = Math.max(b.vel.z, tp.mega ? 12 : 7);
    b.w.multiplyScalar(0.8);
    jiggle(tp, 0.45 + Math.min(0.9, vn / 12));
    boing(vn + 10);
    fxp.set(tp.cx, tp.top, tp.cz);
    for (let i = 0; i < 16; i++) emit(fxp, _v.set((Math.random() - 0.5) * 6, 1 + Math.random() * 4, (Math.random() - 0.5) * 6), i % 2 ? '#ffffff' : '#ff9ad2', 0.9, 0.18, -6);
    if (hooks.onTramp) hooks.onTramp(fxp, vn, tp);
    return vn;
  }

  // ---- Discoveries (discover.js): something to find every 50-100 m, beside the middle of the lane where the throws
  // go. Here: where each one stands (on dry, open ground; else across the lane; else it becomes a rainbow ring floating
  // over the water) and its solid parts: the cart and the hive are props, the giant mushroom a trampoline, the golden
  // tree a tree, the hidden cave a rock dome. discover.js adds the chest and the ring, and what happens when found. ----
  // |x| from x[0] to x[0] + x[1], and how much room each needs
  const DPLACE = {
    chest: { x: [2.4, 1.2], r: 2.6 }, cart: { x: [2.6, 1.2], r: 2.2 }, hive: { x: [2.2, 1.2], r: 1.4 },
    shroom: { x: [3.6, 1.6], r: 3 }, goldtree: { x: [5, 2], r: 3.4 }, cave: { x: [10.5, 1.5], r: 5.6 },
  };
  // the golden tree: the painted oak, turned to gold (its colours kept as light and shade)
  const goldTreeMat = (() => {
    const m = swayPatch(MZ('oak') ? texToon('oak') : toon({ flatShading: true }), 'tree-gold'), sway = m.onBeforeCompile;
    m.emissive = new THREE.Color('#ffae1a'); m.emissiveIntensity = 0.2;
    m.onBeforeCompile = sh => {
      sway(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = mix(vec3(0.42, 0.22, 0.04), vec3(1.0, 0.78, 0.2), smoothstep(0.03, 0.32, l)) * (0.8 + 0.8 * l); }`);
    };
    return m;
  })();
  let GOLD = null;
  // the hidden cave's mouth: dark inside
  const caveMouthGeo = new THREE.CircleGeometry(1, 20, 0, Math.PI), caveMouthMat = new THREE.MeshBasicMaterial({ color: '#100b08' });
  const CAVE_MOUTH = [0, 0.02, -2.9, 1.45, 1.9]; // x, y, z, half-width, height in the model
  const DBUILD = {
    chest(ch, d, ao) { // a secret: tucked in among bushes, its lid toward the thrower
      d.yaw = Math.PI + (d.v - 0.5) * 0.7;
      ch.boxes.push({ x: d.x, y: d.gy + 0.45, y0: d.gy + 0.45, z: d.z, hx: 0.85, hy: 0.45, hz: 0.7 });
      const bush = (dx, dz, s) => ({ type: 'bush', x: d.x + dx, y: T.groundHeight(d.x + dx, d.z + dz) - 0.15, z: d.z + dz, s, yaw: d.u * 6.28 + dx, b: 0.95 });
      d.trees = [bush(d.side * 0.3, 1.5, 1.25), bush(d.side * 1.8, 0.3, 1.05), bush(d.side * 1.3, -1.3, 0.8)];
      ao.push([d.x, d.z, 1.3]);
      d.c = V3(d.x, d.gy + 0.6, d.z); d.r = 4.2; d.top = 1.5;
    },
    cart(ch, d, ao) { // standing at an angle, a barrel or crate left beside it
      d.yaw = d.side * (0.9 + d.v * 1.3);
      d.props = [['cart', d.x, d.z, d.yaw, 1], [d.v < 0.5 ? 'barrel' : 'crate', d.x + d.side * 1.9, d.z + 1.4, d.u * 6.28, 0.9]];
      ao.push([d.x, d.z, 1.8]);
      d.c = V3(d.x, d.gy + 0.8, d.z); d.r = 4.2; d.top = 1.6;
    },
    hive(ch, d, ao) { // on its stump, the entrance turned toward the lane
      d.yaw = d.side * 0.5 + (d.v - 0.5) * 0.4;
      d.props = [['hive', d.x, d.z, d.yaw, 1]];
      ao.push([d.x, d.z, 0.8]);
      d.c = V3(d.x, d.gy + 0.9, d.z); d.r = 4; d.top = 1.6;
    },
    shroom(ch, d, ao) { // the meadow toadstool grown enormous: a mega trampoline
      const pd = M.PROP_DEFS.mushroom, cap = pd.cap, s = 3.6 + d.v * 0.5, yaw = d.u * 6.28, gy = d.gy - 0.05;
      const mesh = new THREE.Mesh(pd.geo, trampMat);
      mesh.position.set(d.x, gy, d.z); mesh.rotation.y = yaw; mesh.scale.setScalar(s); mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      const cs = Math.cos(yaw), sn = Math.sin(yaw), cx = d.x + (cap.x * cs + cap.z * sn) * s, cz = d.z + (-cap.x * sn + cap.z * cs) * s, hs = cap.top * s * 0.32;
      const tp = { cx, cz, r: cap.r * s, top: gy + cap.top * s, mesh, s, tramp: true, mega: true, disc: d };
      (ch.tramps = ch.tramps || []).push(tp);
      ch.boxes.push({ x: cx, y: gy + hs, y0: gy + hs, z: cz, hx: cap.r * s * 0.28, hy: hs, hz: cap.r * s * 0.28 }); // the stalk
      ao.push([cx, cz, cap.r * s * 1.1]);
      d.tp = tp; d.c = V3(cx, tp.top, cz); d.r = tp.r + 2.5; d.top = cap.top * s;
    },
    goldtree(ch, d, ao) {
      const G = GOLD || (GOLD = { ...M.TREE_DEFS.oak, leaves: ['#ffd84a', '#ffe98a', '#f2b632', '#fff3b0'] });
      const s = 1.15 + d.v * 0.25, t = { type: 'goldtree', x: d.x, y: d.gy - 0.15, z: d.z, s, yaw: d.u * 6.28, b: 1, def: G, disc: d };
      const m = instanced(G.geos ? G.geos[0] : M.treeGeo('oak', 0), goldTreeMat, [t], (q, o) => composeYaw(q.x, q.y, q.z, q.yaw, q.s, q.s, q.s, o), null, true);
      (ch.discMeshes = ch.discMeshes || []).push(m);
      ch.trees.push(t); ao.push([d.x, d.z, Math.max(0.6, G.canR * s * 0.85)]);
      d.c = V3(d.x, d.gy + G.canY * s * 0.8, d.z); d.r = G.canR * s + 2.5; d.top = (G.canY + G.canR) * s;
    },
    cave(ch, d, ao) { // a mound of boulders, its dark mouth looking back up the lane
      d.yaw = d.side * 0.55;
      const g = new THREE.Group(), body = new THREE.Mesh(MESHY.cave.parts.hi, meshyMat('cave')), mouth = new THREE.Mesh(caveMouthGeo, caveMouthMat);
      body.castShadow = body.receiveShadow = true;
      const [mx, my, mz, mw, mh] = CAVE_MOUTH;
      mouth.position.set(mx, my, mz); mouth.rotation.y = Math.PI; mouth.scale.set(mw, mh, 1);
      g.add(body, mouth); g.position.set(d.x, d.gy - 0.35, d.z); g.rotation.y = d.yaw; g.userData.r = 5;
      scene.add(g); ch.lms.push(g);
      (ch.domes = ch.domes || []).push({ x: d.x, y: d.gy - 1.1, z: d.z, r: 5.1 });
      ao.push([d.x, d.z, 5.5]);
      const fx = -Math.sin(d.yaw), fz = -Math.cos(d.yaw);
      d.out = V3(fx, 0, fz); d.mouth = V3(d.x + fx * 4.4, d.gy + 0.9, d.z + fz * 4.4);
      d.c = V3(d.x + fx * 2.5, d.gy + 2, d.z + fz * 2.5); d.r = 10; d.top = 4.5;
    },
    ring(ch, d) { d.c = V3(d.x, Math.max(d.gy, WL) + 5.5 + d.v * 4, d.z); d.r = 0; d.top = 0; },
  };
  function planDiscs(ch, ao, clear) {
    const out = [];
    for (const s of slotsIn(ch.z0, ch.z0 + CH)) {
      const { k, z, u, v } = s;
      let type = s.type, side = s.side, x = (u - 0.5) * 3;
      if (type === 'shroom' && !trampMat) type = 'ring';
      if (type === 'cave' && !MZ('cave')) type = 'ring';
      const P = DPLACE[type];
      if (P) {
        const at = sd => sd * (P.x[0] + u * P.x[1]);
        const ok = xx => !nearRiver(xx, z, P.r + 2) && !T.onLake(xx, z, P.r * 0.4 + 1.5) && T.terrainH(xx, z) > WL + 0.3 && clear(xx, z, P.r) && quickSlope(xx, z) < 1.6;
        if (ok(at(side))) x = at(side);
        else if (ok(at(-side))) { side = -side; x = at(side); }
        else { type = 'ring'; x = (u - 0.5) * 3; }
      }
      const d = { k, type, x, z, gy: T.groundHeight(x, z), side, u, v, yaw: 0 };
      DBUILD[type](ch, d, ao);
      if (DPLACE[type]) ch.excl.push([x, z, DPLACE[type].r]);
      out.push(d);
    }
    return out;
  }

  // ---- Grass and flowers flattened where things roll and land, springing back up (with a little
  // overshoot) once they have passed: a damped spring per spot, shared by every blade (see grassPatch) ----
  const NTRAIL = 16;
  const trail = Array.from({ length: NTRAIL }, () => ({ on: false, x: 0, z: 0, r: 0, t: 0, hold: 0, a: 0 }));
  let lastTrail = null;
  function flatten(x, z, r, hold = 0.12, fresh = false) {
    if (!fresh && lastTrail && lastTrail.on && Math.hypot(x - lastTrail.x, z - lastTrail.z) < r * 0.55) { lastTrail.t = Math.min(lastTrail.t, lastTrail.hold * 0.5); return; }
    let best = trail[0], bs = Infinity; // reuse the spot that has sprung back the most
    for (const q of trail) { const s = q.on ? Math.abs(q.a) + (q.t < q.hold ? 2 : 0) + 0.01 : -1; if (s < bs) { bs = s; best = q; } }
    Object.assign(best, { on: true, x, z, r, t: 0, hold, a: 0.4 });
    lastTrail = best;
  }
  function updateTrail(dt) {
    const W = 4.6, Z = 0.36, WD = W * Math.sqrt(1 - Z * Z);
    for (let i = 0; i < NTRAIL; i++) {
      const q = trail[i];
      if (q.on) {
        q.t += dt;
        if (q.t < q.hold) q.a = Math.min(1, q.a + dt * 12);
        else { const tt = q.t - q.hold; q.a = Math.exp(-Z * W * tt) * (Math.cos(WD * tt) + (Z * W / WD) * Math.sin(WD * tt)); if (tt > 2.6) q.on = false; }
      }
      U.trail.value[i].set(q.x, q.z, q.on ? q.r : 0, q.on ? q.a : 0);
    }
  }
  // flowers hit hard lose some petals
  function petals(x, z, r, n) {
    let left = n;
    for (let ci = Math.floor((z - r) / CH); ci <= Math.floor((z + r) / CH) && left > 0; ci++) {
      const ch = chunks.get(ci);
      if (!ch || !ch.small) continue;
      for (const f of ch.small[1]) {
        if (left <= 0) break;
        if (f.gone) continue;
        const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz);
        if (d > r) continue;
        const k = 1 - d / r;
        for (let i = 0; i < 2; i++, left--) leaf(f.x + (Math.random() - 0.5) * 0.3, f.y + f.h * 0.9, f.z + (Math.random() - 0.5) * 0.3, f.col,
          (dx / (d || 1)) * (1 + 3 * k) + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 3 * k, (dz / (d || 1)) * (1 + 3 * k) + (Math.random() - 0.5) * 2, 0.45 + Math.random() * 0.3);
      }
    }
  }

  // ---- Dandelions: seed heads in the meadows. Disturb one (or let a gust catch it) and its seeds float off
  // on the wind ----
  const DANDY = merge([part(new THREE.CylinderGeometry(0.02, 0.028, 0.92, 4), '#6f9a3a', { p: [0, 0.46, 0] }),
    part(new THREE.IcosahedronGeometry(0.11, 0), '#f6f6ee', { p: [0, 0.98, 0], s: [1, 0.9, 1], grad: [0.82, 1.06] }), part(new THREE.IcosahedronGeometry(0.035, 0), '#b89a3a', { p: [0, 0.98, 0] })]);
  const DANDY_BALD = merge([part(new THREE.CylinderGeometry(0.02, 0.028, 0.92, 4), '#6f9a3a', { p: [0, 0.46, 0] }), part(new THREE.IcosahedronGeometry(0.04, 0), '#a89040', { p: [0, 0.95, 0], s: [1, 0.6, 1] })]);
  const dandyM = (q, m) => composeYaw(q.x, q.y, q.z, q.yaw, q.k, q.h, q.k, m);
  const MAXSEED = 260;
  const seedGeo = new THREE.BufferGeometry();
  {
    const v = [0, -0.045, 0, 0.004, 0.02, 0, -0.004, 0.02, 0]; // the seed and its stalk...
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, c = Math.cos(a), s = Math.sin(a); v.push(0, 0.02, 0, c * 0.05 - s * 0.006, 0.04, s * 0.05 + c * 0.006, c * 0.05 + s * 0.006, 0.04, s * 0.05 - c * 0.006); } // ...and its fluffy parachute
    seedGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  }
  const seedMesh = new THREE.InstancedMesh(seedGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false }), MAXSEED);
  seedMesh.frustumCulled = false;
  for (let i = 0; i < MAXSEED; i++) seedMesh.setMatrixAt(i, ZERO);
  scene.add(seedMesh);
  const seeds = Array.from({ length: MAXSEED }, () => ({ on: false, p: V3(), v: V3(), ph: 0, life: 0, max: 1, gx: 1e9, gz: 0, gy: 0 }));
  let seedNext = 0;
  function seed(x, y, z, vx, vy, vz) {
    const S = seeds[seedNext]; seedNext = (seedNext + 1) % MAXSEED;
    S.on = true; S.p.set(x, y, z); S.v.set(vx, vy, vz); S.ph = Math.random() * 6.28; S.max = S.life = 7 + Math.random() * 7; S.gx = 1e9;
  }
  function blowDandelion(ch, q, k) {
    q.blown = true;
    ch.dandy[0].setMatrixAt(q.idx, ZERO); ch.dandy[0].instanceMatrix.needsUpdate = true;
    ch.dandy[1].setMatrixAt(q.idx, dandyM(q, _m4)); ch.dandy[1].instanceMatrix.needsUpdate = true;
    const top = q.y + q.h * 0.98;
    for (let i = 0, n = 12 + Math.floor(Math.random() * 8); i < n; i++) {
      const a = Math.random() * 6.28, sp = (0.3 + Math.random()) * k;
      seed(q.x + Math.cos(a) * 0.04, top + (Math.random() - 0.5) * 0.06, q.z + Math.sin(a) * 0.04, Math.cos(a) * sp, 0.3 + Math.random() * 0.8 * k, Math.sin(a) * sp);
    }
  }
  function puff(x, z, r, k) {
    for (let ci = Math.floor((z - r) / CH); ci <= Math.floor((z + r) / CH); ci++) {
      const ch = chunks.get(ci);
      if (!ch || !ch.dandy) continue;
      for (const q of ch.dandyList) { if (q.blown || q.gone) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < r) blowDandelion(ch, q, 0.6 + k * (1 - d / r)); }
    }
  }
  function updateSeeds(dt, t, cam) {
    const W = U.wind.value;
    for (let i = 0; i < MAXSEED; i++) {
      const S = seeds[i];
      if (!S.on) continue;
      S.life -= dt;
      if (S.life <= 0 || Math.abs(S.p.z - cam.z) > 200) { S.on = false; seedMesh.setMatrixAt(i, ZERO); continue; }
      // drifting with the wind and its gusts, rising and sinking on little puffs of air
      const k = Math.min(1, dt * 1.4);
      S.v.x += (W.x * W.z * 2.4 + Math.sin(t * 0.9 + S.ph) * 0.45 - S.v.x) * k;
      S.v.z += (W.y * W.z * 2.4 + Math.cos(t * 0.7 + S.ph * 1.3) * 0.45 - S.v.z) * k;
      S.v.y += (-0.12 + 0.32 * Math.sin(t * 0.6 + S.ph * 2) + gust * 0.25 - S.v.y) * k;
      S.p.addScaledVector(S.v, dt);
      const gy = groundFor(S, S.p.y) + 0.05;
      if (S.p.y < gy) { S.p.y = gy; S.v.set(0, 0, 0); S.life = Math.min(S.life, 1.2); }
      const sc = Math.min(1, S.life / 1.2) * Math.min(1, (S.max - S.life) * 4);
      seedMesh.setMatrixAt(i, _m4.compose(S.p, _q.setFromEuler(_e.set(Math.sin(t * 2 + S.ph) * 0.4, S.ph, Math.cos(t * 1.7 + S.ph) * 0.4)), _s.set(sc, sc, sc)));
    }
    seedMesh.instanceMatrix.needsUpdate = true;
  }

  // ---- Craters: a hard landing in soft ground throws up a rim of earth (and flattens the grass around it) ----
  const CRATER = { grass: '#7a5634', dirt: '#8f6842', mud: '#4f321b', sand: '#d9bd80', snow: '#eef4fb' }; // the earth under each soft surface
  const MAXK = 20;
  // a soft, broken bank of earth round the hole: rounded lumps of uneven size, unevenly spaced (some overlapping,
  // some gaps), low and smooth so it settles into the grass, and a few clods thrown farther out
  const rimGeo = (() => {
    const ps = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283 + (hash2(i, 41) - 0.5) * 0.5, rr = 0.78 + hash2(i, 42) * 0.24, sz = 0.13 + hash2(i, 43) * 0.15;
      ps.push(part(new THREE.IcosahedronGeometry(sz, 1), '#ffffff', { p: [Math.cos(a) * rr, -sz * 0.12, Math.sin(a) * rr], s: [1.7, 0.5, 1.0], r: [0, -a + Math.PI / 2, 0], grad: [0.74, 1.05] }));
    }
    for (let i = 0; i < 5; i++) {
      const a = hash2(i, 44) * 6.283, rr = 1.15 + hash2(i, 45) * 0.45, sz = 0.06 + hash2(i, 46) * 0.07;
      ps.push(part(new THREE.IcosahedronGeometry(sz, 1), '#ffffff', { p: [Math.cos(a) * rr, sz * 0.1, Math.sin(a) * rr], s: [1.3, 0.65, 1.0], r: [0, -a, 0], grad: [0.78, 1.05] }));
    }
    return merge(ps);
  })();
  const rims = new THREE.InstancedMesh(rimGeo, toon(), MAXK);
  rims.frustumCulled = false; rims.receiveShadow = true;
  for (let i = 0; i < MAXK; i++) { rims.setMatrixAt(i, ZERO); rims.setColorAt(i, _c.set(0xffffff)); }
  scene.add(rims);
  const rimState = Array.from({ length: MAXK }, () => ({ life: 0, p: V3(), q: new THREE.Quaternion(), s: 1, sx: 1, sz: 1 }));
  let rimNext = 0;
  function crater(x, z, size, color) {
    const i = rimNext, st = rimState[i]; rimNext = (rimNext + 1) % MAXK;
    T.groundNormal(x, z, _n);
    st.q.setFromUnitVectors(UPV, _n).multiply(_q.setFromAxisAngle(UPV, Math.random() * 6.28));
    st.p.set(x, T.groundHeight(x, z), z); st.s = size; st.life = 28; st.sx = 0.85 + Math.random() * 0.3; st.sz = 0.85 + Math.random() * 0.3;
    rims.setColorAt(i, _c.set(color)); rims.instanceColor.needsUpdate = true;
    rims.setMatrixAt(i, _m4.compose(st.p, st.q, _s.set(size * st.sx, size * 0.2, size * st.sz))); rims.instanceMatrix.needsUpdate = true;
  }
  function updateRims(dt) {
    let dirty = false;
    for (let i = 0; i < MAXK; i++) {
      const st = rimState[i];
      if (st.life <= 0) continue;
      const grow = st.life > 27.7 ? (28 - st.life) / 0.3 : 1; // pops up fast...
      st.life -= dt;
      const sink = st.life < 3 ? 1 - st.life / 3 : 0; // ...and settles back in the end
      if (st.life <= 0) { rims.setMatrixAt(i, ZERO); dirty = true; continue; }
      if (grow < 1 || sink > 0) {
        const k = st.s, hgt = k * Math.min(1, grow) * (1 - sink) * (0.25 + 0.75 * Math.min(1, grow));
        rims.setMatrixAt(i, _m4.compose(_p.copy(st.p).addScaledVector(UPV, -sink * 0.1 * k), st.q, _s.set(k * st.sx, Math.max(0.001, hgt), k * st.sz)));
        dirty = true;
      }
    }
    if (dirty) rims.instanceMatrix.needsUpdate = true;
  }

  // ---- Gusts: now and then the wind picks up for a few seconds (more sway, more leaves, seeds fly) ----
  let gust = 0, gustT = 5, gustLife = 0, gustA = 0;
  function updateGust(dt) {
    gustT -= dt;
    if (gustT <= 0) { gustT = 7 + Math.random() * 10; gustLife = 3; gustA = 0.5 + Math.random() * 0.6; }
    if (gustLife > 0) { gustLife -= dt; gust = Math.sin(Math.PI * (1 - Math.max(0, gustLife) / 3)) * gustA; } else gust = 0;
  }

  // ---------- Collisions with props, trees, rocks, buildings ----------
  const PROP_SOUND = {
    wood: s => { sfx.snd.knock('wood', s); },
    hay: s => { sfx.snd.leaves(0.5 + 0.5 * s); sfx.snd.knock('soft', s); }, // dry straw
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
    jigs.delete(p);
    breakApart(p.type, p.def, p.s, _cp.set(p.x, p.gy + p.def.base * p.s, p.z), _q.setFromAxisAngle(UPV, p.yaw), vx, vy, vz, Math.min(1.5, Math.hypot(vx, vy, vz) / 12));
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
  // A hit on a hard surface with restitution e and Coulomb friction mu: the bounce along the normal, and the
  // sliding along the surface slowed by at most mu x the bounce (which also sets it spinning). Slippery,
  // hard things (stone, mushroom caps) send it off at an angle; grippy ones stop it dead.
  function bounceSurf(b, pen, e, mu) {
    const vn = b.vel.dot(_n);
    b.pos.addScaledVector(_n, pen);
    if (vn >= 0) return 0;
    const jn = -(1 + e) * vn;
    b.vel.addScaledVector(_n, jn);
    _t.copy(b.vel).addScaledVector(_n, -b.vel.dot(_n));
    const vt = _t.length();
    if (vt > 1e-4) {
      const k = Math.min(1, (mu * jn) / vt);
      b.vel.addScaledVector(_t, -k);
      b.w.addScaledVector(_cr.crossVectors(_n, _t), (k * 0.5) / Math.max(0.15, b.R));
    }
    return -vn;
  }
  // ---- Continuous collision: a fast throw can move further in one physics step than a fence board is
  // thick, so its path this step (p0 -> its position now) is also tested against boxes (grown by its
  // radius), trunks and rocks. These return where along the path it first touches (0..1), setting _n to the
  // surface there, or -1. ----
  const SW = new Float64Array(9);
  function sweepBox(p0, p1, bx, by, bz, hx, hy, hz) {
    SW[0] = p0.x - bx; SW[1] = p0.y - by; SW[2] = p0.z - bz; SW[3] = p1.x - p0.x; SW[4] = p1.y - p0.y; SW[5] = p1.z - p0.z; SW[6] = hx; SW[7] = hy; SW[8] = hz;
    let t0 = 0, t1 = 1, ax = -1;
    for (let a = 0; a < 3; a++) {
      const o = SW[a], d = SW[a + 3], h = SW[a + 6];
      if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) return -1; continue; }
      let ta = (-h - o) / d, tb = (h - o) / d;
      if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
      if (ta > t0) { t0 = ta; ax = a; }
      if (tb < t1) t1 = tb;
      if (t0 > t1) return -1;
    }
    if (ax < 0) return -1; // it started inside: the overlap test deals with that
    _n.set(0, 0, 0).setComponent(ax, -Math.sign(SW[ax + 3]));
    return t0;
  }
  function sweepSphere(p0, p1, cx, cy, cz, r, flat) { // flat: a vertical cylinder (tree trunk), in x and z only
    const dx = p1.x - p0.x, dy = flat ? 0 : p1.y - p0.y, dz = p1.z - p0.z, fx = p0.x - cx, fy = flat ? 0 : p0.y - cy, fz = p0.z - cz;
    const a = dx * dx + dy * dy + dz * dz, b2 = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - r * r;
    if (c <= 0 || a < 1e-9) return -1;
    const disc = b2 * b2 - a * c;
    if (disc < 0) return -1;
    const t = (-b2 - Math.sqrt(disc)) / a;
    if (t < 0 || t > 1) return -1;
    _n.set(fx + dx * t, fy + dy * t, fz + dz * t).normalize();
    return t;
  }
  const SWEPT = { pen: 0 };

  const _ca = new THREE.Vector3();
  let cpA = null, cpB = null, cpR = 0, cpNear = 0, cpBest = 1, cpP0 = null, cpT0 = 0;
  let lx = 0, hx = 0, ly = 0, hy = 0, lz = 0, hz = 0;
  const cpOff = (x, y, z, ex, ey, ez) => x + ex < lx || x - ex > hx || y + ey < ly || y - ey > hy || z + ez < lz || z - ez > hz;
  // Where a sweep starts (the object, or for a thin thing the near point) and how much the thing is grown: the
  // camera's radius, or less if the start is already that close to it (the object lying against a boulder), so
  // the start is never inside. gC, gA: how far the near point and the object are from its surface. -1: skip it
  // (the object is in it: a ball in a bush).
  function cpPick(thin, gC, gA) {
    if (thin && gC > cpR) { cpP0 = _ca; cpT0 = cpNear; return cpR; }
    if (gA < 0.05) return -1;
    cpP0 = cpA; cpT0 = 0; return Math.min(cpR, gA - 0.03);
  }
  function cpHit(t) { if (t >= 0) { const T = cpT0 + (1 - cpT0) * t; if (T < cpBest) cpBest = T; } }
  function cpBall(x, y, z, R0, thin) {
    if (cpOff(x, y, z, R0, R0, R0)) return;
    const gC = Math.hypot(_ca.x - x, _ca.y - y, _ca.z - z) - R0, gA = Math.hypot(cpA.x - x, cpA.y - y, cpA.z - z) - R0;
    const g = cpPick(thin, gC, gA);
    if (g >= 0) cpHit(sweepSphere(cpP0, cpB, x, y, z, R0 + g, false));
  }
  function cpBox(q, thin) {
    if (cpOff(q.x, q.y, q.z, q.hx, q.hy, q.hz)) return;
    const gap = p => Math.max(Math.abs(p.x - q.x) - q.hx, Math.abs(p.y - q.y) - q.hy, Math.abs(p.z - q.z) - q.hz);
    const g = cpPick(thin, gap(_ca), gap(cpA));
    if (g >= 0) cpHit(sweepBox(cpP0, cpB, q.x, q.y, q.z, q.hx + g, q.hy + g, q.hz + g));
  }
  function cpTrunk(x, z, y0, top, R0) { // a post up to where the crown starts
    if (cpOff(x, (y0 + top) / 2, z, R0, (top - y0) / 2, R0)) return;
    const gap = p => { const d = Math.hypot(p.x - x, p.z - z) - R0; return p.y > top ? Math.max(d, p.y - top) : d; };
    const g = cpPick(true, gap(_ca), gap(cpA));
    if (g < 0) return;
    const t = sweepSphere(cpP0, cpB, x, 0, z, R0 + g, true);
    if (t >= 0 && cpP0.y + (cpB.y - cpP0.y) * t < top + g) cpHit(t);
  }
  const LOW = 1.3; // half-height below which a thing is 'low' (fences, crates, hay, snowmen, low walls)
  const lowRock = k => k.s < 1.1, lowBox = q => q.hy < LOW;
  const cpProps = list => { for (const p of list) if (!p.broken && !lowBox(p) && (cpNear < 1 || !thinProp(p))) cpBox(p, thinProp(p)); };
  // ---- Camera collision: how far along the line from the object (a) out to the camera (b) it is clear (0..1),
  // for a camera that is a ball of radius r. Big solid things (buildings, ruins, rock domes, boulders) count all
  // along the line, so they never stand between the camera and the object. Thin things (trunks, leafy crowns,
  // tall posts) only count from 'near' on (the part of the line by the camera; near >= 1: not at all): they may
  // pass between for a moment, and camPush keeps the camera out of them. Low things (fences, rails, crates,
  // barrels, small rocks) are left to camTop: the camera rises over them instead. ----
  const thinProp = p => p.hy < 1.6 || Math.max(p.hx, p.hz) < 1.6;
  function camProbe(a, b, r, near = 0) {
    cpA = a; cpB = b; cpR = r; cpNear = near; cpBest = 1;
    _ca.lerpVectors(a, b, near);
    lx = Math.min(a.x, b.x) - r; hx = Math.max(a.x, b.x) + r; ly = Math.min(a.y, b.y) - r; hy = Math.max(a.y, b.y) + r;
    lz = Math.min(a.z, b.z) - r; hz = Math.max(a.z, b.z) + r;
    for (let c = Math.floor((lz - 12) / CH), c1 = Math.floor((hz + 12) / CH); c <= c1; c++) {
      const ch = chunks.get(c);
      if (!ch) continue;
      if (near < 1) for (const tr of ch.trees) {
        if (tr.gone) continue;
        const def = tr.def;
        if (def.trunkR) cpTrunk(tr.x, tr.z, tr.y, tr.y + def.trunkH * tr.s, def.trunkR * tr.s);
        if (def.canR) cpBall(tr.x, tr.y + def.canY * tr.s, tr.z, def.canR * tr.s * 0.85, true);
      }
      for (const k of ch.rocks) if (!k.gone && !lowRock(k)) cpBall(k.x, k.y + k.s * 0.2, k.z, k.s * 0.95, false);
      if (ch.domes) for (const d of ch.domes) if (!d.gone) cpBall(d.x, d.y, d.z, d.r, false);
      for (const q of ch.boxes) if (!q.gone && !lowBox(q)) cpBox(q, false);
      cpProps(ch.props);
    }
    for (const vis of riverVis.values()) if (vis.r.z0 > lz - 25 && vis.r.z0 < hz + 25) cpProps(vis.props);
    return cpBest;
  }
  // Pushes a camera (a ball of radius r at p) out of the thin things it is in (trunks, leafy crowns, tall posts):
  // sideways off a trunk, straight out of a crown, the shortest way out of a post. A slide round them as it
  // passes, never a jump: if where it wants to be passes right through a trunk, it keeps to the side it was on
  // and slides round the trunk (at most 5 radians a second) instead of flicking across.
  // (Moving fast, following a fast throw low through a wood, it passes a trunk in a frame or two: a slide would
  // hold it on the far side of the trunk for a frame and then let go, a jump of up to 8 m. It is only pushed off.)
  let slide = null; // { tr, ang }: the trunk it is sliding round, and where round it, it is
  const camIn = new THREE.Vector3();
  let camFast = false;
  function camPush(p, r, dt = 0) {
    camFast = dt > 0 && camIn.distanceToSquared(p) > (30 * dt) ** 2;
    camIn.copy(p);
    if (camFast) slide = null;
    if (slide) {
      const tr = slide.tr, R = tr.def.trunkR * tr.s + r, dx = p.x - tr.x, dz = p.z - tr.z, d = Math.hypot(dx, dz);
      if (tr.gone || d > R + 3 || p.y > tr.y + tr.def.trunkH * tr.s) slide = null;
      else {
        let da = Math.atan2(dz, dx) - slide.ang;
        da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI;
        const step = 5 * dt * (1 + 4 * Math.max(0, d - R)); // once clear of it, it catches up quickly
        slide.ang += Math.max(-step, Math.min(step, da));
        if (Math.abs(da) <= step && d >= R) slide = null; // caught up and clear of it: let go
        else { const D = Math.max(R, d); p.x = tr.x + Math.cos(slide.ang) * D; p.z = tr.z + Math.sin(slide.ang) * D; }
      }
    }
    const props = list => {
      for (const q of list) {
        if (q.broken || lowBox(q) || !thinProp(q)) continue;
        const ox = q.hx + r - Math.abs(p.x - q.x), oy = q.hy + r - Math.abs(p.y - q.y), oz = q.hz + r - Math.abs(p.z - q.z);
        if (ox <= 0 || oy <= 0 || oz <= 0) continue;
        if (oy < ox && oy < oz && p.y > q.y) p.y += oy; else if (ox < oz) p.x += Math.sign(p.x - q.x || 1) * ox; else p.z += Math.sign(p.z - q.z || 1) * oz;
      }
    };
    for (let pass = 0; pass < 2; pass++) {
      for (let c = Math.floor((p.z - 8) / CH), c1 = Math.floor((p.z + 8) / CH); c <= c1; c++) {
        const ch = chunks.get(c);
        if (!ch) continue;
        for (const tr of ch.trees) {
          if (tr.gone) continue;
          const def = tr.def, dx = p.x - tr.x, dz = p.z - tr.z;
          if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue;
          if (def.trunkR && (!slide || slide.tr !== tr)) { // a post with a rounded top, so passing over its top is smooth too
            const R = def.trunkR * tr.s + r, top = tr.y + def.trunkH * tr.s, dy = Math.max(0, p.y - top), d = Math.hypot(dx, dy, dz);
            if (d < R) {
              if (dy === 0 && !slide && dt > 0 && !camFast) slide = { tr, ang: Math.atan2(dz, dx) };
              if (d > 1e-4) { const k = R / d; p.x = tr.x + dx * k; p.z = tr.z + dz * k; if (dy > 0) p.y = top + dy * k; } else p.x = tr.x + R;
            }
          }
          if (def.canR) {
            const R = def.canR * tr.s * 0.85 + r, cy = tr.y + def.canY * tr.s, dy = p.y - cy, d = Math.hypot(p.x - tr.x, dy, p.z - tr.z);
            if (d < R && d > 1e-4) { const k = R / d; p.x = tr.x + (p.x - tr.x) * k; p.y = cy + dy * k; p.z = tr.z + (p.z - tr.z) * k; }
          }
        }
        props(ch.props);
      }
      for (const vis of riverVis.values()) if (Math.abs(vis.r.z0 - p.z) < 25) props(vis.props);
    }
    return p;
  }
  // The top of the low things (see camProbe) under a camera of radius r at x, z, or -Infinity: it stays above them.
  function camTop(x, z, r) {
    let top = -Infinity;
    const props = list => { for (const p of list) if (!p.broken && lowBox(p) && Math.abs(x - p.x) < p.hx + r && Math.abs(z - p.z) < p.hz + r) top = Math.max(top, p.y + p.hy); };
    for (let c = Math.floor((z - 3) / CH), c1 = Math.floor((z + 3) / CH); c <= c1; c++) {
      const ch = chunks.get(c);
      if (!ch) continue;
      props(ch.props);
      for (const q of ch.boxes) if (!q.gone && lowBox(q) && Math.abs(x - q.x) < q.hx + r && Math.abs(z - q.z) < q.hz + r) top = Math.max(top, q.y + q.hy);
      for (const k of ch.rocks) if (!k.gone && lowRock(k) && (x - k.x) ** 2 + (z - k.z) ** 2 < (k.s * 0.95 + r) ** 2) top = Math.max(top, k.y + k.s * 1.15);
    }
    for (const vis of riverVis.values()) if (Math.abs(vis.r.z0 - z) < 25) props(vis.props);
    return top;
  }

  // Checks a body against everything solid nearby: the thrown object (S null), or a shoved barrel, crate,
  // hay bale or pumpkin (S its debris slot). prev: where it was at the start of this step (for the swept
  // test); mass (kg): how hard it shoves what it hits. Returns the hardest hit speed.
  function collide(b, t, prev, mass = 3, S = null) {
    const R = b.R * 0.9, ci = Math.floor(b.pos.z / CH);
    const travel = prev ? Math.sqrt(prev.distanceToSquared(b.pos)) : 0, sweep = travel > R * 0.5, M2 = R + travel;
    const at = tt => { b.pos.lerpVectors(prev, b.pos, tt).addScaledVector(_n, 0.003); }; // back to where it first touched
    let hit = 0;
    const testProps = list => {
      for (const p of list) {
        if (p.broken || Math.abs(p.x - b.pos.x) > p.hx + M2 || Math.abs(p.z - b.pos.z) > p.hz + M2 || Math.abs(p.y - b.pos.y) > p.hy + M2) continue;
        let h = hitBox(b, R, p.x, p.y, p.z, p.hx, p.hy, p.hz);
        if (!h && sweep) { const tt = sweepBox(prev, b.pos, p.x, p.y, p.z, p.hx + R, p.hy + R, p.hz + R); if (tt >= 0) { at(tt); h = SWEPT; } }
        if (!h) continue;
        const d = p.def, vn = -b.vel.dot(_n), sp = b.vel.length();
        if (vn > d.breakAt || (!d.bouncy && sp > d.breakAt * 1.7)) { // smashed to pieces
          smash(p, list, b.vel.x, b.vel.y, b.vel.z);
          b.vel.multiplyScalar(d.retain);
          hit = Math.max(hit, vn);
        } else if (d.bouncy) { // mushrooms squash and spring back: very bouncy and slippery, the springy cap
          // throws whatever hits it up and over (it keeps most of its way forward)
          b.pos.addScaledVector(_n, h.pen);
          _n.set(_n.x * 0.47, Math.max(0, _n.y) + 1, _n.z * 0.47).normalize();
          const v = bounceSurf(b, 0, SURF.mushroom.e, SURF.mushroom.mu);
          jiggle(p, Math.min(1.2, v / 7));
          if (v > 2) boing(v);
          hit = Math.max(hit, v * 0.5);
        } else if (MOVABLE[p.type] && vn > 0.4) { // shoved: it becomes a rigid body and takes some of the momentum
          const S2 = pushProp(p, list);
          if (S2) {
            _cp.copy(b.pos).addScaledVector(_n, -R);
            const v = exchange(b, mass, S2.b, S2.mass, _n, _cp, 0.3, 0.4);
            b.pos.addScaledVector(_n, h.pen);
            S2.b.vel.y += Math.min(2.5, v * 0.15); // a little hop, so it tips and tumbles instead of sliding
            if (d.soft) jiggle(p, v / 8);
            if (d.sound === 'wood') sfx.snd.knock(p.type === 'barrel' ? 'barrel' : 'wood', Math.min(1, v / 14), b.pos);
            else (PROP_SOUND[d.sound] || PROP_SOUND.wood)(Math.min(1, v / 25) * 0.5);
            hit = Math.max(hit, v);
          } else hit = Math.max(hit, bounceOff(b, h.pen, 0.35));
        } else {
          const v = bounceOff(b, h.pen, 0.35);
          if (d.soft) jiggle(p, v / 8);
          hit = Math.max(hit, v);
        }
      }
    };
    for (let c = ci - 1; c <= ci + 1; c++) {
      const ch = chunks.get(c);
      if (!ch) continue;
      testProps(ch.props);
      for (const tr of ch.trees) {
        if (tr.gone) continue;
        const dx = b.pos.x - tr.x, dz = b.pos.z - tr.z, d2 = dx * dx + dz * dz, def = tr.def;
        const reach = Math.max(def.trunkR, def.canR) * tr.s + R + travel;
        if (d2 > reach * reach) continue;
        const d = Math.sqrt(d2), tr2 = def.trunkR * tr.s + R, below = b.pos.y < tr.y + def.trunkH * tr.s;
        let pen = -1;
        if (def.trunkR && below) {
          if (d < tr2) { pen = tr2 - d; _n.set(dx / (d || 1), 0, dz / (d || 1)); }
          else if (sweep) { const tt = sweepSphere(prev, b.pos, tr.x, 0, tr.z, tr2, true); if (tt >= 0) { at(tt); pen = 0; } }
        }
        if (pen >= 0) { // trunk: solid. The tree springs away from the hit and shudders
          const v = bounceOff(b, pen, 0.3);
          if (v > 2) {
            shakeTree(tr, Math.min(1.2, v / 10), -_n.x, -_n.z);
            if (!S) leafBurst(tr.x, tr.y + def.canY * tr.s, tr.z, Math.round(4 + v), def.leaves);
            sfx.snd.knock('trunk', Math.min(1, v / 14), b.pos); // a deep woody thunk
            hit = Math.max(hit, v);
          }
        } else if (def.canR && !S) { // canopy: soft, the leaves slow it down
          const cy = tr.y + def.canY * tr.s, dy = b.pos.y - cy, cr = def.canR * tr.s;
          if (d2 + dy * dy < cr * cr && t - (tr.lastHit || -9) > 0.35) {
            tr.lastHit = t;
            const sp = b.vel.length();
            shakeTree(tr, Math.min(1, sp / 15), b.vel.x, b.vel.z);
            if (!def.trunkR && !def.rigid) jiggle(tr, Math.min(1, sp / 14)); // bushes squash and bounce back
            b.vel.multiplyScalar(def.trunkR ? 0.72 : 0.6);
            leafBurst(b.pos.x, b.pos.y, b.pos.z, Math.round(6 + sp * 0.8), def.leaves);
            sfx.snd.leaves(Math.min(1, sp / 20), b.pos);
            hit = Math.max(hit, 0.1);
          }
        }
      }
      for (const r of ch.rocks) {
        if (r.gone) continue;
        const rr = r.s * 0.95 + R, cy = r.y + r.s * 0.2, dx = b.pos.x - r.x, dy = b.pos.y - cy, dz = b.pos.z - r.z, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > (rr + travel) * (rr + travel)) continue;
        let pen = -1;
        if (d2 <= rr * rr) { const d = Math.sqrt(d2) || 1; _n.set(dx / d, dy / d, dz / d); pen = rr - d; }
        else if (sweep) { const tt = sweepSphere(prev, b.pos, r.x, cy, r.z, rr, false); if (tt >= 0) { at(tt); pen = 0; } }
        if (pen < 0) continue;
        const vn = -b.vel.dot(_n);
        if (r.breakable && vn > 11) { shatterRock(r, b.vel.x, b.vel.y, b.vel.z); b.vel.multiplyScalar(0.7); hit = Math.max(hit, vn); continue; }
        // stone is hard and slippery: it bounces things away at an angle rather than stopping them
        const v = bounceSurf(b, pen, SURF.rock.e * 0.45, SURF.rock.mu * 0.3);
        if (v > 3) {
          if (S) sfx.snd.knock('stone', Math.min(1, v / 14), b.pos); else sfx.snd.impact('rock', Math.min(1, v / 20), b.pos);
          fxp.copy(b.pos); burst(fxp, '#cfc8bb', 6, 3, 0.3, 0.6);
          if (v > 9 && !S) for (let i = 0; i < 3; i++) debris.spawn('stone', _p.copy(b.pos).addScaledVector(_n, -R), randQ(), _vel.set((Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5), ZV, { s: 0.05 + Math.random() * 0.05, color: rockTint(r, _c2).getHex() }); // chips fly off
          hit = Math.max(hit, v);
        }
      }
      if (ch.domes) for (const r of ch.domes) { // rock domes (the hidden caves): hard and slippery like the rocks
        if (r.gone) continue;
        const rr = r.r + R, dx = b.pos.x - r.x, dy = b.pos.y - r.y, dz = b.pos.z - r.z, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > (rr + travel) * (rr + travel)) continue;
        let pen = -1;
        if (d2 <= rr * rr) { const d = Math.sqrt(d2) || 1; _n.set(dx / d, dy / d, dz / d); pen = rr - d; }
        else if (sweep) { const tt = sweepSphere(prev, b.pos, r.x, r.y, r.z, rr, false); if (tt >= 0) { at(tt); pen = 0; } }
        if (pen < 0) continue;
        const v = bounceSurf(b, pen, SURF.rock.e * 0.45, SURF.rock.mu * 0.3);
        if (v > 3) { if (S) sfx.snd.knock('stone', Math.min(1, v / 14), b.pos); else sfx.snd.impact('rock', Math.min(1, v / 20), b.pos); fxp.copy(b.pos); burst(fxp, '#cfc8bb', 6, 3, 0.3, 0.6); hit = Math.max(hit, v); }
      }
      for (const bx of ch.boxes) {
        if (bx.gone || Math.abs(bx.x - b.pos.x) > bx.hx + M2 || Math.abs(bx.z - b.pos.z) > bx.hz + M2) continue;
        let h = hitBox(b, R, bx.x, bx.y, bx.z, bx.hx, bx.hy, bx.hz);
        if (!h && sweep) { const tt = sweepBox(prev, b.pos, bx.x, bx.y, bx.z, bx.hx + R, bx.hy + R, bx.hz + R); if (tt >= 0) { at(tt); h = SWEPT; } }
        if (h) { const v = bounceOff(b, h.pen, 0.3); if (v > 3) { sfx.snd.knock('thump', Math.min(1, v / 16), b.pos); hit = Math.max(hit, v); } }
      }
      if (!S && ch.tramps) for (const tp of ch.tramps) trampHit(b, tp);
    }
    for (const vis of riverVis.values()) if (Math.abs(vis.r.z0 - b.pos.z) < 20 + travel && Math.abs(b.pos.x) < BRIDGE_HW + 2) testProps(vis.props);
    // the pieces lying about (boards, stones, shoved barrels): momentum passes between them by their masses
    if (!S) hit = Math.max(hit, debris.hitBy(b, mass));
    return hit;
  }
  function reset() {
    const fix = (list, mesh) => { for (const p of list) if (p.broken && p.mesh) { p.broken = false; p.mesh.setMatrixAt(p.idx, composeYaw(p.x, p.gy + p.def.base * p.s, p.z, p.yaw, p.s, p.s, p.s, _m4)); p.mesh.instanceMatrix.needsUpdate = true; } };
    for (const ch of chunks.values()) {
      fix(ch.props);
      // shattered rocks grow back, pebbles lie where they were, dandelions are whole again
      for (const r of ch.rocks) if (r.broken && r.mesh) { r.broken = r.gone = false; r.mesh.setMatrixAt(r.idx, rockM(r, _m4)); r.mesh.instanceMatrix.needsUpdate = true; }
      if (ch.pebbles) for (const q of ch.pebbles) if (q.moved) { q.moved = q.gone = false; q.mesh.setMatrixAt(q.idx, _m4.compose(_p.set(q.x, q.y, q.z), _q.setFromEuler(_e.set(q.rx, q.yaw, q.rz)), _s.set(q.s, q.s, q.s))); q.mesh.instanceMatrix.needsUpdate = true; }
      if (ch.dandy) for (const q of ch.dandyList) if (q.blown) { q.blown = false; ch.dandy[0].setMatrixAt(q.idx, dandyM(q, _m4)); ch.dandy[1].setMatrixAt(q.idx, ZERO); ch.dandy[0].instanceMatrix.needsUpdate = ch.dandy[1].instanceMatrix.needsUpdate = true; }
    }
    for (const vis of riverVis.values()) fix(vis.props);
    debris.clear();
    for (const [o] of jigs) shapeOf(o, 0);
    jigs.clear();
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
    if (ch.domes) for (const r of ch.domes) if (!r.gone && inStrip(r.x, r.z, r.r)) { r.gone = true; stripHidden.push({ box: r }); }
    if (ch.tramps) for (const tp of ch.tramps) if (!tp.gone && inStrip(tp.cx, tp.cz, tp.r)) { tp.gone = true; tp.mesh.visible = false; stripHidden.push({ tramp: tp }); }
    if (ch.discs) for (const d of ch.discs) if (!d.gone && inStrip(d.x, d.z, 2)) { d.gone = true; stripHidden.push({ disc: d }); }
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
      if (it.tramp) { it.tramp.gone = false; it.tramp.mesh.visible = true; continue; }
      if (it.disc) { it.disc.gone = false; continue; }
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
    cloudU.uSunI.value = (1 - 0.8 * storm) * (1 - 0.75 * night);
    rainbowMat.uniforms.uA.value = 0.3 * (1 - 0.95 * night) * (1 - 0.4 * storm); // no rainbows in the dark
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
    updateGust(dt);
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
    SKY_SUN.set(0.35, 0.32 - 0.15 * mood.dusk, 1).normalize(); // the sun sits lower at dusk
    sunDir.set(0.25 * Math.sin(da) + 0.12, 0.9 - 0.55 * mood.dusk, 0.36 + 0.12 * Math.cos(da * 0.7) - 0.3 * mood.dusk).normalize();
    sun.position.copy(ctx.focus).addScaledVector(sunDir, 90);
    sun.target.position.copy(ctx.focus);
    U.cloudAmt.value = 0.16 + 0.06 * Math.sin(t * 0.03);
    applyMood(dt, t);
    U.wind.value.z *= 1 + gust * 0.8; // gusts: everything light sways harder for a few seconds
    if (mtnTex) {
      for (const m of mtnMats) m.color.copy(mtnRock.color).lerp(WHITE, 0.3);
      mtnCap.value.copy(mtnSnow.color); mtnLine.value = 0.6 - BW[3] * 0.36;
      mtnHaze.value.copy(skyU.horizon.value).lerp(scene.fog.color, 0.35); // the colour of the air just above the horizon
    }

    stream(cam.z, ctx.budget || 7, cam.y);
    streamRivers(cam.z);
    streamLakes(cam.z);

    // grass pushed by moving things
    const P = U.push.value;
    for (let i = 0; i < 4; i++) { const q = ctx.pushers[i]; if (q) P[i].set(q.x, q.y, q.z, q.r); else P[i].set(0, -99, 0, 0); }
    const sh = U.shock.value; if (sh.w > 0) { sh.z += dt * 14; sh.w = Math.max(0, sh.w - dt * 1.4); }
    updateShakes(dt);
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
    // the reactive world: flattened grass springing back, squashed things wobbling into shape, debris,
    // dandelion seeds on the wind, craters settling
    updateTrail(dt);
    updateJiggles(dt);
    debris.update(dt, ctx.focus, U.wind.value);
    debris.each(S => { if ((S.K.push || S.K.quiet) && !S.asleep) shadow(S.b.pos.x, S.b.pos.y, S.b.pos.z, S.b.R * 0.9, 0.45, S.wc && S.wc.on ? null : S.b.gq); });
    updateSeeds(dt, t, cam);
    updateRims(dt);
    if (gust > 0.3 && Math.random() < dt * 3 * gust) { // a strong gust catches a dandelion clock now and then
      const ch = chunks.get(Math.floor((ctx.focus.z + (Math.random() - 0.2) * 40) / CH));
      if (ch && ch.dandyList.length) { const q = ch.dandyList[Math.floor(Math.random() * ch.dandyList.length)]; if (!q.blown && !q.gone && Math.abs(q.x - cam.x) < 40) blowDandelion(ch, q, 0.4 + gust); }
    }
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
    if (warm.length && ctx.calm !== false) { const t0 = performance.now(); while (warm.length && performance.now() - t0 < 1.5) warm.shift()(); }
  }

  // Builds the world around z right now (loading, camera cuts). ms: time for the work that can wait (the land
  // right in view is always built at once); what is left is finished over the next frames.
  function prime(z, ms = 1e9) { stream(z, ms); streamRivers(z, true); streamLakes(z, true); }
  function setPointScale(s) { wU.uScale.value = s; wispU.uScale.value = s; }
  // Spots for animals: pastures near farms, open ground beside the lane.
  function pasturesNear(z0, z1) { const out = []; for (const ch of chunks.values()) if (ch.z0 + CH > z0 && ch.z0 < z1) out.push(...ch.pastures); return out; }
  // for testing: the blowing sand's strength and live dust devils, and a way to start one
  const sandState = () => ({ level: +sandLevel.toFixed(2), streamers: sandMesh.count, devils: devils.filter(d => d.t > 0).length });
  function dustDevil(x, z) { Object.assign(devils[0], { x, z, t: 14, max: 14, r: 1, h: 13, ph: 0 }); }
  function stats() { let g = 0, f = 0, tr = 0; for (const ch of chunks.values()) { g += ch.grass ? ch.grass.count : 0; f += ch.flowers ? ch.flowers.count : 0; tr += ch.trees.length; } return { chunks: chunks.size, grass: g, flowers: f, trees: tr, rivers: riverVis.size }; }

  return {
    update, prime, collide, camProbe, camPush, camTop, reset, impactFX, rollFX, splash, mark, leafBurst, setPointScale, pasturesNear, stats, shadow,
    groundHeight: T.groundHeight, groundNormal: T.groundNormal, surfaceAt: T.surfaceAt, waterAt: T.waterAt,
    biomeIndexAt: T.biomeIndexAt, weights: T.weights, BIOMES, SURF, WL, LANE, U, nearInfo, sun, GRAD,
    chunks, riverVis, sandState, dustDevil, lakeVis, lakesBetween: T.lakesBetween, chimneys, sparkles, wisps, skyIsles,
    mood, fog: scene.fog, clearStrip, unclearStrip, bw: BW, skySun: SKY_SUN, sunCol: skyU.sunCol.value, skyU, hemi,
    debris, flatten, scatter, puff, get gust() { return gust; },
    // for tests and filming: set things off directly
    test: {
      smash: (p, v) => { const ch = chunks.get(Math.floor(p.z / CH)); smash(p, ch ? ch.props : [p], v.x, v.y, v.z); },
      push: (p, v) => { const ch = chunks.get(Math.floor(p.z / CH)), S = pushProp(p, ch ? ch.props : [p]); if (S) { S.b.vel.copy(v); S.b.w.set(v.z * 1.5, 0, -v.x * 1.5); } return !!S; },
      shakeTree, shatterRock, jiggle, crater, trampHit,
    },
  };
}
