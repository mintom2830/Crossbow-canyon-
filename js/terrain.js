// The island: height field, baked sunlight, sky, water, grass and the painted map.
import * as THREE from './vendor/three.module.min.js';
import { clamp, lerp, smooth, noise2, fbm, makeRng, TAU } from './util.js';

export const SIZE = 720, HALF = SIZE / 2, CELL = 2.5, N = SIZE / CELL, V = N + 1;
export const SUN = new THREE.Vector3(-0.62, 0.5, 0.42).normalize();
export const FOG = 0xd9c3bd;

export const riverX = (z) => 46 * Math.sin(z * 0.0105 + 0.6) + 22 * Math.sin(z * 0.023 + 2);
const riverSlope = (z) => 0.483 * Math.cos(z * 0.0105 + 0.6) + 0.506 * Math.cos(z * 0.023 + 2);
export const riverDist = (x, z) => Math.abs(x - riverX(z)) / Math.hypot(1, riverSlope(z));

export const BRIDGES = [{ k: -7, y: 12 }, { k: 43, y: 12 }];
for (const b of BRIDGES) { b.z = b.k * 4 + 2; b.i = Math.round(riverX(b.z) / 4); b.x = b.i * 4; }

// level is a multiple of 3 so buildings sit on the shared build lattice.
export const POIS = [
  { id: 'boltwick', name: 'Boltwick', x: -168, z: 40, r: 54, level: 12 },
  { id: 'keep', name: 'Kestrel Keep', x: 152, z: -148, r: 38, level: 27 },
  { id: 'quarry', name: 'Quarrel Quarry', x: -128, z: -196, r: 40, level: 6 },
  { id: 'farm', name: "Fletcher's Farm", x: 188, z: 96, r: 50, level: 9 },
  { id: 'mill', name: 'Rustwater Mill', x: Math.round((riverX(84) + 30) / 4) * 4, z: 84, r: 21, level: 3 },
  { id: 'market', name: 'Mesa Market', x: 108, z: 232, r: 38, level: 18 },
  { id: 'works', name: 'Windlass Works', x: -112, z: 212, r: 46, level: 9 },
  { id: 'station', name: 'Saguaro Station', x: 252, z: -36, r: 34, level: 9 },
  { id: 'lodge', name: 'Lookout Lodge', x: -262, z: -84, r: 30, level: 21 },
  { id: 'camp', name: 'Bramble Camp', x: 74, z: -252, r: 28, level: 9 },
];
const poi = (id) => POIS.find((p) => p.id === id);
const bridgeEnd = (n, s) => ({ x: BRIDGES[n].x + s * 46, z: BRIDGES[n].z, level: BRIDGES[n].y, r: 9 });
const PADS = [bridgeEnd(0, -1), bridgeEnd(0, 1), bridgeEnd(1, -1), bridgeEnd(1, 1)];
export const ROADS = [
  ['boltwick', PADS[0]], [PADS[1], 'farm'], [PADS[1], 'keep'], ['farm', 'station'], ['boltwick', 'works'],
  ['boltwick', 'quarry'], ['boltwick', 'lodge'], ['works', PADS[2]], [PADS[3], 'market'], ['market', 'farm'],
  ['keep', 'camp'], ['station', 'keep'], ['quarry', PADS[0]],
].map(([a, b]) => {
  a = typeof a === 'string' ? poi(a) : a; b = typeof b === 'string' ? poi(b) : b;
  return { a, b, len: Math.hypot(a.x - b.x, a.z - b.z) };
});

function roadInfo(x, z) {
  let best = 1e9, lvl = 0;
  for (const R of ROADS) {
    const { a, b } = R, dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (R.len * R.len), 0, 1);
    const wob = Math.sin(t * Math.PI) * 9 * noise2(t * 3 + a.x, b.z);
    const px = a.x + dx * t - (dz / R.len) * wob, pz = a.z + dz * t + (dx / R.len) * wob;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) {
      best = d;
      // Hold level at both ends, climb through the middle.
      const ta = Math.min(0.4, a.r / R.len), tb = Math.min(0.4, b.r / R.len);
      lvl = lerp(a.level, b.level, smooth(ta, 1 - tb, t));
    }
  }
  return [best, lvl];
}

