// The bee: a plump striped abdomen, a thick coat of golden locks over the shoulders, a ruff round a brown smiling face, pearly veined wings and chunky jointed legs.
// Bee units with +z forward (about 25 long). Every part must stay under 5000 triangles (critters.js crushes anything bigger, which tears the eye rims).
// uv.x marks the finish for the shader: 3 = eye, 0.5 = brown skin, 0 to 0.25 = a tuft of fur (0 is the wool below it; the shader cuts the rest into strands, uv.y is the tuft's number plus the way from root to tip), -1 = the striped plush of the abdomen (stripes are drawn by the shader).
import { THREE, S, sdfGeo, merge, paint, xf, ball, torus, tube } from './geo.js';
import { smin, lerp, clamp, rng, TAU } from './util.js';
import { LIN } from './materials.js';
import { fxMat, INST } from './fx.js';
import { grad, settle, mark, eyeOn, socket, rod, jointed, hairs } from './ant.js';

const SKIN = LIN('#432b22'), GOLD = [0.7, 0.29, 0.007], ROOT = [0.4, 0.11, 0.003], TIPS = [0.8, 0.43, 0.035], sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const geo = (P, N, K, T, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); if (T) g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); if (!N) g.computeVertexNormals(); return g; };

// --- shapes. The head is measured from the neck, the abdomen from the waist ---------------------
export const NECK = [0, 0.35, 6.1], WAIST = [0, 0.1, -0.6];
const chest = (x, y, z) => S.ell(x, y, z, 0, 0.3, 2.5, 4.75, 4.7, 4);
const gas = (x, y, z) => smin(S.ell(x, y, z, 0, 0.15, -4, 5.35, 5.25, 5.7), S.ell(x, y, z, 0, -0.45, -7, 4.55, 4.45, 4.9), 1.4);
const face = (x, y, z) => smin(S.ell(x, y, z, 0, 0.1, 2, 3.95, 3.7, 3.15), S.ell(x, y, z, 0, -1.3, 3.45, 2.55, 1.75, 2.05), 1);
const ruff = (x, y, z) => S.ell(x, y, z, 0, 0.1, 0.3, 4.75, 4.65, 1.9);

// --- fur: overlapping tufts. Each is one bent card that follows the shape below it and lifts at the tip; the shader combs it into five strands ------
function fur(f, c, n, { len, w, lift, flow, keep = () => true, from = 9, tone = () => 1 }, seed) {
  const r = rng(seed), P = [], N = [], K = [], T = [], I = [], nor = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k) => a.map((v, i) => v + b[i] * k);
  for (let i = 0; i < n; i++) {
    const h = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + (r() - 0.5) * 0.5, s = Math.sqrt(1 - h * h), d = [Math.cos(a) * s, Math.sin(a) * s, h]; let k = from; for (let j = 0; j < 40; j++) { const e = f(c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k); if (e < 0.01) break; k -= e * 0.8; }
    const p = add(c, d, k); if (!keep(...p)) continue; const g = grad(f, ...p, 0.05), fl = flow(...p), fd = fl[0] * g[0] + fl[1] * g[1] + fl[2] * g[2]; let t = nor(add(fl, g, -fd)), b = cross(t, g); t = nor(add(t, b, (r() - 0.5) * 0.8)); b = cross(t, g);
    const L = len * (0.75 + r() * 0.5), W = w * (0.8 + r() * 0.4), H = lift * (0.45 + r() * 1.1), sh = (0.86 + r() * 0.26) * tone(...p), ng = nor(add(g, t, 0.12)), o = P.length / 3, id = (i * 7) % 61;
    [[add(p, g, -0.1), 0.85, mix(ROOT, GOLD, 0.3), 0], [add(settle(f, add(p, t, L * 0.5), H * 0.6), b, L * 0.05 * (r() - 0.5)), 1, mix(GOLD, TIPS, r() * 0.25), 0.5], [add(settle(f, add(p, t, L), H), b, L * 0.2 * (r() - 0.5)), 0.9, TIPS, 0.995]].forEach(([q, ww, col, v]) => { for (const e of [-1, 1]) { P.push(...add(q, b, e * ww * W / 2)); N.push(...nor(add(ng, b, e * 0.3))); K.push(...mul(col, sh)); T.push(e < 0 ? 0.03 : 0.23, id + v); } });
    for (const m of [0, 2]) I.push(o + m, o + m + 1, o + m + 2, o + m + 1, o + m + 3, o + m + 2);
  }
  return geo(P, N, K, T, I);
}
const under = (f, a, b, cell, k = 0.8) => mark(sdfGeo(f, a, b, cell, { col: (x, y) => mul(mix(ROOT, GOLD, 0.45), k * lerp(0.75, 1.1, sm(-4, 2, y))) }), 0);
const COAT = [[110, 3.2, 3, 0.5], [330, 2.5, 1.9, 0.5], [1250, 2.05, 1.15, 0.5]], RUFF = [[80, 2.5, 2.6, 0.6], [250, 2.1, 1.6, 0.6], [900, 1.8, 0.95, 0.62]];
const coat = (q) => { const [n, len, w, lift] = COAT[q]; return fur(chest, [0, 0.3, 2.5], n, { len, w, lift, flow: (x, y, z) => [x * 0.05, -0.6 + (y > 3.4 ? 0.5 : 0), -1], keep: (x, y, z) => z < 5.4 && (z > -0.9 || Math.hypot(x, y) > 1.4), tone: (x, y, z) => lerp(0.68, 1, sm(-4.5, -1, y)) * lerp(1, 0.72, sm(3.4, 5, z)) }, 31 + q); };
const mane = (q) => { const [n, len, w, lift] = RUFF[q]; return fur(ruff, [0, 0.1, 0.25], n, { len, w, lift, flow: (x, y, z) => [x * 0.5, y * 0.5 - 0.5, -0.9 - Math.max(0, z)], keep: (x, y, z) => z > -1.5 && Math.hypot(x, y) > 2.7, tone: (x, y) => lerp(0.75, 1, sm(-4, -1, y)) }, 41 + q); };

