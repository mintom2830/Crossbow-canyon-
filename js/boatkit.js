// The boatyard's tools: smooth lofts, rounded boxes, bent tube, upholstery, fittings and
// people. Everything writes into one shared mesh writer with fine 16-bit normals.
import * as THREE from 'three';
import { U, LIGHT_GLSL, hex, clamp, lerp, smooth, TAU } from './core.js';
import { L } from './textures.js';
import { Geo, F, ANIM } from './geo.js';

export const GL = ANIM.GLOSS;
export const g = new Geo(60000, true);
export const CREAM = hex(0xf6efdc), CHROME = [.93, .95, .97], RED = hex(0xa60d1b), MAHOG = hex(0x4f2010), GOLD = hex(0xe2b04a), BLACK = [.045, .048, .055];
export const chrome = () => g.tint(CHROME).mat(L.FLAT, GL, 1);
export const brass = () => g.tint([.98, .80, .46]).mat(L.FLAT, GL, 1);
export const gloss = (c, k = .7, flake = 0) => g.tint(c).mat(L.FLAT, GL, k, flake);
export const flat = (c, ao = 1) => g.tint(c, ao).mat(L.FLAT);
export const leather = (c, ao = 1) => g.tint(c, ao).mat(L.LEATHER, GL, .22);
export const carbon = (c = [1, 1, 1], k = .75) => g.tint(c).mat(L.CARBON, GL, k);

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Parametric sheet with smooth normals. fn(u,v) -> [x,y,z]
export function sheet(nu, nv, fn, uv, flip = false) {
  nu = g.few(nu); nv = g.few(nv, 3);
  const b = g.n, e = 1e-3, s = flip ? -1 : 1;
  const nrm = (u, v) => cross(sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = fn(u, v); let n = nrm(u, v); if (Math.hypot(...n) < 1e-9) n = nrm(lerp(u, .5, .04), lerp(v, .5, .04)); if (Math.hypot(...n) < 1e-12) n = [0, s, 0];
    const t = uv ? uv(u, v, p) : [u, v]; g.vert(p[0], p[1], p[2], s * n[0] * 1e4, s * n[1] * 1e4, s * n[2] * 1e4, t[0], t[1]);
  }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * w + i; flip ? g.face4(a, a + w, a + w + 1, a + 1) : g.face4(a, a + 1, a + w + 1, a + w); }
}
// Rows of {p,n,t}: stitched into a skin whose winding follows the given normals.
export function weave(rows) {
  const b = g.n, w = rows[0].length; let s = 0;
  for (const r of rows) for (const q of r) g.vert(q.p[0], q.p[1], q.p[2], q.n[0], q.n[1], q.n[2], q.t[0], q.t[1]);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = rows[j][i], c = rows[j][i + 1], d = rows[j + 1][i]; s += dot(cross(sub(c.p, a.p), sub(d.p, a.p)), a.n); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = b + j * w + i; s > 0 ? g.face4(a, a + 1, a + w + 1, a + w) : g.face4(a, a + w, a + w + 1, a + 1); }
}
// Box with rounded edges, so every corner catches a highlight.
export function rbox(x0, y0, z0, x1, y1, z1, r = .03, s = 1) {
  const lo = [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], hi = [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)];
  r = Math.min(r, (hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2) * .999;
  const steps = k => g.lod < 1 ? [lo[k], lo[k] + r, hi[k] - r, hi[k]] : [lo[k], lo[k] + r * .42, lo[k] + r, hi[k] - r, hi[k] - r * .42, hi[k]];
  for (let c = 0; c < 3; c++) for (const e of [0, 1]) {
    const a = (c + 1) % 3, b = (c + 2) % 3, A = steps(a), B = steps(b);
    weave(B.map(vb => A.map(va => { const q = []; q[a] = va; q[b] = vb; q[c] = e ? hi[c] : lo[c]; const i = q.map((v, k) => clamp(v, lo[k] + r, hi[k] - r)), n = norm(sub(q, i)); return { p: [i[0] + n[0] * r, i[1] + n[1] * r, i[2] + n[2] * r], n, t: c === 1 ? [q[0] * s, q[2] * s] : c === 0 ? [q[2] * s, q[1] * s] : [q[0] * s, q[1] * s] }; })));
  }
  return g;
}
// Bent tube through points (Catmull-Rom). r is a number or a function of 0..1.
export function tube(pts, r = .02, seg = 8, steps = 5, closed = false) {
  if (g.lod < 1) { seg = g.few(seg, 5); steps = Math.max(1, Math.round(steps * g.lod)); }
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)], path = [], m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) for (let k = 0; k < steps; k++) { const t = k / steps, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); path.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  path.push(closed ? path[0] : pts[n - 1]);
  const N = path.length; let up = null, len = 0; const rows = [];
  for (let i = 0; i < N; i++) {
    const T = norm(sub(path[Math.min(N - 1, i + 1)], path[Math.max(0, i - 1)])); if (!up) up = Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const X = norm(cross(up, T)), Y = cross(T, X); up = Y; if (i) len += Math.hypot(...sub(path[i], path[i - 1])); const R = typeof r === 'function' ? r(i / (N - 1)) : r;
    const row = []; for (let k = 0; k <= seg; k++) { const a = k / seg * TAU, c = Math.cos(a), s = Math.sin(a), q = [X[0] * c + Y[0] * s, X[1] * c + Y[1] * s, X[2] * c + Y[2] * s]; row.push({ p: [path[i][0] + q[0] * R, path[i][1] + q[1] * R, path[i][2] + q[2] * R], n: q, t: [k / seg, len] }); } rows.push(row);
  }
  weave(rows); return g;
}
// Tapered capsule between two points: arms, legs, floats.
export function limb(a, b, ra, rb = ra, seg = 10) {
  seg = g.few(seg, 5); const caps = g.lod < 1 ? [0, 1.2] : [0, .8, 1.45];
  const T = norm(sub(b, a)), X = norm(cross(Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0], T)), Y = cross(T, X), rows = [];
  const row = (o, R, k, l) => { const c0 = Math.cos(k), s0 = Math.sin(k), r = []; for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, c = Math.cos(t), s = Math.sin(t), n = [0, 1, 2].map(j => (X[j] * c + Y[j] * s) * c0 + T[j] * s0); r.push({ p: [0, 1, 2].map(j => o[j] + n[j] * R), n, t: [i / seg, l] }); } rows.push(r); };
  for (const k of [...caps].reverse()) row(a, ra, -k, 0); for (const k of caps) row(b, rb, k, 1); weave(rows); return g;
}
// Super-ellipse loft. at(t) -> { z, x, y, w, t: top height, b: bottom height, e: squareness }
export function loft(nT, nA, at, uv, a0 = 0, a1 = TAU) {
  const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), 2 / e);
  sheet(nA, nT, (u, v) => { const q = at(v), a = lerp(a0, a1, u), c = Math.cos(a), s = Math.sin(a), e = q.e || 2; return [(q.x || 0) + q.w * pw(c, e), q.y + (s > 0 ? q.t : q.b) * pw(s, e), q.z]; }, uv || ((u, v, p) => [p[2] * .5, u * 4]));
}
// Smooth curve through [t, value] stops.
export const curve = (...k) => t => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], smooth(k[i][0], k[i + 1][0], t)); };
export const ramp = (...k) => t => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], clamp((t - k[i][0]) / (k[i + 1][0] - k[i][0]))); };