export const H = new Float32Array(V * V);      // height
const GRASS = new Float32Array(V * V);         // 0..1 how grassy
const ROAD = new Float32Array(V * V);          // 0..1 dirt
const LIT = new Float32Array(V * V), AO = new Float32Array(V * V);

function rawHeight(x, z) {
  let h = 10 + fbm(x * 0.008 + 7, z * 0.008, 4) * 9;
  const m = fbm(x * 0.0072 - 3, z * 0.0072 + 11, 3) + noise2(x * 0.045, z * 0.045) * 0.035;
  h += smooth(0.1, 0.135, m) * 13 + smooth(0.22, 0.25, m) * 13 + smooth(0.34, 0.37, m) * 12;
  const [rd, rl] = roadInfo(x, z);
  h = lerp(rl, h, smooth(4, 19, rd));
  // The gorge, in two rock steps, with the river at the bottom.
  const dr = riverDist(x, z), w = noise2(x * 0.05, z * 0.05) * 3.5;
  const floor = 2.6 + Math.max(0, noise2(x * 0.06 + 9, z * 0.06)) * 1.6;
  const ledge = Math.min(h, 7.4 + noise2(x * 0.03, z * 0.03 + 5));
  if (dr < 46) {
    h = lerp(ledge, h, smooth(29 + w, 32.5 + w, dr));
    h = lerp(Math.min(h, floor), h, smooth(20 + w, 23.5 + w, dr));
    h = lerp(-3.2, h, smooth(6.5, 13.5, dr + w * 0.3));
  }
  for (const p of PADS) h = lerp(p.level, h, smooth(p.r, p.r + 9, Math.hypot(x - p.x, z - p.z)));
  for (const p of POIS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 26) h = lerp(p.level, h, smooth(p.r, p.r + (p.id === 'mill' ? 5 : 22), d));
  }
  // Coastline.
  const ang = Math.atan2(z, x), R = 328 + 16 * noise2(Math.cos(ang) * 2.2 + 5, Math.sin(ang) * 2.2) + 5 * noise2(x * 0.03, z * 0.03);
  const e = smooth(R + 6, R - 34, Math.hypot(x, z));
  return lerp(-10, h, e);
}

export function generate() {
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) H[j * V + i] = rawHeight(i * CELL - HALF, j * CELL - HALF);
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, k = j * V + i, h = H[k];
    const ny = normalAt(x, z)[1];
    const [rd] = roadInfo(x, z);
    let road = 1 - smooth(2.2, 4.4, rd + noise2(x * 0.2, z * 0.2));
    let town = 0;
    for (const p of POIS) {
      const d = Math.hypot(x - p.x, z - p.z);
      const bare = { quarry: 0.95, works: 0.7, keep: 0.7, boltwick: 0.42, station: 0.8, market: 0.62, camp: 0.3, farm: 0.18, lodge: 0.25, mill: 0.5 }[p.id];
      town = Math.max(town, bare * (1 - smooth(p.r * 0.72, p.r, d)) * smooth(-0.35, 0.15, noise2(x * 0.07, z * 0.07) + bare * 0.5));
    }
    road = Math.max(road, town);
    ROAD[k] = road;
    const lush = smooth(-0.12, 0.2, fbm(x * 0.012 + 40, z * 0.012, 3) + 0.03) * smooth(34, 22, h);
    GRASS[k] = lush * smooth(1.6, 3, h) * smooth(0.8, 0.9, ny) * (1 - road);
    // Baked sunlight: march toward the sun through the height field.
    let lit = 1;
    for (let s = 3; s < 110; s += 3 + s * 0.05) {
      const d = heightAt(x + SUN.x * s, z + SUN.z * s) - (h + 0.4 + SUN.y * s);
      if (d > -1.2) lit = Math.min(lit, 1 - smooth(-1.2, 0.6 + s * 0.02, d));
      if (lit <= 0) break;
    }
    LIT[k] = lit;
    let occ = 0;
    for (let a = 0; a < 8; a++) {
      const c = Math.cos((a / 8) * TAU), s = Math.sin((a / 8) * TAU);
      occ += clamp((heightAt(x + c * 5, z + s * 5) - h) / 7, 0, 1) + clamp((heightAt(x + c * 13, z + s * 13) - h) / 18, 0, 1);
    }
    AO[k] = 1 - clamp(occ / 16, 0, 1) * 0.75;
  }
}