// --- head --------------------------------------------------------------------------------
const EW = 1.55, EH = 1.88, tone = (x, y, z) => mul(SKIN, lerp(0.42, 1, sm(0.6, 2.1, z)) * lerp(0.74, 1.04, sm(-2.7, 0.6, y)));
const LW = 1.56, lip = (u) => -1.26 + 0.56 * u * u; // height of the lip line, corner to corner
function mouth(nu, nv, w, top, c, off) { const P = [], N = [], K = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = lerp(-1, 1, i / nu) * w, d = 1.38 * Math.pow(Math.max(0, 1 - u * u / (0.93 * 0.93)), 0.55), v = lerp(top(u), 1, j / nv), q = settle(face, [u * LW, lip(u) - d * v, 5.5], off); P.push(...q); N.push(...grad(face, ...q, 0.1)); K.push(...c(u, v)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } return mark(geo(P, N, K, null, I), 0.5); }
export const beeHead = (q) => {
  const E = [-1, 1].map((s) => eyeOn(face, [s * 2.55, 0.42, 4.2])), L = [mark(sdfGeo(face, [-4.3, -4, -0.6], [4.3, 4.2, 6.1], [1.1, 0.72, 0.56][q], { col: tone }), 0.5)];
  for (const m of E) { L.push(mark(paint(ball(1, [9, 16, 24][q], [6, 10, 14][q]), '#050506').scale(EW, EH, 0.82).applyMatrix4(m), 3)); if (q === 2) L.push(mark(socket(m, face, EW, EH, tone), 0.5)); }
  if (q) { const f = q > 1; L.push(mouth(f ? 26 : 10, f ? 4 : 2, 0.93, () => 0, (u, v) => [0.07 - 0.035 * v, 0.012, 0.01], f ? 0.02 : 0.06)); L.push(mouth(f ? 18 : 8, f ? 4 : 2, 0.7, (u) => 0.46 + 0.54 * Math.pow(Math.abs(u) / 0.7, 2.6), (u, v) => mul([0.8, 0.1, 0.055], 0.75 + 0.4 * v - 0.2 * Math.exp(-u * u * 80)), f ? 0.036 : 0.085));
    L.push(mark(paint(tube([-1.13, -1, -0.8, -0.5, 0, 0.5, 0.8, 1, 1.13].map((u, i) => settle(face, [u * LW, lip(u) + (i % 8 ? 0 : 0.1), 5.4], 0.01)), 0.08, f ? 28 : 12, f ? 5 : 3, (t) => 0.4 + 0.6 * Math.min(1, Math.sin(Math.PI * t) * 5)), '#ffffff', () => mul(SKIN, 0.4)), 0.5)); }
  return merge(L);
};

