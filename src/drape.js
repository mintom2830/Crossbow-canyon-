// Real cloth, worked out on the graphics chip. Every garment is covered with points about two centimetres apart that
// know how far they may be from their neighbours. Several times a frame they fall, get pulled back into shape, and are
// kept outside the body and every layer worn below. Folds are not drawn: they appear where there is more cloth than room.
//
// mesh(geo, s)   the points of a cut garment and who their neighbours are (kept with the cut)
// Drape          everything one person wears, moved together
import * as THREE from 'three';
import { clamp, lerp, smooth } from './form.js';
import { BI } from './human.js';

const W = 128, TH = 72, YN = 168, CM = 0.01, NB = 8;
export const FIXED = [BI.hips, BI.spine, BI.chest, BI.thighL, BI.thighR, BI.shinL, BI.shinR, BI.uarmL, BI.uarmR];

// ------------------------------------------------------------------ how far cloth is from what it lies on
/** a surface as loose points: asks how far another point is above it */
export class Skinny {
  constructor(P, N, keep) { this.P = P; this.N = N; this.G = 0.025; this.m = new Map(); const n = P.length / 3; for (let i = 0; i < n; i++) if (!keep || keep(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], i)) { const k = this.k(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); (this.m.get(k) || this.m.set(k, []).get(k)).push(i); } }
  k(x, y, z) { const G = this.G; return ((Math.floor(x / G) + 512) * 1024 + Math.floor(y / G) + 64) * 1024 + Math.floor(z / G) + 512; }
  above(x, y, z) { const { P, N, G } = this; let b = -1, bd = 0.0036; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let e = -1; e <= 1; e++) for (const i of this.m.get(this.k(x + a * G, y + c * G, z + e * G)) || []) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b < 0 ? null : (x - P[b * 3]) * N[b * 3] + (y - P[b * 3 + 1]) * N[b * 3 + 1] + (z - P[b * 3 + 2]) * N[b * 3 + 2]; }
}