// Lofted planing hull. t runs stern(0) to bow(1).
export function hull(o) {
  const { len, beam, sheer, chineB, chineY, keel, rake = .5, bulge = .06, nu = 22, nv = 6 } = o;
  const z = (t, h) => len / 2 - len * t - rake * Math.pow(t, 7) * h;
  const side = s => (u, v) => { const t = u, h = v, B = beam(t), cb = chineB(t), x = lerp(cb, B, h) + bulge * Math.sin(h * Math.PI) * Math.min(1, B * 2), y = lerp(chineY(t), sheer(t), h); return [s * x, y, z(t, .35 + .65 * h)]; };
  const bot = s => (u, v) => { const t = u, cb = chineB(t); return [s * lerp(0, cb, v), lerp(keel(t), chineY(t), v), z(t, .35 * v)]; };
  const paint = (c, k) => g.tint(c).mat(o.layer ?? L.FLAT, o.layer && !o.varnish ? 0 : GL, k, o.flake || 0), uvS = o.uv || ((u, v) => [u * len * .3, v * .9]);
  for (const s of [-1, 1]) {
    const f = s > 0, q = side(s); paint(o.col, o.coat ?? .8); sheet(nu, nv, q, uvS, !f);
    const band = (c, a, b, k = .7, t0 = 0, t1 = 1) => { g.tint(c).mat(L.FLAT, GL, k); sheet(nu, 1, (u, v) => { const p = q(lerp(t0, t1, u), lerp(a, b, v)); return [p[0] + s * .012, p[1], p[2]]; }, null, !f); };
    if (o.stripe) band(o.stripe, o.sv?.[0] ?? .86, o.sv?.[1] ?? .93); if (o.boot) band(o.boot, 0, .09); for (const b of o.bands || []) band(...b);
    g.tint(o.bottom || o.col, .9).mat(L.FLAT, GL, .4); sheet(nu, 3, bot(s), (u, v) => [u * len * .3, v], !f);
    if (o.rails) for (const k of o.rails) { g.tint(o.bottom || o.col).mat(L.FLAT, GL, .6); sheet(nu, 3, (u, v) => { const t = u * .86, p = bot(s)(t, k + (v - .5) * .07); return [p[0], p[1] - .004 - .034 * Math.pow(Math.sin(v * Math.PI), .6) * Math.min(1, (1 - u) * 5), p[2]]; }, null, f); }
  }
  paint(o.transom || o.col, o.coat ?? .8);
  const r = side(1), b = bot(1), pts = []; for (let i = 0; i <= 3; i++) pts.push(b(0, i / 3)); for (let i = 1; i <= 8; i++) pts.push(r(0, i / 8));
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], c = pts[i + 1]; g.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [-c[0], c[1], c[2]], -a[0] * .3, a[1] * .3, c[0] * .3, c[1] * .3); }
  return { side: side(1), bot: bot(1), z };
}
export function ring(x, y, z, R, r, seg = 14, axis = 1, sides = 6) {
  g.push().move(x, y, z); if (axis === 0) g.rot(2, Math.PI / 2); if (axis === 2) g.rot(0, Math.PI / 2);
  sheet(seg, sides, (u, v) => { const a = u * TAU, b = v * TAU; return [(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]; }, (u, v) => [u * 4, v], true); g.pop();
}
// Lathe laid along z (nose toward -z). prof: [[r, z], ...] back to front.
export function turned(x, y, z, prof, seg = 16) { g.push().move(x, y, z).rot(0, -Math.PI / 2).lathe(prof.map(([r, d]) => [r, d]), seg).pop(); return g; }

// ------------------------------------------------------------ paint shop: decals and glass
export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}
const keepDepth = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const lights = { uTime: U.uTime, uSunDir: U.uSunDir, uSky: U.uSky, uEnv: U.uEnv, uEnvOn: U.uEnvOn, uSh0: U.uSh0, uSh1: U.uSh1, uShM0: U.uShM0, uShM1: U.uShM1, uFlashP: U.uFlashP, uFlashC: U.uFlashC, uBlueP: U.uBlueP, uBlueC: U.uBlueC };
export function decalMesh(tex, geo, shine = .5) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, ...keepDepth, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { t: { value: tex }, uShine: { value: shine }, uChar: { value: 0 }, ...lights },
    vertexShader: 'out vec3 vW,vN; out vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; in vec3 vW,vN; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform float uShine,uChar; ${LIGHT_GLSL}
      void main(){ vec4 k=texture(t,vUv); if(k.a<.02) discard; vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float sh=shadowAt(vW,N); vec3 a=lin(k.rgb/max(k.a,.01))*(1.-.95*uChar); vec3 V=normalize(cameraPosition-vW);
        vec3 c=a*(SUNC*max(0.,dot(N,uSunDir))*sh+ambient(N)+pointLights(vW,N)); float f=.04+.96*pow(1.-max(0.,dot(N,V)),5.); c+=mix(a,vec3(1.),.25)*env(reflect(-V,N),1.)*(uShine*.35+f*.6)*(1.-uChar); o=vec4(haze(c,vW)*k.a,k.a); }`,
  }));
  m.userData.fx = true; m.renderOrder = 6; return m;
}
export const quadGeo = (w, h) => new THREE.PlaneGeometry(w, h);
// Runs fn with a clean writer and hands back what it drew, leaving the main mesh alone.
export function aside(fn) { const n = g.n, i = g.i; fn(); const b = g.cut(n, i); return b; }
// Artwork that follows a curved surface. fn(u,v) with u running left to right as seen from outside.
export function wrap(fn, tex, nu = 24, nv = 6, shine = .5) { const q = aside(() => { flat([1, 1, 1]); sheet(nu, nv, fn); }); return decalMesh(tex, q, shine); }
// The same picture on both flanks of a hull, reading correctly on each.
export function flanks(root, H, tex, t0, t1, h0, h1, nu = 26, shine = .5) { for (const s of [-1, 1]) root.add(wrap((u, v) => { const p = H.side(s > 0 ? lerp(t0, t1, u) : lerp(t1, t0, u), lerp(h0, h1, v)); return [s * (p[0] + .014), p[1], p[2]]; }, tex, nu, 6, shine)); }
export function glassMesh(geo, tint = [.02, .03, .03], alpha = .12) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...keepDepth, side: THREE.DoubleSide, uniforms: { uGl: { value: new THREE.Vector4(...tint, alpha) }, ...lights },
    vertexShader: 'out vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; in vec3 vW,vN; out vec4 o; uniform vec4 uGl; ${LIGHT_GLSL} void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.)N=-N; float f=.05+.95*pow(1.-dot(N,V),5.); vec3 R=reflect(-V,N); vec3 e=env(R,0.); float sh=shadowAt(vW,N); e+=SUNC*sh*pow(max(0.,dot(R,uSunDir)),600.)*9.; o=vec4(min(e,vec3(30.))*(f+.045)+uGl.rgb,uGl.a+f*.5); }` }));
  m.userData.fx = true; m.renderOrder = 7; return m;
}
export const lettering = (x, text, px, py, size, { fill = '#f6efdc', stroke = null, sw = 8, font = '700', family = '"Barlow Condensed", sans-serif', align = 'center', space = 0, italic = true } = {}) => {
  x.font = `${italic && family[0] === '"' ? 'italic ' : ''}${font} ${size}px ${family}`; x.textAlign = align; x.letterSpacing = space + 'px'; x.lineJoin = 'round'; if (stroke) { x.strokeStyle = stroke; x.lineWidth = sw; x.strokeText(text, px, py); } x.fillStyle = fill; x.fillText(text, px, py);
};
export const gilt = (x, y0, y1) => { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, '#fff0b8'); q.addColorStop(.45, '#e9b64a'); q.addColorStop(.55, '#b97a1e'); q.addColorStop(1, '#f6d27a'); return q; };