// --- feelers and legs ----------------------------------------------------------------------
const brown = (g, k = 0.86) => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * SKIN[0] * k, c.getY(i) * SKIN[1] * k, c.getZ(i) * SKIN[2] * k); return mark(g, 0.5); }, TIP = [0, 3.95, 1.75];
export const BEEFEEL = { at: [1, 3.25, 2.85], tilt: 0.16, splay: 0.3, end: TIP };
export const beeFeelers = () => {
  const s = [[0, -0.2, 0], [0, 1.4, 0.02], [0, 2.8, 0.58], TIP], f = [[0, 0, 0], [0, 0.55, 0.62], [0, 0.95, 1.35], [0, 1.12, 2.1]], club = (a, b) => brown(paint(xf(ball(1, a, b), [0, 1.12, 2.85], [0.1, 0, 0], [0.78, 0.76, 1.14]), '#ffffff', (x, y, z) => lerp(0.72, 1.06, sm(1.9, 2.5, z))));
  const n1 = merge([brown(jointed(s, [0, 0.74, 1], (t) => 0.36 + 0.02 * t, 10, [[0, 0.86], [0.06, 1], [0.35, 0.96], [0.7, 0.98], [0.94, 1.08], [1, 0.84]])), brown(paint(xf(torus(0.39, 0.14, 6, 14), [0, 0.02, 0], [Math.PI / 2, 0, 0]), '#ffffff', () => 0.8))]), n2 = merge([brown(jointed(f, [0, 0.5, 0.97], (t) => 0.4 + 0.05 * t, 10, [[0, 0.82], [0.1, 1], [0.5, 0.99], [0.9, 1.05], [1, 0.84]])), club(18, 12)]);
  n1.userData.lo = brown(paint(tube(s, 0.37, 4, 5), '#ffffff')); n2.userData.lo = merge([brown(paint(tube(f, 0.42, 3, 5), '#ffffff')), club(7, 5)]); return { n1, n2 };
};
export const beeLegs = () => {
  const b = (g) => { brown(g); brown(g.userData.lo); return g; }, foot = (n, m) => brown(merge([paint(xf(ball(1, n, m), [0, 0.5, 0.1], [0.1, 0, 0], [0.72, 0.56, 0.74]), '#ffffff'), ...[-1, 0, 1].map((s) => paint(xf(ball(1, n, m), [s * 0.58, 0.4, s ? 0.98 : 1.2], [0.14, s * 0.32, 0], [0.42, 0.42, 0.76]), '#ffffff'))])), ft = foot(14, 9); ft.userData.lo = foot(6, 4);
  return {
    l1: b(rod([[0.001, -0.16], [0.14, -0.13], [0.22, -0.02], [0.24, 0.16], [0.245, 0.45], [0.275, 0.72], [0.29, 0.9], [0.275, 1.04], [0.21, 1.15], [0.1, 1.21], [0.001, 1.22]], [[0.001, -0.14], [0.23, 0.05], [0.285, 0.85], [0.2, 1.14], [0.001, 1.2]])),
    l2: b(rod([[0.001, -0.14], [0.11, -0.12], [0.19, -0.04], [0.205, 0.04], [0.19, 0.1], [0.162, 0.125], [0.164, 0.15], [0.182, 0.2], [0.19, 0.42], [0.212, 0.7], [0.232, 0.86], [0.232, 0.93], [0.205, 0.98], [0.14, 0.995], [0.001, 1]], [[0.001, -0.12], [0.2, 0], [0.165, 0.14], [0.2, 0.55], [0.232, 0.9], [0.001, 1]])),
    l3: b(rod([[0.001, -0.06], [0.17, -0.05], [0.2, 0.02], [0.205, 0.4], [0.22, 0.75], [0.232, 0.9], [0.2, 0.99], [0.001, 1.02]], [[0.001, 0], [0.2, 0.03], [0.225, 0.88], [0.001, 1]])), foot: ft };
};