export function heightAt(x, z) {
  const fx = clamp((x + HALF) / CELL, 0, N - 0.001), fz = clamp((z + HALF) / CELL, 0, N - 0.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * V + i;
  const a = H[k], b = H[k + 1], c = H[k + V], d = H[k + V + 1];
  // Same diagonal as the mesh, so feet and shadows line up with what is drawn.
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function normalAt(x, z) {
  const e = 1.25, dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
  const l = Math.hypot(dx, 2 * e, dz);
  return [-dx / l, (2 * e) / l, -dz / l];
}
const gridAt = (A, x, z) => A[clamp(Math.round((z + HALF) / CELL), 0, N) * V + clamp(Math.round((x + HALF) / CELL), 0, N)];
export const grassAt = (x, z) => gridAt(GRASS, x, z);
export const roadAt = (x, z) => gridAt(ROAD, x, z);
export const litAt = (x, z) => gridAt(LIT, x, z);
export function clearGrass(x0, z0, x1, z1) {
  for (let j = Math.floor((z0 + HALF) / CELL); j <= Math.ceil((z1 + HALF) / CELL); j++)
    for (let i = Math.floor((x0 + HALF) / CELL); i <= Math.ceil((x1 + HALF) / CELL); i++) {
      const k = clamp(j, 0, N) * V + clamp(i, 0, N);
      GRASS[k] = 0; ROAD[k] = Math.max(ROAD[k], 0.55);
    }
}

// Tiling noise used by ground, water, cloud and storm shaders.
let noiseTex;
export function getNoiseTex() {
  if (noiseTex) return noiseTex;
  const S = 256, d = new Uint8Array(S * S * 4);
  const lattice = (n, seed) => { const r = makeRng(seed); return Array.from({ length: n * n }, () => r()); };
  const layers = [[8, 1], [16, 2], [32, 3], [64, 4]].map(([n, s]) => [n, lattice(n, s), lattice(n, s + 50), lattice(n, s + 90)]);
  const samp = (n, L, x, y) => {
    const fx = (x / S) * n, fy = (y / S) * n, i = fx | 0, j = fy | 0;
    let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const g = (a, b) => L[((b + n) % n) * n + ((a + n) % n)];
    return lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v);
  };
  const r = makeRng(5);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = (y * S + x) * 4;
    for (let c = 0; c < 3; c++) {
      let s = 0, a = 0.5, t = 0;
      for (const L of layers) { s += samp(L[0], L[1 + c], x, y) * a; t += a; a *= 0.6; }
      d[k + c] = 255 * clamp((s / t - 0.5) * 1.7 + 0.5, 0, 1);
    }
    d[k + 3] = 255 * r();
  }
  noiseTex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTex.generateMipmaps = true; noiseTex.anisotropy = 4; noiseTex.needsUpdate = true;
  return noiseTex;
}

let heightTex;
function getHeightTex() {
  const d = new Uint16Array(V * V * 4), f = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < V * V; k++) { d[k * 4] = f(H[k]); d[k * 4 + 1] = f(GRASS[k]); d[k * 4 + 2] = f(LIT[k]); d[k * 4 + 3] = f(1); }
  heightTex = new THREE.DataTexture(d, V, V, THREE.RGBAFormat, THREE.HalfFloatType);
  heightTex.magFilter = heightTex.minFilter = THREE.LinearFilter;
  heightTex.needsUpdate = true;
  return heightTex;
}

export const uTime = { value: 0 };

// Haze that glows toward the sun. Runs for every fogged material that knows the sun.
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  fogFactor *= fogFactor * 0.35 + 0.65;
  vec3 fogC = fogColor;
  #if ( defined( LAMBERT ) || defined( STANDARD ) ) && NUM_DIR_LIGHTS > 0
    float sunAmt = max( dot( normalize( -vViewPosition ), directionalLights[ 0 ].direction ), 0.0 );
    fogC = mix( vec3( 0.70, 0.75, 0.86 ), fogColor, smoothstep( 0.0, 0.5, sunAmt * 0.6 + 0.2 ) );
    fogC = mix( fogC, vec3( 1.0, 0.80, 0.56 ), pow( sunAmt, 5.0 ) * 0.8 );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );
#endif`;

export function buildTerrain(scene) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: getNoiseTex() };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aux; varying vec4 vAux; varying vec3 vWp; varying vec3 vWn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux = aux; vWp = position; vWn = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying vec4 vAux; varying vec3 vWp; varying vec3 vWn;')
      .replace('#include <color_fragment>', `
        vec3 wn = normalize( vWn );
        vec4 nA = texture2D( uNoise, vWp.xz * 0.021 );
        vec4 nB = texture2D( uNoise, vWp.xz * 0.13 );
        vec4 nX = texture2D( uNoise, vWp.zy * vec2( 0.045, 0.02 ) );
        vec4 nZ = texture2D( uNoise, vWp.xy * vec2( 0.045, 0.02 ) );
        vec4 nR = mix( nZ, nX, smoothstep( 0.35, 0.65, abs( wn.x ) / ( abs( wn.x ) + abs( wn.z ) + 0.001 ) ) );
        // Banded canyon rock.
        float ly = vWp.y + ( nA.r - 0.5 ) * 2.2 + ( nR.g - 0.5 ) * 0.5;
        vec3 rock = mix( vec3( 0.38, 0.10, 0.05 ), vec3( 0.64, 0.24, 0.10 ), smoothstep( 0.2, 0.8, 0.5 + 0.5 * sin( ly * 0.72 ) ) );
        rock = mix( rock, vec3( 0.80, 0.47, 0.26 ), smoothstep( 0.72, 0.9, 0.5 + 0.5 * sin( ly * 1.33 + 1.7 ) ) * 0.75 );
        rock = mix( rock, vec3( 0.26, 0.07, 0.06 ), smoothstep( 0.86, 0.97, 0.5 + 0.5 * sin( ly * 2.9 + 0.6 ) ) * 0.6 );
        rock *= 0.72 + 0.56 * nR.r;
        // Ground.
        vec3 grass = mix( vec3( 0.12, 0.23, 0.05 ), vec3( 0.36, 0.38, 0.08 ), smoothstep( 0.25, 0.75, nA.g * 0.7 + nB.r * 0.3 ) );
        vec3 dry = mix( vec3( 0.50, 0.21, 0.10 ), vec3( 0.68, 0.36, 0.17 ), nA.b );
        dry = mix( dry, vec3( 0.40, 0.16, 0.09 ), smoothstep( 0.62, 0.72, nB.g ) * 0.45 );
        vec3 dirt = mix( vec3( 0.50, 0.29, 0.16 ), vec3( 0.66, 0.42, 0.25 ), nB.g );
        vec3 sand = mix( vec3( 0.70, 0.52, 0.31 ), vec3( 0.80, 0.63, 0.41 ), nB.b );
        vec3 g = mix( dry, grass, smoothstep( 0.18, 0.5, vAux.x + ( nB.r - 0.5 ) * 0.5 ) );
        g = mix( g, dirt, smoothstep( 0.3, 0.6, vAux.y + ( nB.b - 0.5 ) * 0.35 ) );
        g = mix( sand, g, smoothstep( 1.2, 2.6, vWp.y + ( nA.g - 0.5 ) * 1.4 ) );
        g *= 0.88 + 0.24 * nB.r;
        g = mix( vec3( 0.36, 0.36, 0.24 ), g, smoothstep( -1.6, 0.35, vWp.y ) );
        float rk = smoothstep( 0.86, 0.72, wn.y + ( nB.g - 0.5 ) * 0.12 ) * smoothstep( -1.0, 1.0, vWp.y );
        diffuseColor.rgb = mix( g, rock, rk );`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 fn = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) );
        normal = normalize( mix( normal, fn, rk * 0.75 ) + ( viewMatrix * vec4( nR.g - 0.5, 0.0, nR.b - 0.5, 0.0 ) ).xyz * rk * 0.9 );`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= vAux.z;
        reflectedLight.indirectDiffuse *= vAux.w;`);
  };
  const C = 32, group = new THREE.Group();
  const nor = new Float32Array(V * V * 3);
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const k = j * V + i, l = H[j * V + Math.max(0, i - 1)], r = H[j * V + Math.min(N, i + 1)];
    const u = H[Math.max(0, j - 1) * V + i], d = H[Math.min(N, j + 1) * V + i];
    const nx = l - r, nz = u - d, ny = 2 * CELL, L = Math.hypot(nx, ny, nz);
    nor[k * 3] = nx / L; nor[k * 3 + 1] = ny / L; nor[k * 3 + 2] = nz / L;
  }
  for (let cj = 0; cj < N; cj += C) for (let ci = 0; ci < N; ci += C) {
    const P = [], NN = [], A = [], I = [];
    let max = -99;
    for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) {
      const gi = ci + i, gj = cj + j, k = gj * V + gi;
      P.push(gi * CELL - HALF, H[k], gj * CELL - HALF); max = Math.max(max, H[k]);
      NN.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]);
      A.push(GRASS[k], ROAD[k], LIT[k], AO[k]);
      if (i < C && j < C) { const a = j * (C + 1) + i, b = a + 1, c = a + C + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    }
    if (max < -8) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
    g.setAttribute('aux', new THREE.Float32BufferAttribute(A, 4));
    g.setIndex(I);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.matrixAutoUpdate = false;
    group.add(m);
  }
  scene.add(group);
  return group;
}