// ------------------------------------------------------------------ cloth points
export function mesh(geo, s) {
  const key = 'm' + s; if (geo.userData[key]) return geo.userData[key];
  const P = geo.attributes.position.array, NR = geo.attributes.normal.array, I = geo.index.array, n = P.length / 3, id = new Int32Array(n), first = [], M = new Map();
  for (let i = 0; i < n; i++) { const k = ((Math.round(P[i * 3] * 1e4) + 32768) * 65536 + Math.round(P[i * 3 + 1] * 1e4) + 4096) * 65536 + Math.round(P[i * 3 + 2] * 1e4) + 32768; let q = M.get(k); if (q === undefined) { M.set(k, (q = first.length)); first.push(i); } id[i] = q; }
  const m = first.length, X = (i) => first[i] * 3, dist = (a, b) => { const p = first[a] * 3, q = first[b] * 3, x = P[p] - P[q], y = P[p + 1] - P[q + 1], z = P[p + 2] - P[q + 2]; return Math.sqrt(x * x + y * y + z * z); }, adj = Array.from({ length: m }, () => []);
  const link = (a, b) => { if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } };
  for (let t = 0; t < I.length; t += 3) { const a = id[I[t]], b = id[I[t + 1]], c = id[I[t + 2]]; link(a, b); link(b, c); link(c, a); }
  // loose parts: big ones are joined up where they touch, buttons and pockets ride on the cloth below them
  const comp = new Int32Array(m).fill(-1), size = []; for (let i = 0; i < m; i++) { if (comp[i] >= 0) continue; const c = size.length, st = [i]; comp[i] = c; let k = 0; while (st.length) { const a = st.pop(); k++; for (const b of adj[a]) if (comp[b] < 0) { comp[b] = c; st.push(b); } } size.push(k); }
  const big = size.map((k) => k > Math.max(60, m * 0.06)), G = 0.03, cell = new Map(), ck = (x, y, z) => ((Math.floor(x / G) + 512) * 1024 + Math.floor(y / G) + 64) * 1024 + Math.floor(z / G) + 512;
  for (let i = 0; i < m; i++) if (big[comp[i]]) { const k = ck(P[X(i)], P[X(i) + 1], P[X(i) + 2]); (cell.get(k) || cell.set(k, []).get(k)).push(i); }
  const around = (i, f) => { const x = P[X(i)], y = P[X(i) + 1], z = P[X(i) + 2]; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let e = -1; e <= 1; e++) for (const j of cell.get(ck(x + a * G, y + c * G, z + e * G)) || []) f(j); };
  const part = geo.attributes.aPart.array, hang = (i) => part[first[i]] < -0.5, edge = new Map(), rim = new Uint8Array(m); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[I[t + e]], b = id[I[t + ((e + 1) % 3)]], k = a < b ? a * m + b : b * m + a; edge.set(k, (edge.get(k) || 0) + 1); } for (const [k, c] of edge) if (c === 1) { rim[(k / m) | 0] = 1; rim[k % m] = 1; }
  { const J = []; for (let i = 0; i < m; i++) if (big[comp[i]]) { let b = -1, bd = 0.013; around(i, (j) => { if (comp[j] !== comp[i] || (rim[i] && rim[j] && hang(i) !== hang(j))) { const d = dist(i, j); if (d < bd) { bd = d; b = j; } } }); if (b >= 0) J.push([i, b]); } for (const [a, b] of J) link(a, b); }
  const ride = new Int32Array(m).fill(-1); for (let i = 0; i < m; i++) if (!big[comp[i]]) { let b = -1, bd = 0.045; around(i, (j) => { const d = dist(i, j); if (d < bd) { bd = d; b = j; } }); ride[i] = b; }
  // spread the points; every corner of the mesh remembers the points it can reach along the cloth
  const R = s * 2.0, best = new Float32Array(m).fill(9), nodes = [], got = Array.from({ length: m }, () => []), mark = new Int32Array(m).fill(-1), order = Array.from({ length: m }, (_, i) => i).filter((i) => big[comp[i]]).sort((a, b) => P[X(b) + 1] - P[X(a) + 1]);
  const at = []; for (const s0 of order) { if (best[s0] < s) continue; const c = nodes.length; nodes.push(first[s0]); at.push(s0); const st = [s0]; mark[s0] = c; while (st.length) { const a = st.pop(), d = dist(s0, a); got[a].push(c, d); if (d < best[a]) best[a] = d; for (const b of adj[a]) if (mark[b] !== c && (a === s0 || dist(s0, b) < R)) { mark[b] = c; st.push(b); } } }
  const N = nodes.length, nd = (a, b) => dist(at[a], at[b]), rows = Array.from({ length: N }, () => new Map());
  // the closest neighbours, spread around the point; pairs are always known to both
  const T1 = new Float32Array(N * 3), T2 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const v = nodes[i] * 3, a = NR[v], b = NR[v + 1], c = NR[v + 2]; let x = Math.abs(b) < 0.9 ? -c : 0, y = Math.abs(b) < 0.9 ? 0 : c, z = Math.abs(b) < 0.9 ? a : -b; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; T1.set([x, y, z], i * 3); T2.set([b * z - c * y, c * x - a * z, a * y - b * x], i * 3); }
  const ang = (i, j) => { const p = nodes[i] * 3, q = nodes[j] * 3, x = P[q] - P[p], y = P[q + 1] - P[p + 1], z = P[q + 2] - P[p + 2]; return Math.atan2(x * T2[i * 3] + y * T2[i * 3 + 1] + z * T2[i * 3 + 2], x * T1[i * 3] + y * T1[i * 3 + 1] + z * T1[i * 3 + 2]); }, off = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  const spread = (i, list, k, gap) => { const out = [], A = []; list.sort((a, b) => a[1] - b[1]); for (const [j, d] of list) { const a = ang(i, j); if (A.some((q) => off(q, a) < gap)) continue; out.push([j, d]); A.push(a); if (out.length >= k) break; } return out; };
  const reach = Array.from({ length: N }, () => []); for (let i = 0; i < N; i++) { const g = got[at[i]]; for (let e = 0; e < g.length; e += 2) if (g[e] !== i) reach[i].push([g[e], g[e + 1]]); } for (let i = 0; i < N; i++) for (const [j, d] of reach[i]) if (!reach[j].some((q) => q[0] === i)) reach[j].push([i, d]);
  for (let i = 0; i < N; i++) for (const [j, d] of spread(i, reach[i].slice(), 7, 0.55)) { rows[i].set(j, d); rows[j].set(i, d); }
  const trim = (rows, k) => { for (let i = 0; i < N; i++) while (rows[i].size > k) { let b = -1, bd = -1; for (const [j, d] of rows[i]) { const e = d - rows[j].size * 1e-4; if (e > bd) { bd = e; b = j; } } rows[i].delete(b); rows[b].delete(i); } }; trim(rows, NB);
  const wide = Array.from({ length: N }, () => new Map()); for (let i = 0; i < N; i++) { const c = new Map(); for (const j of rows[i].keys()) for (const k of rows[j].keys()) if (k !== i && !rows[i].has(k) && !c.has(k)) { const d = nd(i, k); if (d > s * 1.35) c.set(k, d); } for (const [j, d] of spread(i, [...c].map(([j, d]) => [j, Math.abs(d - s * 2.2)]), 6, 0.6)) { void d; const q = nd(i, j); wide[i].set(j, q); wide[j].set(i, q); } } trim(wide, NB);
  // neighbours in order around the point, so that a surface direction can be read from them; -1 marks the open side of an edge
  const nb = new Int32Array(N * NB * 2).fill(-1), gap = new Uint8Array(N * NB); for (let i = 0; i < N; i++) { const L = [...rows[i].keys()].map((j) => [j, ang(i, j)]).sort((a, b) => a[1] - b[1]); L.forEach(([j, a], k) => { nb[i * NB * 2 + k] = j; const nx = L[(k + 1) % L.length][1]; let d = nx - a; if (d <= 0) d += Math.PI * 2; if (d > 2.6) gap[i * NB + k] = 1; }); let k = NB; for (const j of wide[i].keys()) nb[i * NB * 2 + k++] = j; }
  // the garment's own corners follow up to four points
  const bi = new Uint16Array(n * 4), bw = new Uint8Array(n * 4), packs = new Map(), RR = s * 1.75; let lost = 0;
  const pack = (a) => { const g = got[a], L = []; for (let e = 0; e < g.length; e += 2) L.push([g[e], Math.max(1e-4, 1 - g[e + 1] / RR) ** 2]); L.sort((p, q) => q[1] - p[1]); const cut = L[4] ? L[4][1] * 0.98 : 0, Q = L.slice(0, 4).map(([p, w]) => [p, w - cut]), t = Q.reduce((p, q) => p + q[1], 0) || 1; return Q.map(([p, w]) => [p, w / t]); };
  for (let i = 0; i < n; i++) { let a = id[i]; if (!big[comp[a]]) { a = ride[a]; if (a < 0) { lost++; bw[i * 4] = 0; continue; } } let q = packs.get(a); if (!q) packs.set(a, (q = pack(a))); let left = 255; for (let e = Math.min(q.length, 4) - 1; e >= 0; e--) { const w = e ? Math.round(q[e][1] * 255) : left; bi[i * 4 + e] = q[e][0]; bw[i * 4 + e] = w; left -= w; } }
  return (geo.userData[key] = { n: N, s, nodes: Uint32Array.from(nodes), nb, gap, aN: new THREE.BufferAttribute(bi, 4), aNw: new THREE.BufferAttribute(bw, 4, true) });
}