// --- wings: one glassy sheet whose veins and gold rim are read from a small map of distances --------------------------------
const WL = 13.6, WW = 3.05, MX = 1.05, MZ = 1.12;
const chord = (t) => (t > 0.64 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.64) / 0.36, 2))) : lerp(0.1, 1, Math.pow(Math.sin(Math.PI / 2 * t / 0.64), 1.25)));
const VEINS = [[[0, 0], [0.18, 0.34], [0.42, 0.58], [0.62, 0.62], [0.8, 0.6], [0.94, 0.56]], [[0, 0], [0.2, 0.1], [0.44, 0.2], [0.62, 0.2], [0.78, 0.26], [0.99, 0.1]], [[0.4, 0.57], [0.49, 0.4], [0.45, 0.2]], [[0.62, 0.62], [0.66, 0.4], [0.61, 0.2]], [[0.62, 0.2], [0.69, -0.12], [0.81, -0.45], [0.88, -0.96]], [[0, 0], [0.2, -0.22], [0.42, -0.32], [0.6, -0.36], [0.69, -0.12]], [[0.45, 0.2], [0.47, -0.06], [0.42, -0.32]], [[0.6, -0.36], [0.67, -0.66], [0.69, -1]], [[0.42, -0.32], [0.46, -0.62], [0.44, -1]], [[0.04, -0.1], [0.18, -0.5], [0.25, -1]], [[0.78, 0.26], [0.81, 0.5], [0.85, 1]]];
const onWing = ([t, c]) => [t * WL, c * chord(Math.min(t, 0.999)) * WW];
const edge = () => { const P = []; for (let i = 0; i <= 44; i++) P.push(onWing([1 - Math.pow(1 - i / 44, 1.7), 1])); for (let i = 43; i >= 0; i--) P.push(onWing([1 - Math.pow(1 - i / 44, 1.7), -1])); return P; };
const vein = (v) => { const c = new THREE.CatmullRomCurve3(v.map((p) => { const [x, z] = onWing(p); return new THREE.Vector3(x, 0, z); })); return c.getPoints(v.length * 4).map((p) => [p.x, p.z]); };
function wingMap() {
  const W = 256, H = 112, D = new Uint8Array(W * H * 4), seg = (P, r0, r1, L) => { for (let i = 0; i < P.length - 1; i++) L.push([...P[i], P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], lerp(r0, r1, i / P.length)]); return L; }, V = []; for (const v of VEINS) seg(vein(v), v[0][0] < 0.1 ? 0.1 : 0.07, 0.05, V); const R = seg([...edge(), onWing([0, 1])], 0, 0, []);
  const near = (L, x, z) => { let b = 1e9; for (const [ax, az, dx, dz, r] of L) { const l = dx * dx + dz * dz || 1e-9, k = clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1), e = Math.hypot(x - ax - dx * k, z - az - dz * k) - r; if (e < b) b = e; } return b; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / W * WL * MX, z = ((j + 0.5) / H * 2 - 1) * WW * MZ, t = x / WL, ins = t < 1 && Math.abs(z) < chord(t) * WW, o = (j * W + i) * 4; D[o] = clamp(0.5 - near(V, x, z) / 0.8, 0, 1) * 255; D[o + 1] = clamp(0.5 + near(R, x, z) * (ins ? 1 : -1) / 1.6, 0, 1) * 255; D[o + 3] = 255; }
  const t = new THREE.DataTexture(D, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const rise = (t, c) => 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1 - 0.35 * c * c) + 0.12 * Math.cos(c * 9) * sm(0.1, 0.4, t) * (1 - sm(0.8, 1, t)); // a gentle belly with soft pleats