const SKY_GLSL = `
  vec3 skyColor( vec3 d, vec3 sun ) {
    float h = max( d.y, 0.0 ), s = max( dot( d, sun ), 0.0 );
    vec3 c = mix( vec3( 0.70, 0.75, 0.86 ), vec3( 0.40, 0.62, 0.88 ), smoothstep( 0.0, 0.28, h ) );
    c = mix( c, vec3( 0.16, 0.38, 0.74 ), smoothstep( 0.2, 0.85, h ) );
    float low = 1.0 - smoothstep( 0.0, 0.34, h );
    c = mix( c, vec3( 0.95, 0.76, 0.66 ), low * smoothstep( 0.0, 0.5, s * 0.6 + 0.2 ) * 0.8 );
    c = mix( c, vec3( 1.0, 0.80, 0.56 ), low * pow( s, 5.0 ) * 0.8 );
    c += vec3( 1.0, 0.72, 0.40 ) * ( pow( s, 24.0 ) * 0.28 + pow( s, 220.0 ) * 0.5 );
    c += vec3( 1.0, 0.95, 0.8 ) * smoothstep( 0.9993, 0.9997, s );
    return c;
  }`;

export function buildSky(scene) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, fog: false,
    uniforms: { uSun: { value: SUN }, uNoise: { value: getNoiseTex() }, uTime },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSun; uniform sampler2D uNoise; uniform float uTime; ${SKY_GLSL}
      void main() {
        vec3 d = normalize( vD ), c = skyColor( d, uSun );
        if ( d.y > 0.015 ) {
          vec2 uv = d.xz / ( d.y + 0.16 ) * 0.055 + uTime * 0.0006;
          float n = texture2D( uNoise, uv ).r * 0.62 + texture2D( uNoise, uv * 2.7 + 0.3 - uTime * 0.0004 ).g * 0.38;
          float n2 = texture2D( uNoise, uv + uSun.xz * 0.012 ).r * 0.62 + texture2D( uNoise, uv * 2.7 + 0.3 + uSun.xz * 0.02 ).g * 0.38;
          float a = smoothstep( 0.55, 0.74, n ) * smoothstep( 0.015, 0.16, d.y );
          float s = max( dot( d, uSun ), 0.0 );
          vec3 cl = mix( vec3( 0.74, 0.70, 0.80 ), vec3( 1.0, 0.95, 0.88 ), clamp( 0.62 + ( n - n2 ) * 5.0, 0.0, 1.0 ) );
          cl += vec3( 1.0, 0.7, 0.4 ) * pow( s, 8.0 ) * 0.35;
          c = mix( c, cl, a * 0.88 );
        }
        gl_FragColor = vec4( c, 1.0 );
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  dome.frustumCulled = false; dome.renderOrder = -10;
  scene.add(dome);

  // Far mesas out at sea, so the horizon has a shape.
  const P = [], I = [], r = makeRng(77);
  for (let m = 0; m < 30; m++) {
    const a = (m / 30) * TAU + r.range(-0.09, 0.09), R = r.range(800, 1300), w = r.range(50, 170), h = r.range(50, 150) * (r() < 0.3 ? 1.4 : 1);
    const cx = Math.cos(a) * R, cz = Math.sin(a) * R, sides = 22, base = P.length / 3;
    const rows = [[1.5, -6], [1.2, h * 0.3], [1.0, h * 0.4], [0.97, h * 0.66], [0.9, h * 0.7], [0.86, h * 0.98], [0.8, h]];
    for (const [k, y] of rows) for (let i = 0; i < sides; i++) {
      const t = (i / sides) * TAU, j = 1 + 0.24 * Math.sin(i * 0.9 + m) + 0.13 * Math.sin(i * 2.3 + m * 2) + 0.07 * Math.sin(i * 4.7 + y);
      P.push(cx + Math.cos(t) * w * k * j, y, cz + Math.sin(t) * w * 0.7 * k * j);
    }
    for (let q = 0; q < rows.length - 1; q++) for (let i = 0; i < sides; i++) {
      const a0 = base + q * sides + i, b0 = base + q * sides + ((i + 1) % sides);
      I.push(a0, a0 + sides, b0, b0, a0 + sides, b0 + sides);
    }
    for (let i = 1; i < sides - 1; i++) I.push(base + 6 * sides, base + 6 * sides + i + 1, base + 6 * sides + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  const far = new THREE.Mesh(g, new THREE.ShaderMaterial({
    toneMapped: false, side: THREE.DoubleSide, uniforms: { uSun: { value: SUN }, uNoise: { value: getNoiseTex() } },
    vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vW; uniform vec3 uSun; uniform sampler2D uNoise; ${SKY_GLSL}
      void main() {
        vec3 n = normalize( cross( dFdx( vW ), dFdy( vW ) ) ), V = normalize( cameraPosition - vW ); if ( dot( n, V ) < 0.0 ) n = -n;
        float w = texture2D( uNoise, vW.xz * 0.002 ).r;
        float b = 0.5 + 0.5 * sin( vW.y * 0.17 + w * 5.0 );
        vec3 c = mix( vec3( 0.62, 0.30, 0.24 ), vec3( 0.88, 0.52, 0.36 ), smoothstep( 0.3, 0.8, b ) );
        c = mix( vec3( 0.42, 0.30, 0.42 ), c * 1.12, smoothstep( -0.15, 0.7, dot( n, uSun ) ) );
        vec3 hz = skyColor( normalize( vec3( -V.x, 0.03, -V.z ) ), uSun );
        float d = distance( cameraPosition, vW );
        gl_FragColor = vec4( mix( c, hz, clamp( 0.30 + d / 2600.0 + 0.35 * smoothstep( 60.0, 0.0, vW.y ), 0.0, 0.93 ) ), 1.0 );
      }`,
  }));
  far.frustumCulled = false;
  scene.add(far);
  return { dome, far };
}

export function buildWater(scene) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, toneMapped: false, depthWrite: false,
    uniforms: { uSun: { value: SUN }, uNoise: { value: getNoiseTex() }, uH: { value: heightTex || getHeightTex() }, uTime },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uSun; uniform sampler2D uNoise, uH; uniform float uTime; ${SKY_GLSL}
      void main() {
        vec2 uv = ( vW.xz + ${HALF.toFixed(1)} ) / ${SIZE.toFixed(1)};
        float inside = step( 0.0, uv.x ) * step( uv.x, 1.0 ) * step( 0.0, uv.y ) * step( uv.y, 1.0 );
        vec4 tx = texture2D( uH, uv );
        float depth = mix( 10.0, max( 0.0, -tx.r ), inside );
        float lit = mix( 1.0, tx.b, inside );
        vec2 p = vW.xz;
        vec3 n1 = texture2D( uNoise, p * 0.035 + vec2( uTime * 0.010, uTime * 0.016 ) ).rgb;
        vec3 n2 = texture2D( uNoise, p * 0.090 - vec2( uTime * 0.021, uTime * 0.008 ) ).rgb;
        vec3 V0 = cameraPosition - vW; float dist = length( V0 ); vec3 V = V0 / dist;
        float calm = 1.0 / ( 1.0 + dist * 0.008 );
        vec3 n = normalize( vec3( ( n1.r + n2.g - 1.0 ) * 0.55 * calm, 1.0, ( n1.g + n2.b - 1.0 ) * 0.55 * calm ) );
        float fres = 0.04 + 0.96 * pow( 1.0 - max( dot( n, V ), 0.0 ), 5.0 );
        vec3 R = reflect( -V, n ); R.y = abs( R.y );
        vec3 body = mix( vec3( 0.30, 0.74, 0.68 ), vec3( 0.04, 0.33, 0.45 ), smoothstep( 0.2, 3.6, depth ) );
        body *= 0.62 + 0.38 * lit;
        vec3 c = mix( body, skyColor( R, uSun ), fres * 0.85 );
        c += vec3( 1.0, 0.85, 0.6 ) * pow( max( dot( R, uSun ), 0.0 ), 260.0 ) * 1.4 * lit;
        c += vec3( 0.10, 0.14, 0.12 ) * smoothstep( 0.62, 0.8, n1.b * n2.r * 2.0 ) * lit;
        float foam = smoothstep( 0.55, 0.0, depth + ( n1.r - 0.5 ) * 0.7 + sin( uTime * 1.1 + n2.r * 5.0 ) * 0.08 ) * smoothstep( 0.35, 0.6, n2.g );
        foam = max( foam, smoothstep( 0.16, 0.02, depth ) );
        c = mix( c, vec3( 1.0, 0.98, 0.94 ) * ( 0.7 + 0.3 * lit ), foam * 0.8 * inside );
        float a = mix( smoothstep( 0.0, 0.9, depth ) * 0.4 + 0.52, 1.0, smoothstep( 1.0, 3.6, depth ) );
        a = max( a, fres );
        float hz = smoothstep( 280.0, 900.0, dist );
        c = mix( c, skyColor( normalize( vec3( -V.x, 0.0, -V.z ) ), uSun ), hz );
        gl_FragColor = vec4( c, a );
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600, 1, 1).rotateX(-Math.PI / 2), mat);
  m.renderOrder = 1;
  scene.add(m);
  return m;
}

// Grass tufts live in a patch that wraps around the camera; the shader finds the ground.
export function buildGrass(scene, count) {
  const patch = 64, blades = 5, P = [], I = [], T = [];
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI + 0.3, lean = 0.12 + 0.1 * (b % 3), h = 0.26 + 0.09 * ((b * 7) % 4), w = 0.032;
    const ox = Math.cos(a * 2.7) * 0.13, oz = Math.sin(a * 3.1) * 0.13, base = P.length / 3;
    const cx = Math.cos(a) * w, cz = Math.sin(a) * w, lx = Math.cos(a * 2.7) * lean, lz = Math.sin(a * 3.1) * lean;
    P.push(ox - cx, 0, oz - cz, ox + cx, 0, oz + cz, ox - cx * 0.7 + lx * 0.4, h * 0.55, oz - cz * 0.7 + lz * 0.4,
      ox + cx * 0.7 + lx * 0.4, h * 0.55, oz + cz * 0.7 + lz * 0.4, ox + lx, h, oz + lz);
    T.push(0, 0, 0.55, 0.55, 1);
    I.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('t', new THREE.Float32BufferAttribute(T, 1));
  g.setIndex(I);
  const off = new Float32Array(count * 4), r = makeRng(31);
  for (let i = 0; i < count; i++) { off[i * 4] = r() * patch; off[i * 4 + 1] = r() * patch; off[i * 4 + 2] = r() * TAU; off[i * 4 + 3] = 0.65 + r() * 0.9; }
  g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4));
  g.instanceCount = count;
  const uCam = { value: new THREE.Vector3() }, uPush = { value: new THREE.Vector3() };
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: true, toneMapped: false,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `
      attribute float t; attribute vec4 off; uniform sampler2D uH, uNoise; uniform vec3 uCam, uPush; uniform float uTime;
      varying vec3 vC; varying float vFogDepth;
      void main() {
        vec2 w = off.xy + floor( ( uCam.xz - off.xy ) / ${patch.toFixed(1)} + 0.5 ) * ${patch.toFixed(1)};
        vec2 uv = ( ( w + ${HALF.toFixed(1)} ) / ${CELL} + 0.5 ) / ${V.toFixed(1)};
        vec4 h = texture2D( uH, uv );
        float d = distance( w, uCam.xz );
        float n = texture2D( uNoise, w * 0.021 ).g;
        float s = smoothstep( 0.35, 0.75, h.g + ( off.w - 1.0 ) * 0.3 ) * ( 1.0 - smoothstep( ${(patch * 0.34).toFixed(1)}, ${(patch * 0.49).toFixed(1)}, d ) ) * off.w;
        float c = cos( off.z ), sn = sin( off.z );
        vec3 p = vec3( position.x * c - position.z * sn, position.y, position.x * sn + position.z * c ) * s;
        float gust = texture2D( uNoise, w * 0.012 + uTime * vec2( 0.035, 0.02 ) ).r;
        p.xz += t * t * s * ( vec2( 0.34, 0.2 ) * ( gust - 0.3 ) + 0.03 * sin( uTime * 5.0 + off.z * 9.0 ) );
        vec2 away = w - uPush.xz; float pd = length( away );
        float push = ( 1.0 - smoothstep( 0.2, 1.1, pd ) ) * step( abs( uPush.y - h.r ), 1.2 );
        p.xz += normalize( away + 0.001 ) * push * t * 0.45; p.y *= 1.0 - push * 0.6;
        vec4 mv = viewMatrix * vec4( w.x + p.x, h.r + p.y - 0.03, w.y + p.z, 1.0 );
        gl_Position = projectionMatrix * mv;
        vFogDepth = -mv.z;
        vec3 lo = mix( vec3( 0.24, 0.36, 0.13 ), vec3( 0.52, 0.52, 0.22 ), smoothstep( 0.3, 0.7, n ) );
        vec3 hi = mix( vec3( 0.55, 0.70, 0.26 ), vec3( 0.90, 0.80, 0.40 ), smoothstep( 0.25, 0.75, n + ( off.w - 1.1 ) * 0.3 ) );
        vC = mix( lo, hi, t * 0.9 + 0.1 ) * ( 0.52 + 0.48 * h.b ) * ( 0.95 + 0.18 * gust );
      }`,
    fragmentShader: `uniform vec3 fogColor; uniform float fogNear, fogFar; varying vec3 vC; varying float vFogDepth;
      void main() { gl_FragColor = vec4( mix( vC, fogColor, smoothstep( fogNear, fogFar, vFogDepth ) ), 1.0 ); }`,
  });
  Object.assign(mat.uniforms, { uH: { value: heightTex }, uNoise: { value: getNoiseTex() }, uCam, uPush, uTime });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  scene.add(m);
  return { mesh: m, uCam, uPush };
}

// Painted map image shared by the minimap and the full map.
export function paintMap(px = 512) {
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const c = cv.getContext('2d'), im = c.createImageData(px, px), d = im.data;
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    const wx = (x / px) * SIZE - HALF, wz = (y / px) * SIZE - HALF, h = heightAt(wx, wz), n = normalAt(wx, wz);
    const g = grassAt(wx, wz), r = roadAt(wx, wz), rock = smooth(0.86, 0.72, n[1]);
    let R, Gc, B;
    if (h < 0) { const t = smooth(0, -4, h); R = lerp(96, 38, t); Gc = lerp(196, 118, t); B = lerp(186, 142, t); }
    else {
      R = 206; Gc = 122; B = 74;
      const mix = (a, b, e, t) => { R = lerp(R, a, t); Gc = lerp(Gc, b, t); B = lerp(B, e, t); };
      mix(238, 208, 156, 1 - smooth(1, 2.6, h));
      mix(134, 152, 66, g * 0.92); mix(236, 196, 146, r * 0.9); mix(140, 56, 36, rock);
      const s = clamp(0.62 + 0.55 * (n[0] * SUN.x + n[2] * SUN.z) + h * 0.009, 0.45, 1.3);
      R *= s; Gc *= s; B *= s;
    }
    const k = (y * px + x) * 4; d[k] = R; d[k + 1] = Gc; d[k + 2] = B; d[k + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  return cv;
}