// ------------------------------------------------------------ chandlery
export function cleat(x, y, z, yaw = 0, k = 1) { g.push().move(x, y, z).rot(1, yaw).scale(k); tube([[0, .075, -.15], [0, .062, -.08], [0, .06, 0], [0, .062, .08], [0, .075, .15]], t => .010 + .010 * Math.sin(t * Math.PI), 7, 2); for (const s of [-1, 1]) g.push().move(0, 0, s * .045).lathe([[.026, 0], [.016, .02], [.015, .06]], 8).pop(); g.pop(); }
export function lamp(x, y, z, c, k = .05) { chrome().push().move(x, y, z).lathe([[k * 1.1, -.01], [k * 1.2, .01], [k * .95, .03]], 10).pop(); g.tint(c).mat(L.FLAT, ANIM.GLOW, .16).ball(x, y + .03, z, k, k * .9, k, 10, 6); }
export function searchlight(x, y, z, k = .13, yaw = 0) { g.push().move(x, y, z).rot(1, yaw); chrome(); g.push().lathe([[.05, 0], [.022, .03], [.02, .12]], 8).pop(); g.push().move(0, .12 + k, 0).rot(0, -Math.PI / 2).lathe([[.0, -k * .9], [k * .55, -k * .8], [k * .95, -k * .2], [k, k * .5], [k * 1.06, k * .52], [k * 1.06, k * .62], [k * .92, k * .62]], 16).pop(); g.tint([.98, .97, .90]).mat(L.FLAT, ANIM.GLOW, .05).push().move(0, .12 + k, -k * .55).rot(0, -Math.PI / 2).lathe([[k * .94, 0], [k * .6, .02], [0, .035]], 16).pop(); g.pop(); }
export function wheel(x, y, z, tilt, R = .19, rim = CREAM, spokes = 3) {
  g.push().move(x, y, z).rot(0, tilt); g.tint(rim).mat(L.FLAT, GL, .7); ring(0, 0, 0, R, .017, 28, 1, 8); chrome();
  for (let k = 0; k < spokes; k++) { const a = k * TAU / spokes + .52; for (const o of [-.035, .035]) g.rod([Math.cos(a + o * 2) * .035, 0, Math.sin(a + o * 2) * .035], [Math.cos(a + o) * R * .97, 0, Math.sin(a + o) * R * .97], .007, 5); }
  g.lathe([[.0, -.05], [.03, -.045], [.045, 0], [.03, .022], [0, .03]], 14); g.rod([0, -.04, 0], [0, -.34, 0], .022, 8); g.pop();
}
// Quilted seat with piping. Faces the bow; origin at the middle of the cushion's front edge.
export function seat(x, y, z, w, col, pipe = RED, { deep = .52, back = .50, lean = .16, head = false } = {}) {
  g.push().move(x, y, z); leather(col); rbox(-w, 0, 0, w, .15, deep, .055, 2.2);
  g.tint(pipe).mat(L.FLAT, GL, .5); tube([[-w + .02, .145, .03], [-w + .02, .15, deep - .04], [w - .02, .15, deep - .04], [w - .02, .145, .03]], .011, 6, 4, true);
  g.push().move(0, .10, deep - .02).rot(0, lean); leather(col); rbox(-w, 0, -.05, w, back, .10, .06, 2.2); if (head) rbox(-w * .5, back + .03, -.03, w * .5, back + .22, .08, .05, 1.6);
  g.tint(pipe).mat(L.FLAT, GL, .5); tube([[-w + .015, .04, -.045], [-w + .015, back - .03, -.04], [-w + .06, back + .002, 0], [w - .06, back + .002, 0], [w - .015, back - .03, -.04], [w - .015, .04, -.045]], .011, 6, 4); g.pop().pop();
}
export function propeller(x, y, z, R = .2, blades = 3, c = [.98, .80, .46]) { g.push().move(x, y, z); g.tint(c).mat(L.FLAT, GL, 1); turned(0, 0, 0, [[.0, -.09], [.035, -.05], [.045, .02], [.03, .08]], 10); for (let k = 0; k < blades; k++) { g.push().rot(2, k * TAU / blades); sheet(4, 5, (u, v) => { const w = .085 * Math.sin(Math.PI * Math.min(1, v * .86 + .14)) * (R / .2), a = lerp(.95, .45, v); const q = (u - .5) * 2 * w; return [q * Math.cos(a), .03 + v * (R - .03), q * Math.sin(a)]; }); g.pop(); } g.pop(); }
export function outboard(x, y, z, k, c, trim, label = false) {
  g.push().move(x, y, z).scale(k); gloss(c, .85); loft(18, 26, t => ({ z: lerp(-.34, .40, t), y: .30 + .05 * t, w: .24 * Math.pow(Math.sin(Math.PI * clamp(t * .94 + .03)), .34), t: .36 * Math.pow(Math.sin(Math.PI * clamp(t * .93 + .035)), .42), b: .24 * Math.pow(Math.sin(Math.PI * clamp(t * .94 + .03)), .3), e: 2.8 }));
  g.tint(trim).mat(L.FLAT, GL, .8); for (const s of [-1, 1]) sheet(10, 1, (u, v) => [s * (.243 - .02 * u * u), .26 + v * .045 + u * .05, lerp(-.22, .30, u)], null, s < 0);
  flat([.10, .10, .11]); for (let i = 0; i < 5; i++) rbox(-.13, .585 - i * .006, .02 + i * .06, .13, .60 - i * .006, .05 + i * .06, .006);
  gloss([.12, .125, .14], .6); rbox(-.11, -.62, -.10, .11, .10, .22, .05); rbox(-.17, -.02, -.34, .17, .14, -.12, .03); sheet(10, 6, (u, v) => { const a = u * TAU, w = lerp(.055, .035, v); return [Math.cos(a) * w, lerp(-.55, -1.02, v), .06 + Math.sin(a) * lerp(.20, .13, v)]; }, null, true);
  rbox(-.16, -.76, -.02, .16, -.735, .36, .012); turned(0, -1.02, .10, [[.0, -.26], [.06, -.18], [.085, -.02], [.08, .14], [.02, .30]], 12); rbox(-.012, -1.36, .02, .012, -1.05, .20, .006); g.pop(); g.push().move(x, y - 1.02 * k, z + .40 * k); propeller(0, 0, 0, .19 * k, 3, [.9, .92, .95]); g.pop();
}
export function rope(x, y, z, R = .2, turns = 4) { g.tint(hex(0xd9bf86)).mat(L.CLOTH); const p = []; for (let i = 0; i <= turns * 12; i++) { const a = i / 12 * TAU, r = .05 + (R - .05) * i / (turns * 12); p.push([x + r * Math.cos(a), y + .02 + .004 * Math.sin(a * 2.3), z + r * Math.sin(a)]); } tube(p, .021, 6, 1); }
export function fender(x, y, z, k = 1, c = CREAM) { g.push().move(x, y, z).scale(k); g.tint(c).mat(L.FLAT, GL, .45).lathe([[.0, -.30], [.05, -.29], [.10, -.22], [.11, 0], [.10, .22], [.05, .29], [0, .30]], 14); g.tint(hex(0x24478f)).lathe([[.055, .27], [.05, .31], [.0, .33]], 10); g.tint(hex(0xd9bf86)).mat(L.CLOTH).rod([0, .32, 0], [0, .62, -.02], .011, 5); g.pop(); }
export function flag(x, y, z, cols, w = .66, h = .42, vertical = true) { cols.forEach((c, i) => { const n = cols.length, b = g.n; for (let k = 0; k <= 4; k++) { const u = vertical ? (i + k / 4) / n : k / 4, y0 = vertical ? 0 : 1 - (i + 1) / n, y1 = vertical ? 1 : 1 - i / n; g.tint(c).mat(L.CLOTH, ANIM.CLOTH, u * .9, .2); g.vert(x, y - h + y0 * h, z + u * w, 1, 0, 0, u, y0 * .4); g.vert(x, y - h + y1 * h, z + u * w, 1, 0, 0, u, y1 * .4); } for (let k = 0; k < 4; k++) { const q = b + k * 2; g.face4(q, q + 2, q + 3, q + 1); } }); }
export const TRICOLOR = [hex(0x1f9150), hex(0xf6f3ea), hex(0xd12f2c)];
export function rivets(a, b, n, r = .009) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; g.ball(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), r, r, r, 5, 3); } }
export function lifering(x, y, z, axis = 1, R = .27) { g.tint(hex(0xf4f0e6)).mat(L.FLAT, GL, .35); ring(x, y, z, R, R * .27, 28, axis, 10); g.push().move(x, y, z); if (axis === 0) g.rot(2, Math.PI / 2); if (axis === 2) g.rot(0, Math.PI / 2); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .4; g.tint(RED).mat(L.FLAT, GL, .35); sheet(5, 10, (u, v) => { const q = a + (u - .5) * .42, b = v * TAU, r = R * .285; return [(R + r * Math.cos(b)) * Math.cos(q), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(q)]; }, null, true); } g.tint(hex(0xd9bf86)).mat(L.CLOTH); const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = R * (1.27 + .07 * Math.abs(Math.sin(a * 2))); p.push([r * Math.cos(a + .4), 0, r * Math.sin(a + .4)]); } tube(p, .009, 5, 2, true); g.pop(); }
// A row of instruments for a dashboard, drawn once and stuck on as artwork.
export const dialsTex = (n, face = '#f4eedd', ink = '#20262a') => canvas(256 * n, 256, (x) => { for (let k = 0; k < n; k++) { x.save(); x.translate(128 + 256 * k, 128); const q = x.createLinearGradient(0, -124, 0, 124); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, '#8b979e'); q.addColorStop(1, '#dfe6ea'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 122, 0, 7); x.fill(); x.fillStyle = face; x.beginPath(); x.arc(0, 0, 104, 0, 7); x.fill(); x.strokeStyle = ink; for (let i = 0; i <= 20; i++) { const a = -2.3 + i / 20 * 4.6; x.lineWidth = i % 5 ? 3 : 7; x.beginPath(); x.moveTo(Math.sin(a) * 94, -Math.cos(a) * 94); x.lineTo(Math.sin(a) * (i % 5 ? 82 : 74), -Math.cos(a) * (i % 5 ? 82 : 74)); x.stroke(); if (i % 5 === 0) { x.fillStyle = ink; x.font = '600 26px "Barlow Condensed"'; x.textAlign = 'center'; x.fillText(String(i * 5), Math.sin(a) * 54, -Math.cos(a) * 54 + 9); } } const a = -1.2 + k * .9; x.strokeStyle = '#c4161f'; x.lineWidth = 8; x.beginPath(); x.moveTo(-Math.sin(a) * 22, Math.cos(a) * 22); x.lineTo(Math.sin(a) * 78, -Math.cos(a) * 78); x.stroke(); x.fillStyle = '#30383c'; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); x.restore(); } });