export function beeWing() {
  const nx = 13, nz = 8, P = [], K = [], T = [], I = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const t = 1 - Math.pow(1 - i / nx, 1.35), c = j / nz * 2 - 1, x = Math.min(t * WL * 1.02, WL * 1.02), z = c * Math.max(chord(Math.min(t, 1)), t > 0.9 ? 0.55 * (1 - t) / 0.1 + 0.18 : 0) * WW * 1.05; P.push(x, rise(t, c), z); T.push(x / (WL * MX), z / (WW * MZ) * 0.5 + 0.5); K.push(...mix(LIN('#fff0cf'), mix(LIN('#c9dcff'), LIN('#ecc9f2'), 0.5 + 0.5 * Math.sin(t * 9 + c * 2)), sm(0, 0.35, t))); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = geo(P, null, K, T, I), tubes = [...VEINS.map((v) => vein(v)), edge()].map((l, i) => paint(tube(l.map(([x, z]) => { const t = x / WL, w = chord(Math.min(t, 0.999)) * WW; return [x, rise(t, clamp(z / (w || 1), -1, 1)) + 0.03, z]; }), i < VEINS.length ? 0.09 : 0.13, l.length, 4), i < VEINS.length ? '#fff1d6' : '#d8a565'));
  g.userData.pic = merge([g.clone(), ...tubes]); return g; // the creature page has no glass, so it gets drawn veins
}
export const beeWingMat = () => fxMat({ u: { uMap: { value: wingMap() } },
  vs: `varying vec3 vN,vW; varying vec2 vU; void main(){ ${INST} mat4 mm=modelMatrix*im; vec4 w=mm*vec4(position,1.); vW=w.xyz; vU=uv; vN=normalize(mat3(mm)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fs: `uniform sampler2D uMap; varying vec3 vN,vW; varying vec2 vU; void main(){ FX_DEPTH vec4 m=texture2D(uMap,vU); float v=(m.r-.5)*.8, e=(m.g-.5)*1.6, a=max(length(fwidth(vU)*vec2(14.3,6.8))*.6,.012), in0=smoothstep(-a,a,e); if(in0<.02) discard;
    float ve=smoothstep(-a,a,v)*min(1.,.11/a), ri=(1.-smoothstep(.13-a,.13+a,e))*min(1.,.2/a); vec3 V=normalize(cameraPosition-vW),N=normalize(vN); float nv=abs(dot(N,V)), n=texture2D(uNoise,vU*vec2(.9,.45)+.2).r, g=texture2D(uNoise,vU*vec2(9.,4.)).b;
    vec3 L=uSunCol*(.10+.12*abs(dot(N,uSunDir)))*(1.-uUnder)+uAmbSky*.5; vec3 ir=.5+.5*cos(6.2832*(nv*.7+vU.x*1.1-vU.y*.4+n*1.1+vec3(0.,.36,.68))); vec3 c=mix(vec3(.58,.68,.98),ir*vec3(.95,.72,1.15)+.12,.34); c=mix(c,vec3(1.,.86,.58),(1.-smoothstep(.02,.34,vU.x))*.85+.35*(1.-smoothstep(0.,.75,e))); c*=.86+.32*g; float al=mix(.46,.72,pow(1.-nv,2.))+.1*g;
    c=mix(c,vec3(1.,.87,.66),ve*.9); al=mix(al,.94,ve); c=mix(c,vec3(.78,.47,.17),ri*.85); al=mix(al,.96,ri); c*=L; vec3 H=normalize(V+uSunDir); c+=uSunCol*pow(abs(dot(N,H)),60.)*.12*(1.-uUnder); gl_FragColor=vec4(applyHaze(c,vW),al*in0); }` });

// --- the finished parts, near / middle / far ---------------------------------------------------------------------------
// the creature page draws plain painted shapes, so it gets stripes and pointed tufts of its own
const painted = (g) => { const p = g.clone(), P = p.attributes.position, c = p.attributes.color; for (let i = 0; i < P.count; i++) { const z = P.getZ(i) + P.getY(i) * 0.06, d = (z < 3 && z > -1.9) || (z < -4.3 && z > -6.9) || (z < -8.8 && z > -10.6), k = c.getX(i); c.setXYZ(i, k * (d ? 0.045 : 0.95), k * (d ? 0.018 : 0.42), k * (d ? 0.01 : 0.01)); } return p; };
const tufts = (g) => { const p = g.clone(), P = p.attributes.position; for (let i = 4; i < P.count; i += 6) for (const a of [i, i + 1]) P.setXYZ(a, ...[0, 1, 2].map((k) => (g.attributes.position.getComponent(i, k) + g.attributes.position.getComponent(i + 1, k)) / 2)); return p; };
const pair = (f, pic) => { const q = { hi: f(2), lo: f(1), far: f(0) }; q.lo.userData.lo = q.far; q.hi.userData.lo = q.far; if (pic) q.hi.userData.pic = pic(q.hi); return q; };
export const beeParts = () => ({
  body: pair((q) => under(chest, [-5.2, -4.9, -2], [5.2, 5.5, 7], [1.5, 1.05, 0.8][q])), furB: pair(coat, tufts),
  gas: pair((q) => mark(sdfGeo(gas, [-5.9, -5.7, -12.6], [5.9, 5.9, 2.3], [1.5, 0.94, 0.62][q], { col: (x, y) => { const k = lerp(0.7, 1, sm(-4.6, 0, y)); return [k, k, k]; } }), -1), painted),
  head: pair((q) => merge([beeHead(q), under(ruff, [-5.1, -5, -2.1], [5.1, 5.1, 2.7], [1.4, 1.1, 1][q])])), furH: pair(mane, tufts) });
const golden = (g) => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, 1, i % 3 === 2 ? 0.66 : 0.4, i % 3 === 2 ? 0.16 : 0.02); return g; };
export const beeHair = () => ({ hairG: golden(hairs(gas, [0, 0, -5], 900, 0.62, 51, (x, y, z) => z < -1, 12)), hairH: golden(hairs(face, [0, 0, 1.9], 160, 0.2, 52, (x, y, z) => z > 1.2 && y > 0.4 && Math.hypot(Math.abs(x) - 2.2, y - 0.4) > 2, 7)) });
export const beePollen = () => { const c = LIN('#ffb52a'), g = fur((x, y, z) => Math.hypot(x, y, z) - 0.95, [0, 0, 0], 70, { len: 0.8, w: 0.8, lift: 0.3, flow: () => [0.1, -1, 0.1], from: 3 }, 61); return merge([mark(paint(ball(1, 12, 9), '#ffffff', () => mul(c, 0.8)), 0), g]); };
