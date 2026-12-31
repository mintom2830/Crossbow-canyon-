// Loads the packed 3D models: quantised meshes from JSON and their texture arrays.
import { THREE } from './core.js';
import { Clip } from './viewmodel.js';

const bin = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export function unpack(d) {
  const p = bin(d.P, Uint16Array), u = bin(d.U, Uint16Array), P = new Float32Array(d.n * 3), U = new Float32Array(d.n * 2);
  for (let i = 0; i < d.n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = d.lo[k] + (d.hi[k] - d.lo[k]) * p[i * 3 + k] / 65535; for (let k = 0; k < 2; k++) U[i * 2 + k] = d.u0[k] + (d.u1[k] - d.u0[k]) * u[i * 2 + k] / 65535; }
  return { ...d, P, U, N: bin(d.N, Int8Array), I: bin(d.I, Uint16Array), L: bin(d.L, Uint8Array), S: d.S ? bin(d.S, Uint8Array) : null };
}
export async function loadView(url) { const r = await fetch(url); if (!r.ok) throw new Error('Could not load ' + url); const { anim, ...j } = await r.json(), mesh = {}; for (const k in j) mesh[k] = unpack(j[k]); return { mesh, clip: new Clip(anim) }; }
export async function loadMeshes(url) { const r = await fetch(url); if (!r.ok) throw new Error('Could not load ' + url); const j = await r.json(), o = {}; for (const k in j) o[k] = unpack(j[k]); return o; }

// Packs <name>a (colour), <name>n (normal x | y) and <name>r (roughness | metal) into the same
// two-array layout the world uses: colour (gamma 2) + cut-out, normal.xy + roughness + metal.
export async function loadArray(r, load, name, n, size) {
  const mk = () => { const rt = new THREE.WebGLArrayRenderTarget(size, size, n, { depthBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType }), t = rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy()); return rt; };
  const A = mk(), N = mk(), T = value => ({ value }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const img = await Promise.all(Array.from({ length: n }, (_, i) => Promise.all(['a', 'n', 'r'].map(k => load(`${name}${k}${i}.webp`)))));
  img.forEach((im, i) => { [A, N].forEach((rt, p) => {
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: T(im[0]), n: T(im[1]), r: T(im[2]), e: T(0.25 / size) }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 u; uniform sampler2D a,n,r; uniform float e; vec2 two(sampler2D t,vec2 p){ p=clamp(p,.0006,.9994); return vec2(texture2D(t,vec2(p.x*.5,p.y)).r,texture2D(t,vec2(p.x*.5+.5,p.y)).r); }
      void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec2 p=u+e*vec2((i&1)==1?1.:-1.,i>1?1.:-1.); ${p ? 's+=vec4(two(n,p),two(r,p));' : 'vec4 c=texture2D(a,p); s+=vec4(pow(c.rgb,vec3(2.2)),c.a);'} } s*.25; ${p ? 'gl_FragColor=s*.25;' : 'gl_FragColor=vec4(sqrt(s.rgb*.25),s.a*.25);'} }`.replace(' s*.25; ', ' ') });
    q.material = m; if (i === n - 1) rt.texture.generateMipmaps = true; r.setRenderTarget(rt, i); r.render(sc, cam); r.setRenderTarget(null); m.dispose(); }); im.forEach(t => t.dispose()); });
  return { tMA: T(A.texture), tMN: T(N.texture) };
}