// ------------------------------------------------------------ crew
const POSE = {
  sit: { hip: [0, .10, 0], chest: [0, .47, -.02], head: [0, .735, .02], sh: [.20, .50, -.02], el: [.27, .27, .12], ha: [.13, .27, .40], kn: [.12, .14, .42], ft: [.12, -.30, .46] },
  stand: { hip: [0, .93, 0], chest: [0, 1.30, .01], head: [0, 1.565, .03], sh: [.20, 1.33, .01], el: [.28, 1.09, .10], ha: [.15, 1.06, .36], kn: [.10, .50, .05], ft: [.12, .06, .0] },
  ride: { hip: [0, .12, 0], chest: [0, .42, .28], head: [0, .665, .47], sh: [.20, .45, .28], el: [.37, .27, .42], ha: [.31, .25, .69], kn: [.27, .02, .33], ft: [.29, -.36, .02] },
};
export function human({ x = 0, y = 0, z = 0, yaw = Math.PI, k = 1, pose = 'sit', shirt = CREAM, sleeve = shirt, bare = true, legs = hex(0x24304a), shoes = hex(0x3a2413), skin = hex(0xd9a27c), hair = hex(0x3a2413), hat = null, hatCol = CREAM, shades = false, vest = null, stripes = null, hands = null, scarf = null, woman = false }) {
  const J = POSE[pose], cloth = c => g.tint(c).mat(L.CLOTH), flesh = c => g.tint(c).mat(L.FLAT, GL, .10); g.push().move(x, y, z).rot(1, yaw).scale(k);
  const H = J.hip, C = J.chest, spine = t => [0, lerp(H[1] - .08, C[1] + .10, t), lerp(H[2], C[2], t * 1.08)];
  const W = ramp([0, .150], [.15, .168], [.38, woman ? .135 : .152], [.68, .190], [.84, .200], [.93, .165], [.975, .085], [1, .056]), D = ramp([0, .105], [.15, .125], [.38, .108], [.68, woman ? .142 : .128], [.86, .118], [.95, .092], [1, .058]);
  const torso = (f0, f1, grow, n = 14) => sheet(18, n, (u, v) => { const t = lerp(f0, f1, v), p = spine(t), a = u * TAU, w = W(t) + grow, d = D(t) + grow; return [Math.cos(a) * w, p[1], p[2] + Math.sin(a) * d]; }, (u, v) => [u * 1.6, v * .8]);
  cloth(shirt); torso(0, 1, 0); if (stripes) { cloth(stripes); for (let i = 0; i < 6; i++) torso(.10 + i * .135, .165 + i * .135, .005, 2); } if (vest) { cloth(vest); torso(.20, .90, .038); g.tint([.12, .12, .13]).mat(L.FLAT); for (const f of [.3, .55]) torso(f, f + .05, .041, 1); chrome(); for (const f of [.325, .575]) { const p = spine(f); rbox(-.03, p[1] - .02, p[2] + D(f) + .036, .03, p[1] + .02, p[2] + D(f) + .052, .006); } }
  for (const s of [-1, 1]) {
    const m = p => [s * p[0], p[1], p[2]], ha = hands ? hands[s > 0 ? 1 : 0] : m(J.ha), S = m(J.sh), E = hands ? [(S[0] + ha[0]) / 2 + s * .10, (S[1] + ha[1]) / 2 - .09, (S[2] + ha[2]) / 2 - .03] : m(J.el);
    cloth(sleeve); limb(S, bare ? S.map((v, i) => lerp(v, E[i], .62)) : E, .066, bare ? .060 : .050); if (bare) { flesh(skin); limb(S.map((v, i) => lerp(v, E[i], .5)), E, .046, .040); } else cloth(sleeve); limb(E, E.map((v, i) => lerp(v, ha[i], .9)), bare ? .040 : .048, bare ? .028 : .038);
    flesh(hat === 'full' || pose === 'ride' ? BLACK : skin); g.ball(ha[0], ha[1], ha[2], .036, .032, .050, 9, 6); limb([ha[0] - s * .02, ha[1] + .012, ha[2] + .01], [ha[0] - s * .045, ha[1] + .02, ha[2] + .035], .013, .010, 6);
    const K = m(J.kn), Ft = m(J.ft), hp = [s * .085, H[1] - .01, H[2] + .01]; cloth(legs); limb(hp, K, .088, .062); limb(K, [Ft[0], Ft[1] + .07, Ft[2] - .01], .060, .042); g.tint(shoes).mat(L.FLAT, GL, .35); limb([Ft[0], Ft[1], Ft[2] - .03], [Ft[0], Ft[1] - .015, Ft[2] + .13], .047, .038);
  }
  // head
  const h = J.head, nk = spine(.97); (hat === 'full' ? g.tint(BLACK).mat(L.CLOTH) : flesh(skin)); limb([0, nk[1], nk[2]], [0, h[1] - .05, h[2] - .015], .052, .050); g.push().move(h[0], h[1], h[2]).rot(0, pose === 'ride' ? -.15 : 0);
  if (hat === 'full') { gloss(hatCol, .9, .3); g.ball(0, .015, -.01, .135, .150, .160, 22, 14); g.tint([.02, .025, .035]).mat(L.FLAT, GL, .96); sheet(14, 5, (u, v) => { const a = lerp(-1.15, 1.15, u), b = lerp(-.22, .42, v); return [.139 * Math.sin(a) * Math.cos(b), .015 + .155 * Math.sin(b), -.01 + .167 * Math.cos(a) * Math.cos(b)]; }); gloss(CREAM, .8); sheet(3, 16, (u, v) => { const b = lerp(.55, 2.7, v), q = (u - .5) * .07; return [q, .015 + .152 * Math.sin(b), -.01 + .162 * Math.cos(b)]; }); gloss(BLACK, .5); rbox(-.05, -.105, .115, .05, -.07, .155, .012); }
  else {
    g.ball(0, .02, -.008, .076, .100, .094, 16, 12); g.ball(0, -.045, .018, .056, .056, .066, 12, 8); limb([0, .018, .082], [0, -.012, .100], .010, .014, 7); for (const s of [-1, 1]) g.ball(s * .076, .0, -.005, .012, .026, .018, 7, 5);
    g.tint(hex(0xb5605a)).mat(L.FLAT, GL, .2).ball(0, -.050, .078, .021, .006, .010, 8, 4); if (!shades) for (const s of [-1, 1]) { g.tint([.95, .94, .92]).mat(L.FLAT, GL, .7).ball(s * .029, .022, .076, .013, .008, .010, 8, 5); g.tint([.08, .06, .05]).ball(s * .029, .022, .084, .006, .007, .005, 7, 4); cloth(hair); g.rod([s * .016, .040, .087], [s * .045, .040, .078], .0045, 4); }
    cloth(hair); if (hat !== 'leather') { g.ball(0, .046, -.024, .084, .088, .096, 16, 10); if (woman) { g.ball(0, .02, -.095, .052, .052, .046, 10, 7); } else for (const s of [-1, 1]) g.ball(s * .071, .02, -.008, .014, .040, .028, 7, 5); }
    if (shades) { gloss(BLACK, .95); for (const s of [-1, 1]) { g.push().move(s * .033, .020, .083).rot(1, s * .22).scale(1); g.ball(0, 0, 0, .027, .021, .010, 12, 7); g.pop(); g.rod([s * .058, .024, .072], [s * .080, .012, -.005], .004, 4); } g.rod([-.010, .024, .094], [.010, .024, .094], .004, 4); }
    if (hat === 'captain') { g.tint(hex(0xfbfaf5)).mat(L.CLOTH); g.push().move(0, .068, -.01).lathe([[.092, 0], [.094, .034], [.128, .062], [.122, .080], [.06, .092], [0, .094]], 22).pop(); gloss(BLACK, .8); g.push().move(0, .068, -.01).lathe([[.095, .002], [.097, .030]], 22).pop(); sheet(12, 3, (u, v) => { const a = lerp(-1.05, 1.05, u), r = lerp(.094, .142, v); return [Math.sin(a) * r * .95, .070 - v * .026, -.01 + Math.cos(a) * r]; }); brass().ball(0, .098, .090, .016, .014, .006, 10, 5); }
    if (hat === 'straw') { g.tint(hex(0xe9cf8c)).mat(L.CLOTH); g.push().move(0, .070, -.01).lathe([[.092, .004], [.185, -.004], [.188, .004], [.094, .014], [.092, .078], [.082, .086], [0, .088]], 26).pop(); g.tint(RED).mat(L.CLOTH).push().move(0, .070, -.01).lathe([[.0945, .014], [.0945, .044]], 26).pop(); sheet(1, 4, (u, v) => [.09 + .02 * u + v * .03, .085 - u * .03 - v * .10, -.06 - v * .10]); }
    if (hat === 'beret') { g.tint(hatCol).mat(L.CLOTH); g.push().move(.012, .072, -.015).rot(2, -.16).lathe([[.088, 0], [.120, .020], [.116, .040], [.05, .056], [0, .058]], 20).pop(); }
    if (hat === 'leather') { g.tint(hatCol).mat(L.LEATHER, GL, .25); g.ball(0, .034, -.012, .092, .102, .108, 18, 12); for (const s of [-1, 1]) g.ball(s * .080, -.022, .000, .018, .050, .034, 8, 6); gloss([.10, .08, .07], .3); const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; p.push([Math.sin(a) * .097, .050 + .010 * Math.cos(a), -.012 + Math.cos(a) * .112]); } tube(p, .010, 6, 1, true); for (const s of [-1, 1]) { chrome(); g.push().move(s * .036, .050, .098).rot(1, s * .30).rot(0, Math.PI / 2).lathe([[.032, -.012], [.034, .010], [.028, .014]], 14).pop(); g.tint([.10, .16, .16]).mat(L.FLAT, GL, .96).push().move(s * .036, .050, .098).rot(1, s * .30).ball(0, 0, .006, .028, .028, .010, 12, 6).pop(); } }
    if (hat === 'headscarf') { g.tint(hatCol).mat(L.CLOTH); g.ball(0, .030, -.022, .098, .108, .112, 18, 12); limb([0, -.09, .05], [0, -.115, .065], .020, .016, 7); for (const s of [-1, 1]) limb([s * .075, -.02, .02], [s * .02, -.095, .05], .026, .016, 7); for (const s of [-1, 1]) limb([0, -.11, .06], [s * .05, -.17, .05], .014, .020, 6); }
  }
  g.pop();
  if (scarf) { g.tint(scarf).mat(L.CLOTH); g.push().move(0, nk[1] + .015, nk[2]).lathe([[.080, -.02], [.092, .0], [.086, .03], [.062, .045]], 14).pop(); for (const o of [0, .07]) { const b = g.n; for (let q = 0; q <= 7; q++) { const u = q / 7; g.mat(L.CLOTH, ANIM.CLOTH, u * .8, .3 + o); g.vert(.05 + o, nk[1] + .05 - u * .05, nk[2] - .07 - u * .62, .3, 1, 0, u, 0); g.vert(-.05 + o, nk[1] + .03 - u * .07, nk[2] - .07 - u * .62, .3, 1, 0, u, .2); } for (let q = 0; q < 7; q++) { const i = b + q * 2; g.face4(i, i + 1, i + 3, i + 2); } } }
  g.pop();
}
export { L, F, ANIM, hex, clamp, lerp, smooth, TAU };
