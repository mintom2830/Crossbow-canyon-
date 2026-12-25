// The photographed ground sheets and the plant sheet, unpacked on the graphics card at start-up (made by tools/textures).
// uTexA: colour (square-rooted) + height.   uTexB: slope x, slope z, shade in the gaps.   Layers: mud, moss, litter, rock, bark.
// uLeafA: plant colour + outline.   uLeafB: plant slope x, slope z.
import * as THREE from 'three';
import { U } from './materials.js';
import mud from './tex/mud.webp'; import mudD from './tex/mud_d.webp'; import moss from './tex/moss.webp'; import mossD from './tex/moss_d.webp'; import litter from './tex/litter.webp'; import litterD from './tex/litter_d.webp'; import rock from './tex/rock.webp'; import rockD from './tex/rock_d.webp'; import bark from './tex/bark.webp'; import barkD from './tex/bark_d.webp'; import plants from './tex/plants.webp'; import plantsD from './tex/plants_d.webp';

const pic = (u8) => { const b = new Blob([u8], { type: 'image/webp' }); const slow = () => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(b); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => no(new Error('A picture could not be opened')); i.src = u; }); return window.createImageBitmap ? createImageBitmap(b).catch(slow) : slow(); };
const LAYERS = [[mud, mudD], [moss, mossD], [litter, litterD], [rock, rockD], [bark, barkD]];
export async function loadSheets(r, fil = 4) { // fil: how many looks each picture gets at shallow angles
  const all = await Promise.all([...LAYERS.flat(), plants, plantsD].map(pic)), an = Math.min(fil, r.capabilities.getMaxAnisotropy()), an2 = Math.max(1, an >> 1);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); q.frustumCulled = false; sc.add(q);
  const up = (im) => { const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const mat = (fs) => new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D a,b; varying vec2 v; const float e=.5/1024.; vec2 q(vec2 o){ return o+clamp(v,e,1.-e)*.5; } vec3 lin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); } void main(){ ' + fs + ' }', depthTest: false, depthWrite: false });
  const A = mat('gl_FragColor=vec4(sqrt(lin(texture2D(a,v).rgb)),texture2D(b,q(vec2(0.,.5))).r);'), B = mat('gl_FragColor=vec4(texture2D(b,q(vec2(0.))).r,texture2D(b,q(vec2(.5,0.))).r,texture2D(b,q(vec2(.5))).r,1.);');
  const o = { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: an }, n = LAYERS.length;
  const arr = (m, an) => { const t = new THREE.WebGLArrayRenderTarget(1024, 1024, n, o); Object.assign(t.texture, { minFilter: o.minFilter, magFilter: o.magFilter, wrapS: o.wrapS, wrapT: o.wrapT, anisotropy: an, isRenderTargetTexture: true }); for (let i = 0; i < n; i++) { t.texture.generateMipmaps = i === n - 1; m.uniforms.a.value = T[i * 2]; m.uniforms.b.value = T[i * 2 + 1]; q.material = m; r.setRenderTarget(t, i); r.render(sc, cam); } return t.texture; };
  const T = all.map(up); U.uTexA.value = arr(A, an); U.uTexB.value = arr(B, an2);
  const flat = (s, fs) => { const t = new THREE.WebGLRenderTarget(s, s, { ...o, generateMipmaps: true, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), m = mat(fs); m.uniforms.a.value = T[n * 2]; m.uniforms.b.value = T[n * 2 + 1]; q.material = m; r.setRenderTarget(t); r.render(sc, cam); m.dispose(); return t.texture; };
  U.uLeafA.value = flat(2048, 'gl_FragColor=vec4(sqrt(lin(texture2D(a,v).rgb)),texture2D(b,vec2(v.x,v.y*.66667)).r);'); U.uLeafB.value = flat(1024, 'gl_FragColor=vec4(texture2D(b,vec2(clamp(v.x,e,1.-e)*.5,.6667+v.y*.33333)).r,texture2D(b,vec2(.5+clamp(v.x,e,1.-e)*.5,.6667+v.y*.33333)).r,1.,1.);');
  r.setRenderTarget(null); for (const t of T) { t.dispose(); t.image?.close?.(); } A.dispose(); B.dispose(); q.geometry.dispose();
}