// ------------------------------------------------------------------ programs
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const int W = ${W}; out vec4 o;
uniform sampler2D uP, uQ, sRest, sNor, sBi, sBw, sAux, sMat, sNb, sTie, uPal, tMap, tAx, uT;
ivec2 cell(float i){ int k = int(i + .5); return ivec2(k % W, k / W); }
mat4 bone(float b, int row){ int k = int(b + .5) * 4; return mat4(texelFetch(uPal, ivec2(k,row),0), texelFetch(uPal, ivec2(k+1,row),0), texelFetch(uPal, ivec2(k+2,row),0), texelFetch(uPal, ivec2(k+3,row),0)); }
mat4 blend(ivec2 c, int row){ vec4 b = texelFetch(sBi,c,0), w = texelFetch(sBw,c,0); mat4 m = bone(b.x,row)*w.x; if (w.y > 0.) m += bone(b.y,row)*w.y; if (w.z > 0.) m += bone(b.z,row)*w.z; if (w.w > 0.) m += bone(b.w,row)*w.w; return m; }
`;
const PREDICT = HEAD + `uniform mat4 uMP, uMQ; uniform vec4 uG, uWind; uniform float uH;
void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec4 P = texelFetch(uP,c,0); vec3 p = (uMP*vec4(P.xyz,1.)).xyz, q = (uMQ*vec4(texelFetch(uQ,c,0).xyz,1.)).xyz; if (P.w <= 0.) { o = vec4(p,P.w); return; }
  vec4 mt = texelFetch(sMat,c,0); vec3 v = p-q, va = vec3(0.), nr = vec3(0.), e0, e1; float n = 0.; vec3 ring[${NB}]; bool ok[${NB}]; int cnt = 0;
  for (int k = 0; k < ${NB / 2}; k++) { vec4 b = texelFetch(sNb, ivec2(c.x*${NB}+k, c.y), 0); for (int j = 0; j < 2; j++) { float id = j == 0 ? b.x : b.z, L = j == 0 ? b.y : b.w; if (id < 0.) continue; ivec2 g = cell(id); vec3 a = (uMP*vec4(texelFetch(uP,g,0).xyz,1.)).xyz; va += a - (uMQ*vec4(texelFetch(uQ,g,0).xyz,1.)).xyz; n += 1.; ring[cnt] = a-p; ok[cnt] = L > 0.; cnt++; } }
  for (int k = 0; k < cnt; k++) if (ok[k]) nr += cross(ring[k], ring[k+1 < cnt ? k+1 : 0]);
  float l = length(nr); nr = l > 1e-9 ? nr/l : vec3(0.);
  if (n > 0.) v = mix(v, va/n, .22); v *= exp(-uG.w*uH);
  float gu = .6+.5*sin(uWind.w*2.3+p.y*5.+p.x*3.)+.4*sin(uWind.w*5.1+p.x*9.-p.z*7.); vec3 rel = v - uWind.xyz*uH*gu; float vn = dot(rel,nr); v -= nr*vn*(1.-exp(-mt.z*uH*(1.+min(abs(vn)/uH,3.)*.6))); v -= (rel-nr*vn)*(1.-exp(-mt.z*.12*uH));
  float s = length(v), mx = 7.*uH; if (s > mx) v *= mx/s; o = vec4(p + v + uG.xyz*uH*uH, P.w); }`;
const SOLVE = HEAD + `uniform float uW;
void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec4 P = texelFetch(uP,c,0); if (P.w <= 0.) { o = P; return; } vec3 p = P.xyz, s = vec3(0.), T = texelFetch(uT,c,0).xyz; float n = 0.; vec4 mt = texelFetch(sMat,c,0), t = texelFetch(sTie,c,0);
  for (int k = 0; k < ${NB}; k++) { vec4 b = texelFetch(sNb, ivec2(c.x*${NB}+k, c.y), 0); for (int j = 0; j < 2; j++) { float id = j == 0 ? b.x : b.z, L = abs(j == 0 ? b.y : b.w); if (id < 0.) continue; if (t.w > 0.) L = mix(L, max(length(T-texelFetch(uT, cell(id), 0).xyz), L*.3), t.w); vec4 q = texelFetch(uP, cell(id), 0); vec3 d = p-q.xyz; float l = length(d)+1e-6, C = l-L; bool nr = k < ${NB / 2}; float ks = C > 0. ? (nr ? 1. : .35) : nr ? mt.x : mt.y; if (!nr && C < 0.) C = min(0., l - L*.96); s -= d/l*C*ks*P.w/(P.w+q.w); n += ks; } }
  p += s*uW/max(n, 1.);
  if (t.x >= 0.) { vec3 a = texelFetch(uP, cell(t.x), 0).xyz, d = p-a; float l = length(d), L = t.y; if (t.w > 0.) L = max(L, length(T-texelFetch(uT, cell(t.x), 0).xyz)*1.03); if (l > L) p = a + d*(L/l); }
  o = vec4(p, P.w); }`;
const FIELD = `
uniform float uLay; uniform vec4 uF, uF2; uniform vec3 uAS, uAE, uD1, uD2, uDM; uniform float uL1; // crotch, knee, armpit, bust | waist, hip, gap, final layer
const float TAU = 6.28318530718;
vec4 map(float a, float y, float lay){ float v = clamp(y*100.+.5, .5, ${YN}.-.5); return texture(tMap, vec2(a/TAU + .5/${TH}., (lay*${YN}.+v)/float(textureSize(tMap,0).y))); }
float armR(float a, float v, float sd, float lay){ float x = fract(a/TAU)*32.; float y = clamp(v*100.+.5,.5,69.5); return texture(tMap, vec2((x + (sd > 0. ? 1.5 : 37.5))/${TH}., (lay*${YN}.+y)/float(textureSize(tMap,0).y))).a; }
vec3 axis(float y){ return texture(tAx, vec2(clamp((y*100.+.5)/${YN}.,0.,1.), .5)).xyz; }
/** hanging cloth stays on its own side of a leg: looking from the leg along the way this piece faces */
vec3 pastLeg(vec3 x, vec3 way, float s, float lay, float gap){ vec3 a = axis(x.y); vec2 d = vec2(x.x*s-a.y, x.z-a.z), w = vec2(way.x*s, way.z); float wl = length(w); if (wl < .2) return vec3(0.); w /= wl; vec4 m = map(atan(w.x,w.y), x.y, lay); float R = s > 0. ? m.y : m.z; if (R < .02 || x.y < .13) return vec3(0.); R = min(R,.12)*.9+gap; float al = dot(d,w), la = d.x*w.y-d.y*w.x; if (abs(la) >= R) return vec3(0.); float e = sqrt(R*R-la*la); return al < e ? vec3(w.x*s,0.,w.y)*(e-al) : vec3(0.); }
/** out of the trunk, out of a leg, out of an arm: x is in the pose the body was modelled in; returns how far to move it */
vec3 outTrunk(vec3 x, float lay, float gap){ float zc = axis(x.y).x; vec2 d = vec2(x.x, x.z-zc); float r = length(d)+1e-6, R = map(atan(d.x,d.y), x.y, lay).x; if (R < .02) return vec3(0.); R += gap; return r < R ? vec3(d.x,0.,d.y)/r*(R-r) : vec3(0.); }
vec3 outLeg(vec3 x, float s, float lay, float gap){ vec3 a = axis(x.y); vec2 d = vec2(x.x*s-a.y, x.z-a.z); float r = length(d)+1e-6; vec4 m = map(atan(d.x,d.y), x.y, lay); float R = s > 0. ? m.y : m.z; if (R < .02) return vec3(0.); R += gap; return r < R ? vec3(d.x*s,0.,d.y)/r*(R-r) : vec3(0.); }
vec3 outArm(vec3 x, float s, float lay, float gap){ vec3 q = vec3(x.x*s,x.yz), e = q-uAE; float t = smoothstep(-.07,.07,dot(e,uDM)), a = dot(q-uAS,uD1), b = dot(e,uD2); vec3 p = q - mix(uAS+uD1*a, uAE+uD2*b, t); float r = length(p)+1e-6; vec2 d = mix(uD1.xy,uD2.xy,t); float u = atan(p.z, (p.y*d.x-p.x*d.y)/max(length(d),1e-4)), v = mix(a, uL1+b, t)+.05, R = armR(u,v,s,lay); if (R < .015) return vec3(0.); R += gap; return r < R ? vec3(p.x*s,p.yz)/r*(R-r) : vec3(0.); }
vec3 into(mat4 B, vec3 p){ return transpose(mat3(B))*(p-B[3].xyz); }
`;
const COLLIDE = HEAD + FIELD + `uniform int uS; uniform mat4 uMQ; uniform float uHold;
void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec4 P = texelFetch(uP,c,0), R = texelFetch(sRest,c,0), N = texelFetch(sNor,c,0), A = texelFetch(sAux,c,0), mt = texelFetch(sMat,c,0); mat4 M = blend(c,uS); vec3 T = (M*vec4(R.xyz,1.)).xyz; if (P.w <= 0.) { o = vec4(T,0.); return; }
  mat3 M3 = mat3(M); vec3 p = P.xyz, n = normalize(M3*N.xyz); float hit = 0.; p = mix(p, T, 1.-pow(1.-R.w, uHold));
  vec3 d = p-T; float l = length(d); if (l > N.w) p = T + d*(N.w/l);
  float cl = A.x, lay = A.y, gap = uF2.z;
  if (cl < .5 || cl > 1.5) { float flat3 = determinant(M3); mat3 I3 = flat3 > .3 ? inverse(M3) : mat3(1.); vec3 x = I3*(p-M[3].xyz), g = vec3(0.); if (flat3 > .3) {
    if (cl < .5) g = outTrunk(x, lay, gap)*smoothstep(uF.z+.03, uF.z-.03, x.y);
    else if (cl < 3.5) { float s = cl < 2.5 ? 1. : -1., w = smoothstep(uF.x+.02, uF.x-.05, x.y); g = outTrunk(x, lay, gap)*(1.-w) + outLeg(x, s, lay, gap)*w; float mx = (x.x+g.x)*s; if (mx < .002 && x.y < uF.x+.03) g.x += (.002-mx)*s; }
    else { float sd = cl < 4.5 ? 1. : -1.; g = outArm(x, sd, lay, gap)*smoothstep(.07,.12,dot(vec3(x.x*sd,x.yz)-uAS, uD1)); } }
    if (dot(g,g) > 0.) { p += M3*g; hit = 1.; }
    if (cl > 3.5) { float sd = cl < 4.5 ? 1. : -1.; mat4 B = bone(sd > 0. ? 7. : 8.,uS); vec3 y = into(B,p); float al = dot(vec3(y.x*sd,y.yz)-uAS, uD1); if (al > .1 && al < uL1-.06) { vec3 q = outArm(y, sd, lay, gap); if (dot(q,q) > 0.) { p += mat3(B)*q; hit = 1.; } } }
    float h = dot(p-T,n); if (h < -A.z) { p += n*(-A.z-h); hit = 1.; } h = dot(p-T,n); if (h > A.w) p -= n*(h-A.w); }
  if (cl > 3.5) for (int k = 1; k < 3; k++) { mat4 B = bone(float(k),uS); vec3 x = into(B,p); if (x.y > uF2.y && x.y < uF.z-.05) { vec3 g = outTrunk(x, uF2.w, .003); g *= .6; p += mat3(B)*g; } }
  if (cl > .5 && cl < 1.5) {
    for (int k = 0; k < 2; k++) { mat4 B = bone(float(k),uS); vec3 x = into(B,p); if (x.y > (k == 0 ? uF.x-.03 : uF2.x-.02) && x.y < (k == 0 ? uF2.x+.03 : uF.w)) { vec3 g = outTrunk(x, lay, gap); if (dot(g,g) > 0.) { p += mat3(B)*g; hit = 1.; } } }
    for (int it = 0; it < 2; it++) for (int s = 0; s < 2; s++) { float sd = s == 0 ? 1. : -1.; mat4 B = bone(float(3+s),uS); vec3 x = into(B,p); if (x.y > uF.y-.04 && x.y < uF.x+.05) { vec3 g = pastLeg(x, transpose(mat3(B))*n, sd, lay, gap); g += outLeg(x+g, sd, lay, gap); if (dot(g,g) > 0.) { p += mat3(B)*g; hit = .6; } } B = bone(float(5+s),uS); x = into(B,p); if (x.y > .02 && x.y < uF.y+.04) { vec3 g = pastLeg(x, transpose(mat3(B))*n, sd, lay, gap); g += outLeg(x+g, sd, lay, gap); if (dot(g,g) > 0.) { p += mat3(B)*g; hit = .6; } } }
    float h = dot(p-T,n); if (h > A.w) p -= n*(h-A.w);
  }
  p.y = max(p.y, .006);
  if (hit > 0.) { mat4 M0 = blend(c,uS-1); vec3 q = (uMQ*vec4(texelFetch(uQ,c,0).xyz,1.)).xyz, w = (M*vec4(inverse(mat3(M0))*(q-M0[3].xyz),1.)).xyz, r = p-w; vec3 tn = r-n*dot(r,n); p -= tn*mt.w*hit; }
  o = vec4(p, P.w); }`;
const POSE = HEAD + `uniform int uS; void main(){ ivec2 c = ivec2(gl_FragCoord.xy); o = vec4((blend(c,uS)*vec4(texelFetch(sRest,c,0).xyz,1.)).xyz, texelFetch(sAux,c,0).x < 9. ? 1. : 0.); }`;
const RESET = HEAD + `void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec4 t = texelFetch(uT,c,0); o = vec4(t.xyz, texelFetch(sRest,c,0).w >= .999 ? 0. : 1.); }`;
const OUT = HEAD + `uniform int uH;
vec3 facing(sampler2D t, ivec2 c, vec3 p, out float sq){ vec3 r[${NB}]; bool ok[${NB}]; int n = 0; sq = 0.; for (int k = 0; k < ${NB / 2}; k++) { vec4 b = texelFetch(sNb, ivec2(c.x*${NB}+k,c.y),0); for (int j = 0; j < 2; j++) { float id = j == 0 ? b.x : b.z, L = j == 0 ? b.y : b.w; if (id < 0.) continue; r[n] = texelFetch(t, cell(id), 0).xyz-p; ok[n] = L > 0.; sq += length(r[n])/abs(L); n++; } } sq /= max(float(n),1.); vec3 a = vec3(0.); for (int k = 0; k < n; k++) if (ok[k]) a += cross(r[k], r[k+1 < n ? k+1 : 0]); float l = length(a); return l > 1e-9 ? a/l : vec3(0.); }
void main(){ ivec2 c = ivec2(gl_FragCoord.xy); bool nr = c.y >= uH; if (nr) c.y -= uH; vec3 p = texelFetch(uP,c,0).xyz, t = texelFetch(uT,c,0).xyz; if (!nr) { o = vec4(p-t,1.); return; } float a, b; vec3 n = facing(uP,c,p,a), m = facing(uT,c,t,b); o = vec4(n-m, a); }`;

/** the shared programs and the graphics context they live in */
let G = null;
export function clothOn(renderer) {
  if (G?.r === renderer) return true; const gl = renderer.getContext(); if (!(gl instanceof WebGL2RenderingContext) || !gl.getExtension('EXT_color_buffer_float')) return false; const lin = gl.getExtension('OES_texture_float_linear'); void lin;
  const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }, vs = sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }');
  const prog = (src) => { const p = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, src); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('cloth: ' + gl.getShaderInfoLog(fs) + gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  try { G = { r: renderer, gl, vao: gl.createVertexArray(), predict: prog(PREDICT), solve: prog(SOLVE), collide: prog(COLLIDE), pose: prog(POSE), reset: prog(RESET), out: prog(OUT) }; } catch (e) { console.warn(e.message); G = null; return false; } return true;
}
export const clothReady = () => !!G;
const tex = (w, h, d, { half, linear, wrap } = {}) => { const { gl } = G, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, d || null); const f = linear ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
const target = (w, h) => { const { gl } = G, t = tex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };

/** how a cloth behaves: resists being pushed together, resists bending, how much the air holds it, how it grips */
const FEEL = { jersey: [0.03, 0.02, 0.9, 0.3], fleece: [0.16, 0.16, 0.7, 0.4], denim: [0.2, 0.22, 0.5, 0.45], twill: [0.12, 0.12, 0.8, 0.4], wool: [0.14, 0.14, 0.7, 0.4], poplin: [0.03, 0.025, 1.1, 0.2], satin: [0.03, 0.015, 1.1, 0.1], knit: [0.12, 0.1, 0.7, 0.45], leather: [0.4, 0.45, 0.4, 0.3], nylon: [0.1, 0.09, 1.5, 0.2] };

// ------------------------------------------------------------------ one person's clothes
export class Drape {
  /** parts: [{ mesh, geo, pos, spec, under, room, covered, top, gap, feel }], final: the views once everything is on */
  constructor(parts, f, final) {
    this.f = f; const n = (this.n = parts.reduce((a, p) => a + p.mesh.n, 0)), H = (this.H = Math.ceil(n / W)), S = W * H, A = () => new Float32Array(S * 4); this.parts = parts;
    const rest = A(), nor = A(), bi = A(), bw = A(), aux = A(), mt = A(), tie = A().fill(-1), nb = new Float32Array(S * NB * 4).fill(-1), used = [...FIXED], slot = new Map(used.map((b, i) => [b, i])); for (let i = n; i < S; i++) { rest[i * 4 + 3] = 1; bw[i * 4] = 1; }
    let o = 0; const L = parts.length;
    parts.forEach((p, li) => {
      const { mesh: m, geo, pos, spec, room } = p, si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, part = geo.attributes.aPart.array, nr = p.nor, legs = spec.kind === 'legs', skirt = spec.kind === 'skirt', feel = p.feel || FEEL.twill, F = f; p.o = o;
      const hold = new Float32Array(m.n), P = (i, k) => pos[m.nodes[i] * 3 + k], full = p.full || 0;
      for (let i = 0; i < m.n; i++) {
        const v = m.nodes[i], q = (o + i) * 4, x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], slv = part[v] > 0.5 && part[v] < 2.5, tube = part[v] < -0.5, sd = x >= 0 ? 1 : -1; let g = Math.max(0, room(x, y, z, slv, legs)); const high = slv ? p.along(x, y, z) < 0.1 : y > F.armpit - 0.05; if (high) { let q = null; for (const k of p.below) { const d = k.above(x, y, z); if (d !== null) q = q === null ? d : Math.min(q, d); } g = q === null ? 0.004 : Math.max(0, q); }
        for (let k = 0; k < 4; k++) { const b = si[v * 4 + k], w = sw[v * 4 + k] / 255; if (w > 0) { let j = slot.get(b); if (j === undefined) { slot.set(b, (j = used.length)); used.push(b); } bi[q + k] = j; bw[q + k] = w; } }
        let c = 0, h = 0.0015, mx = 0.1;
        if (slv) { c = sd > 0 ? 4 : 5; const a = p.along(x, y, z); h = lerp(0.03, 0.001, smooth(-0.02, 0.06, a)); mx = lerp(0.03, 0.1, smooth(0, 0.12, a)); if (p.cuff && a > p.cuff - 0.05) h = 0.03; }
        else if (legs) { c = y < F.crotch + 0.06 ? (sd > 0 ? 2 : 3) : 0; h = lerp(0.004, 0.5, smooth(F.waist - 0.05, F.waist - 0.005, y)); mx = lerp(0.07, 0.02, smooth(F.crotch - 0.05, F.waist, y)); if (spec.bib && y > F.waist) { h = 0.05; mx = 0.03; } if (p.cuffY && y < p.cuffY + 0.05) h = 0.06; }
        else if (tube) { const drop = Math.max(0, (p.top ?? F.crotch) - y); c = 1; h = drop < 0.012 ? 0.02 : 0; mx = 0.05 + drop * 1.15; }
        else { h = lerp(0.001, 0.06, smooth(F.armpit + 0.02, F.S.y - 0.005, y)); mx = lerp(0.11, 0.012, smooth(F.bust, F.S.y, y)); if (skirt || (spec.kind === 'dress' && y > F.waist - 0.04)) { h = Math.max(h, 0.03); mx = Math.min(mx, 0.03); } if (skirt && y > F.waist - 0.03) h = 0.6; }
        if (y > F.neck - 0.045 && !slv) h = Math.max(h, 0.35); if (p.hem && !slv && c < 2 && y < p.hem) { h = Math.max(h, 0.02); mx = Math.min(mx, 0.05); }
        if (p.tk && !slv) { const w = p.tk(x, z, y) * smooth(F.waist + 0.035, F.waist + 0.018, y); if (w > 0.02) { h = Math.max(h, w * 0.6); mx = lerp(mx, 0.012, w); } }
        let ceil = 9; if (p.covered?.(x, y, z, slv)) { ceil = 0.004; mx = Math.min(mx, 0.05); h = Math.max(h, 0.01); }
        if (part[v] === 0.25) { h = Math.max(h, 0.3); mx = 0.03; } hold[i] = h;
        rest[q] = x; rest[q + 1] = y; rest[q + 2] = z; rest[q + 3] = Math.min(h, 1); nor[q] = nr[v * 3]; nor[q + 1] = nr[v * 3 + 1]; nor[q + 2] = nr[v * 3 + 2]; nor[q + 3] = mx; if (c === 1) { const ax = x, az = z - lerp(F.zc(Math.max(y, F.crotch + 0.05)), F.zc(p.top ?? F.waist), 0.5), al = Math.hypot(ax, az) || 1; nor[q] = ax / al; nor[q + 1] = 0; nor[q + 2] = az / al; } aux[q] = c; aux[q + 1] = li; aux[q + 2] = c === 1 ? 9 : high ? Math.max(0, g - 0.0038) : slv ? g + 0.012 : g + 0.03; aux[q + 3] = ceil;
        mt[q] = feel[0]; mt[q + 1] = feel[1]; mt[q + 2] = feel[2]; mt[q + 3] = feel[3];
      }
      // lengths along the cloth, with extra round the body where it is gathered. A shirt is cut straight down from the chest
      // and trousers are cut longer than the leg: what the body does not fill hangs in folds
      let loose = null, long = null; const fit = spec.fit ?? 0.4, soft = spec.stiff ? 0.35 : 1;
      if ((spec.kind === 'top' || spec.kind === 'coat') && fit > 0.12 && !spec.cinch) { const R0 = new Float32Array(200), C0 = new Float32Array(200); for (let i = 0; i < m.n; i++) if (part[m.nodes[i]] === 0) { const y = P(i, 1), k = clamp(Math.round(y * 100), 0, 199), r = Math.hypot(P(i, 0), P(i, 2) - F.zc(y)); for (let q = -1; q <= 1; q++) if (R0[k + q] !== undefined) { R0[k + q] += r; C0[k + q]++; } } let top = 0; const b = Math.round(F.bust * 100); for (let k = b - 6; k <= b + 2; k++) if (C0[k]) top = Math.max(top, R0[k] / C0[k]); loose = new Float32Array(200); const w = smooth(0.1, 0.34, fit) * soft; for (let k = 0; k < 200; k++) if (C0[k] && k <= b + 2) loose[k] = clamp(((top * 1.03) / (R0[k] / C0[k]) - 1) * w, 0, 0.3); long = (x, y, z, pt) => (pt > 0.5 && pt < 2.5 ? 0.02 : p.tk ? 0.05 * p.tk(x, z, y) * smooth(F.waist + 0.16, F.waist + 0.06, y) + 0.015 : 0.012) * w; }
      if (legs && fit > 0.12) { const w = (0.6 + fit * 0.5) * (spec.stiff ? 1 : 1); long = (x, y, z) => w * (0.05 * Math.exp(-(((y - F.crotch - 0.01) / 0.05) ** 2)) * (z > F.zc(y) ? 1 : 0.6) + 0.055 * Math.exp(-(((y - F.knee) / 0.07) ** 2)) + 0.05 * smooth(F.ankle + 0.22, F.ankle + 0.05, y)); }
      const far = Array.from({ length: m.n }, () => []); for (let i = 0; i < m.n; i++) for (let k = 0; k < NB * 2; k++) { const j = m.nb[i * NB * 2 + k]; if (j < 0) continue; const dx = P(i, 0) - P(j, 0), dy = P(i, 1) - P(j, 1), dz = P(i, 2) - P(j, 2); let d = Math.hypot(dx, dy, dz) || 1e-4; if (k < NB) far[i].push(j, d); const ym = (P(i, 1) + P(j, 1)) / 2, pt = part[m.nodes[i]], G0 = (p.gather ? p.gather(ym, pt) : 0) + (loose && pt === 0 ? loose[clamp(Math.round(ym * 100), 0, 199)] : 0), G1 = long ? long(P(i, 0), ym, P(i, 2), pt) : 0; if (G0 || G1) d = Math.sqrt((dx * dx + dz * dz) * (1 + G0) ** 2 + dy * dy * (1 + G1) ** 2); const q = ((o + i) * NB + (k >> 1)) * 4 + (k & 1) * 2; nb[q] = o + j; nb[q + 1] = k < NB && m.gap[i * NB + k] ? -d : d; } void full;
      // nobody gets further from where the cloth is held than the cloth is long
      const D = new Float32Array(m.n).fill(99), from = new Int32Array(m.n).fill(-1), Q = []; for (let i = 0; i < m.n; i++) if (hold[i] >= 0.02 && aux[(o + i) * 4] !== 1) { D[i] = 0; from[i] = i; Q.push(i); } let hd = 0; while (hd < Q.length) { const i = Q[hd++]; for (let e = 0; e < far[i].length; e += 2) { const j = far[i][e], d = D[i] + far[i][e + 1]; if (d < D[j] - 1e-4) { D[j] = d; from[j] = from[i]; Q.push(j); if (Q.length > m.n * 40) break; } } }
      for (let i = 0; i < m.n; i++) { if (from[i] >= 0 && from[i] !== i) { tie[(o + i) * 4] = o + from[i]; tie[(o + i) * 4 + 1] = D[i] * 1.01 + 0.002; }
        const x = P(i, 0), y = P(i, 1), z = P(i, 2), pt = part[m.nodes[i]]; tie[(o + i) * 4 + 3] = pt > 0.5 && pt < 2.5 ? lerp(0.96, 0.12, smooth(0.07, 0.2, p.along(x, y, z))) : pt < -0.5 ? 0 : legs ? 0.35 : 0.96 * smooth(F.armpit - 0.1, F.armpit + 0.01, y) * smooth(0.02, 0.1, Math.abs(x)); }
      o += m.n;
    });
    // the body and the layers, seen from the middle of the trunk, the legs and the arms
    const map = new Float32Array(TH * YN * (L + 1) * 4), put = (v, l) => { for (let j = 0; j < YN; j++) for (let i = 0; i < TH; i++) { const q = ((l * YN + j) * TH + i) * 4; map[q] = v.c.a[j * TH + i]; map[q + 1] = v.l.a[j * TH + i]; map[q + 2] = v.r.a[j * TH + i]; } for (let j = 0; j < 70; j++) for (let i = -1; i <= 32; i++) { const c = (i + 32) % 32; map[((l * YN + j) * TH + i + 1) * 4 + 3] = v.al.a[j * 32 + c]; map[((l * YN + j) * TH + i + 37) * 4 + 3] = v.ar.a[j * 32 + c]; } }; parts.forEach((p, l) => put(p.under, l)); put(final, L);
    const ax = new Float32Array(YN * 4); for (let j = 0; j < YN; j++) { ax[j * 4] = f.zc(j * CM); ax[j * 4 + 1] = f.lx(j * CM); ax[j * 4 + 2] = f.lz(j * CM); }
    this.s = { sRest: tex(W, H, rest), sNor: tex(W, H, nor), sBi: tex(W, H, bi), sBw: tex(W, H, bw), sAux: tex(W, H, aux), sMat: tex(W, H, mt), sTie: tex(W, H, tie), sNb: tex(W * NB, H, nb), tMap: tex(TH, YN * (L + 1), map, { half: true, linear: true, wrap: true }), tAx: tex(YN, 1, ax, { half: true, linear: true }) };
    this.b = [target(W, H), target(W, H), target(W, H)]; this.T = target(W, H); this.O = target(W, H * 2); this.tex = new THREE.ExternalTexture(this.O.t); this.bones = used; this.NB = used.length; this.SM = 9; this.pal = new Float32Array(this.NB * 16 * (this.SM + 1)); this.sP = tex(this.NB * 4, this.SM + 1, this.pal); this.prev = new Float32Array(this.NB * 16); this.fresh = true; this.acc = 0; this.time = Math.random() * 20; this.L = L; this.awake = 0;
    G.r.resetState();
  }
  begin() { const { gl, vao } = G; gl.bindVertexArray(vao); for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.POLYGON_OFFSET_FILL, gl.RASTERIZER_DISCARD]) gl.disable(c); gl.colorMask(true, true, true, true); }
  pass(P, out, T, set) { const { gl } = G, u = P.u; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.viewport(0, 0, out.w, out.h); let k = 0; const bind = (n, t) => { if (u[n] === undefined || !t) return; gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], k++); }; for (const n in this.s) bind(n, this.s[n]); bind('uPal', this.sP); for (const n in T) bind(n, T[n]); set?.(gl, u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  /** sk: skinning matrices in the person's own space; move: how that space moved since the last step */
  step(dt, sk, move, wind, { sub = 3, iter = 7 } = {}) {
    if (!G || G.gl.isContextLost()) return; const { gl } = G, NBN = this.NB, f = this.f, cur = (this.cur ||= new Float32Array(NBN * 16)), pal = this.pal;
    for (let i = 0; i < NBN; i++) cur.set(sk[this.bones[i]].elements, i * 16);
    let fast = 0; if (!this.fresh) for (const [i, y] of [[5, 0.1], [6, 0.1], [7, 0], [8, 0]]) { const q = i * 16, at = (m, k) => m[q + 4 + k] * y + m[q + 12 + k]; const pt = (m, k) => (i > 6 ? m[q + k] * (i === 7 ? 1 : -1) * 0.4 + m[q + 4 + k] * f.S.y * 0.9 + m[q + 12 + k] : at(m, k)); fast = Math.max(fast, Math.hypot(pt(cur, 0) - pt(this.prev, 0), pt(cur, 1) - pt(this.prev, 1), pt(cur, 2) - pt(this.prev, 2))); }
    const S = clamp(Math.max(Math.round(dt * 60 * sub), Math.ceil(fast / 0.03)), 1, this.SM), h = Math.min(dt, 0.05) / S; if (this.fresh) this.prev.set(cur); else if (move) { const m = (this._m ||= new THREE.Matrix4()); for (let i = 0; i < NBN; i++) { m.fromArray(this.prev, i * 16).premultiply(move).toArray(this.prev, i * 16); } }
    for (let r = 0; r <= S; r++) { const t = r / S, q = r * NBN * 16; for (let i = 0; i < NBN * 16; i++) pal[q + i] = this.prev[i] + (cur[i] - this.prev[i]) * t; } this.prev.set(cur);
    this.begin(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sP); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NBN * 4, S + 1, gl.RGBA, gl.FLOAT, pal);
    const B = this.b, mv = move && !this.fresh ? move.elements : ID; if (this.fresh) { this.pass(G.pose, this.T, {}, (g, u) => g.uniform1i(u.uS, 0)); for (const q of [B[0], B[1]]) this.pass(G.reset, q, { uT: this.T.t }); this.fresh = false; }
    this.time += dt; let [P, Q, X] = [B[this.i0 || 0], B[this.i1 ?? 1], null]; X = B.find((q) => q !== P && q !== Q);
    for (let s = 1; s <= S; s++) {
      const MP = s === 1 ? mv : ID, MQ = s <= 2 ? mv : ID;
      this.pass(G.predict, X, { uP: P.t, uQ: Q.t }, (g, u) => { g.uniformMatrix4fv(u.uMP, false, MP); g.uniformMatrix4fv(u.uMQ, false, s === 1 ? mv : MQ); g.uniform4f(u.uG, 0, -9.8, 0, 1.2); g.uniform4f(u.uWind, wind?.x || 0, wind?.y || 0, wind?.z || 0, this.time); g.uniform1f(u.uH, h); });
      let a = X, b = Q; const hold = P; // `hold` keeps where everything was a moment ago
      this.pass(G.pose, this.T, {}, (g, u) => g.uniform1i(u.uS, s)); const col = () => { this.pass(G.collide, b, { uP: a.t, uQ: hold.t }, (g, u) => { g.uniform1i(u.uS, s); g.uniformMatrix4fv(u.uMQ, false, MP); g.uniform1f(u.uHold, 1); g.uniform4f(u.uF, f.crotch, f.knee, f.armpit, f.bust); g.uniform4f(u.uF2, f.waist, f.hip, 0.0035, this.L); g.uniform3f(u.uAS, f.S.x, f.S.y, f.S.z); const e = f.J.farmL, D = (f.dm ||= f.d1.clone().add(f.d2).normalize()); g.uniform3f(u.uAE, e.x, e.y, e.z); g.uniform3f(u.uD1, f.d1.x, f.d1.y, f.d1.z); g.uniform3f(u.uD2, f.d2.x, f.d2.y, f.d2.z); g.uniform3f(u.uDM, D.x, D.y, D.z); g.uniform1f(u.uL1, f.L1); }); [a, b] = [b, a]; };
      for (let k = 0; k < iter; k++) { this.pass(G.solve, b, { uP: a.t, uT: this.T.t }, (g, u) => g.uniform1f(u.uW, 1.5)); [a, b] = [b, a]; if (k === (iter >> 1)) col(); } col();
      Q = P; P = a; X = b;
    }
    this.i0 = B.indexOf(P); this.i1 = B.indexOf(Q); this.pass(G.pose, this.T, {}, (g, u) => g.uniform1i(u.uS, S)); this.pass(G.out, this.O, { uP: P.t, uT: this.T.t }, (g, u) => g.uniform1i(u.uH, this.H));
    gl.bindVertexArray(null); const rt = G.r.getRenderTarget(); G.r.resetState(); G.r.setRenderTarget(rt);
  }
  /** where every point is now, for tests */
  read() { const { gl } = G, P = this.b[this.i0 || 0], a = new Float32Array(W * this.H * 4), t = new Float32Array(W * this.H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, P.f); gl.readPixels(0, 0, W, this.H, gl.RGBA, gl.FLOAT, a); gl.bindFramebuffer(gl.FRAMEBUFFER, this.T.f); gl.readPixels(0, 0, W, this.H, gl.RGBA, gl.FLOAT, t); G.r.resetState(); return { p: a, t }; }
  dispose() { if (!G) return; const { gl } = G; for (const k in this.s) gl.deleteTexture(this.s[k]); gl.deleteTexture(this.sP); for (const q of [...this.b, this.T, this.O]) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); } G.r.resetState(); }
}
const ID = new THREE.Matrix4().elements;
export { FEEL };

export const CLOTH_HEAD = `attribute vec4 aN; attribute vec4 aNw; uniform highp sampler2D uSim; uniform float uSimOn, uLay, uHang; uniform vec2 uSO; uniform vec3 uJig; uniform vec2 uJy;
vec4 cl1(float i, int r){ int k = int(i + uSO.x + .5); return texelFetch(uSim, ivec2(k % ${W}, k / ${W} + r*int(uSO.y)), 0); }
vec4 cl_at(int r){ vec4 a = cl1(aN.x,r)*aNw.x; if (aNw.y > 0.) a += cl1(aN.y,r)*aNw.y; if (aNw.z > 0.) a += cl1(aN.z,r)*aNw.z; if (aNw.w > 0.) a += cl1(aN.w,r)*aNw.w; return a; }`;
export const CLOTH_NORMAL = `
if (uSimOn > .5) objectNormal = normalize(objectNormal + cl_at(1).xyz);`;
/** outer layers win the depth test when two cloths touch */
export const CLOTH_DEPTH = `
{ float ly = uLay + (aPart > .2 && aPart < .3 ? 2.6 : aPart < -.5 ? uHang : 0.); if (ly > .01 && transformedNormal.z > 0.) { vec4 cq = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ly * .0045, 1.); gl_Position.z = cq.z / cq.w * gl_Position.w; } }`;
void clamp;
