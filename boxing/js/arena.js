// Ring, ropes, light rig, crowd and hall.  World: y = 0 is the canvas, ring centre at the origin.
import * as THREE from 'three';
import { G, patch, std } from './materials.js';
import { fuse } from './fuse.js';
export const ROPE = 3.05, POST = 3.18, FLOOR = -1.15;
const V = THREE.Vector3, C = THREE.Color;
export const FONT = '"League Gothic","Arial Narrow",sans-serif';
let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true, aniso = 8) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
const track = (g, t, x, y, s) => { let w = 0; for (const c of t) w += g.measureText(c).width + s; let p = x - (w - s) / 2; g.textAlign = 'left'; for (const c of t) { g.fillText(c, p, y); p += g.measureText(c).width + s; } g.textAlign = 'center'; };

/** k: how many dots to each unit of the drawing. Twice as fine where there is room for it, so the lettering is sharp underfoot */
function canvasTextures(k_) {
  const S = 2048, [c, g] = cv(S * k_, S * k_), m = S / 7.6; g.scale(k_, k_);
  g.fillStyle = '#cdd0cf'; g.fillRect(0, 0, S, S);
  // stretched-canvas mottling
  const [sc, s] = cv(S / 2, S / 2); s.drawImage(c, 0, 0, S / 2, S / 2); s.scale(.5, .5);
  for (let i = 0; i < 900; i++) { const x = R() * S, y = R() * S, r = 30 + R() * 150; const k = s.createRadialGradient(x, y, 0, x, y, r); const d = R() < .5; k.addColorStop(0, d ? 'rgba(110,108,104,.035)' : 'rgba(255,255,252,.05)'); k.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = k; s.fillRect(x - r, y - r, 2 * r, 2 * r); } g.drawImage(sc, 0, 0, S, S);
  // coloured corners
  const corner = (x, y, col) => { g.save(); g.translate(x, y); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, m * 1.55, 0, Math.PI * 2); g.fill(); g.restore(); };
  g.globalAlpha = .86; const o = .62 * m; corner(o, o, '#a3161d'); corner(S - o, S - o, '#173f8f'); g.globalAlpha = 1;
  // centre mark
  g.save(); g.translate(S / 2, S / 2); g.strokeStyle = '#15171b'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, m * 1.42, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, m * 1.30, 0, 7); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#a3161d'; g.font = `400 ${m * .92}px ${FONT}`; track(g, 'FINAL', 0, -m * .42, 6); g.fillStyle = '#15171b'; track(g, 'BELL', 0, m * .50, 14); g.restore();
  g.fillStyle = 'rgba(21,23,27,.82)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${m * .34}px ${FONT}`;
  for (const [a, t] of [[0, 'HARBOUR HALL'], [Math.PI / 2, 'NIGHT SHIFT GYM'], [Math.PI, 'HARBOUR HALL'], [-Math.PI / 2, 'NIGHT SHIFT GYM']]) { g.save(); g.translate(S / 2, S / 2); g.rotate(a); track(g, t, 0, m * 2.55, 7); g.restore(); }
  // scuffs, boot marks, old water stains
  for (let i = 0; i < 420; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * m * 2.9, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, l = 10 + R() * 46, b = R() * 6.28; g.strokeStyle = `rgba(52,48,46,${.03 + R() * .10})`; g.lineWidth = 1 + R() * 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * l * .6, y + Math.sin(b) * l * .5, x + Math.cos(b + .5) * l, y + Math.sin(b + .5) * l); g.stroke(); }
  for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = R() * m * 2.8, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, q = 4 + R() * 22; g.fillStyle = `rgba(${R() < .3 ? '120,30,26' : '70,72,70'},${.05 + R() * .10})`; g.beginPath(); g.ellipse(x, y, q, q * (.5 + R() * .5), R() * 3, 0, 7); g.fill(); }
  // tape seams
  g.strokeStyle = 'rgba(60,60,60,.16)'; g.lineWidth = 3; for (const x of [.335, .665]) { g.beginPath(); g.moveTo(S * x, 0); g.lineTo(S * x, S); g.stroke(); }
  // gloss (r) + height (g)
  const N = 1024, [n, h] = cv(N, N), im = h.createImageData(N, N), wr = []; for (let i = 0; i < 26; i++) wr.push([R() * 6.28, 2 + R() * 9, R() * 6.28, .3 + R()]);
  // the wrinkles are whole numbers of waves across the sheet, so every sine can come out of a table
  const M = 8192, sine = Float32Array.from({ length: M }, (_, i) => Math.sin(i / M * Math.PI * 2)), K = new Float32Array(N * N); for (const [a, f, p, s] of wr) { const cx = Math.round(Math.cos(a) * f), cy = Math.round(Math.sin(a) * f), q = s / f, bend = Int32Array.from({ length: N }, (_, i) => Math.round((Math.sin(i / N * Math.PI * 2 + p) * .8 + p) / (Math.PI * 2) * M)); for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o++) K[o] += sine[(cx * x + cy * y) * (M / N) + bend[(x * 2 + y * 3) & (N - 1)] & (M - 1)] * q; }
  const H = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = K[y * N + x]; H[y * N + x] = k * .9 + ((x & 1) ^ (y & 1) ? .05 : -.05) + (R() - .5) * .09; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = H[y * N + (x + 1) % N] - H[i], dy = H[((y + 1) % N) * N + x] - H[i]; im.data[i * 4] = 128 + dx * 300; im.data[i * 4 + 1] = 128 + dy * 300; im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = 255; } h.putImageData(im, 0, 0);
  return [tex(c, true, 16), tex(n, false, 8)];
}
function bannerTex(text, bg, fg, w = 2048, h = 256, rep = 3) {
  const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${h * .56}px ${FONT}`; const a = Array.isArray(text) ? text : [text];
  for (let i = 0; i < rep; i++) track(g, a[i % a.length], w * (i + .5) / rep, h * .53, h * .05); return tex(c);
}

export class Arena {
  constructor(scene, crowdTex, fine = 1) {
    this.fine = fine; this.scene = scene; this.excite = .12; this.flash = 0; this.group = new THREE.Group(); scene.add(this.group); this.ropes = []; this.lit = []; this.crowdLevel = .12;
    this.ring(); this.rig(); this.hall(crowdTex); this.lights();
    for (const c of this.corners) fuse(c.g); const own = new Set(); for (const c of this.corners) c.g.traverse(o => own.add(o)); fuse(this.group, o => own.has(o));
    this.canvas.renderOrder = -5; this.group.traverse(o => { if (o.isMesh && !o.renderOrder && !own.has(o) && !o.material.transparent && !o.castShadow) o.renderOrder = 4; }); this.crowd.renderOrder = 5;   // the hall behind last: most of it is hidden
  }
  add(geo, mat, x = 0, y = 0, z = 0, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false; (o.to || this.group).add(m); return m; }

  ring() {
    const [map, nrm] = canvasTextures(this.fine); nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.repeat.set(3, 3);
    this.mat = patch(new THREE.MeshStandardMaterial({ map, color: 0xc3c8ce, normalMap: nrm, normalScale: new THREE.Vector2(.55, .55), roughness: .72 }), {
      key: 'canvas', self: -2,
      rough: 'vec3 al_=diffuseColor.rgb; float ink_=1.-smoothstep(.25,.6,dot(al_,vec3(.33))); roughnessFactor=mix(.74,.40,ink_);',
      after: `if(uMirrorOn>.5&&uStage>4.5){ vec3 q_=cameraPosition+(-vViewPosition)*mat3(viewMatrix); vec3 nw_=inverseTransformDirection(normal,viewMatrix); vec4 m_=uMirrorM*vec4(q_.x,0.,q_.z,1.); vec2 uv_=m_.xy/m_.w+nw_.xz*.045; vec3 s_=vec3(0.); float a_=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.28;
          for(int i=0;i<10;i++){ float r=sqrt((float(i)+.5)/10.)*.017, t=float(i)*2.4+a_; s_+=min(texture2D(uMirror,uv_+vec2(cos(t)*.6,sin(t)*1.7)*r).rgb,vec3(5.)); }
          float nv_=saturate(dot(geometryNormal,geometryViewDir)); float fr_=.045+.80*pow(1.-nv_,3.4); reflectedLight.indirectSpecular+=s_/10.*fr_*mix(.65,1.7,ink_); }`,
    });
    this.canvas = this.add(new THREE.PlaneGeometry(7.6, 7.6).rotateX(-Math.PI / 2), this.mat);
    // apron
    const edge = std({ color: 0x15171b, roughness: .55 }); this.add(new THREE.BoxGeometry(7.66, .09, 7.66), edge, 0, -.052, 0);
    const skirt = std({ map: bannerTex(['FINAL BELL', 'HARBOUR HALL', 'FINAL BELL'], '#0d0f13', '#e9e7e1', 2048, 256, 3), roughness: .6 });
    this.led = std({ color: 0, emissiveMap: bannerTex(['CHAMPIONSHIP BOXING', 'LIVE FROM HARBOUR HALL', 'THREE MINUTES · ONE CHANCE'], '#1a0305', '#ff4a3a', 4096, 128, 3), emissive: 0xffffff, emissiveIntensity: 3.4, roughness: .3 }); this.led.emissiveMap.wrapS = THREE.RepeatWrapping;
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.rotation.y = i * Math.PI / 2; this.group.add(g); this.add(new THREE.PlaneGeometry(7.62, .80), skirt, 0, -.50, 3.81, { to: g }); this.add(new THREE.PlaneGeometry(7.62, .22), this.led, 0, -1.02, 3.82, { to: g }); }
    // ropes: skinned by a push uniform so they bulge when somebody leans on them
    this.push = { value: [new THREE.Vector4(), new THREE.Vector4()] };
    const cols = ['#b3161c', '#e9e7e2', '#e9e7e2', '#173f8f'], hs = [.42, .76, 1.08, 1.38];
    for (let s = 0; s < 4; s++) {
      const fade = { value: 1 }, grp = new THREE.Group(); grp.rotation.y = s * Math.PI / 2; this.group.add(grp);
      const nx = Math.sin(s * Math.PI / 2), nz = Math.cos(s * Math.PI / 2); this.ropes.push({ fade, n: new V(nx, 0, nz) });
      const mk = (col, rough) => patch(new THREE.MeshStandardMaterial({ color: col, roughness: rough }), {
        key: 'rope', uniforms: { uFade: fade, uPush: this.push, uN: { value: new V(nx, 0, nz) } },
        vertPars: 'uniform vec4 uPush[2]; uniform vec3 uN; uniform float uTime;',
        vert: `{ vec3 w=(modelMatrix*vec4(transformed,1.)).xyz; float t=clamp(1.-abs(position.x)/${POST.toFixed(2)},0.,1.); transformed.y-=.022*(1.-pow(1.-t,2.)); for(int i=0;i<2;i++){ float al=dot(uPush[i].xyz-w,vec3(uN.z,0.,-uN.x)); float k=exp(-al*al*2.2)*uPush[i].w*step(.3,dot(normalize(uPush[i].xyz+1e-4),uN))*smoothstep(0.,.25,t); transformed.z+=k*exp(-pow(w.y-1.05,2.)*2.); } }`,
        fragPars: 'uniform float uFade;', color: 'if(uFade<.995){ float d=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); if(d>uFade) discard; }',
        rough: 'roughnessFactor*=1.;' });
      hs.forEach((h, k) => { const g = new THREE.CylinderGeometry(.021, .021, POST * 2, 10, 48).rotateZ(Math.PI / 2); const m = this.add(g, mk(cols[k], .38), 0, h, ROPE, { to: grp, cast: true }); m.frustumCulled = false; });
      for (const x of [-1.0, 1.0]) { const m = this.add(new THREE.BoxGeometry(.035, 1.02, .012, 1, 8, 1), mk('#dedcd6', .7), x, .90, ROPE, { to: grp, cast: true }); m.frustumCulled = false; }
      // post, turnbuckles, corner pad
      const steel = this.steel ??= std({ color: 0x9aa0a8, metalness: 1, roughness: .28 }), a = new THREE.Group(); a.position.set(POST + .10, 0, POST + .10); grp.add(a); { const an = s * Math.PI / 2, q = POST + .10; (this.corners ??= []).push({ g: a, wx: new V(q * Math.cos(an) + q * Math.sin(an), 0, -q * Math.sin(an) + q * Math.cos(an)) }); }
      this.add(new THREE.CylinderGeometry(.055, .055, 1.62, 20), steel, 0, .72, 0, { to: a, cast: true }); this.add(new THREE.SphereGeometry(.07, 20, 14), steel, 0, 1.55, 0, { to: a, cast: true });
      const pad = std({ color: ['#8d1218', '#dcdad4', '#143a86', '#dcdad4'][s], roughness: .42 });
      const shape = new THREE.Shape(); const rr = (w, h, r) => { shape.moveTo(-w + r, -h); shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r); shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h); shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r); shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h); }; rr(.11, .57, .05);
      const p = this.add(new THREE.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 5, curveSegments: 6 }), pad, -.16, .90, -.16, { to: a, cast: true }); p.rotation.y = Math.PI / 4 + Math.PI;
      hs.forEach(h => { const t = this.add(new THREE.CylinderGeometry(.016, .016, .20, 8), steel, -.10, h, -.10, { to: a }); t.rotation.set(Math.PI / 2, 0, Math.PI / 4, 'YXZ'); t.rotation.y = Math.PI / 4; });
    }
    this.pads = true;
    // steps
    for (const s of [1, -1]) { const st = std({ color: 0x22252a, roughness: .5, metalness: .3 }); for (let i = 0; i < 4; i++) this.add(new THREE.BoxGeometry(1.0, .06, .3), st, s * 3.2, -.25 - i * .25, s * (4.0 + i * .3)); }
  }

  rig() {
    const steel = std({ color: 0x3a3d42, metalness: .9, roughness: .45 }), H = 6.4, g = new THREE.Group(); this.group.add(g); this.truss = g;
    const bar = new THREE.CylinderGeometry(.035, .035, 1, 6), im = new THREE.InstancedMesh(bar, steel, 900); let n = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V(0, 1, 0);
    const seg = (a, b) => { const d = b.clone().sub(a), l = d.length(); m.compose(a.clone().add(b).multiplyScalar(.5), q.setFromUnitVectors(up, d.normalize()), new V(1, l, 1)); if (n < 900) im.setMatrixAt(n++, m); };
    const beam = (a, b) => { const d = b.clone().sub(a), l = d.length(); d.normalize(); const s = new V(-d.z, 0, d.x).multiplyScalar(.22), u = new V(0, .22, 0), c = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => s.clone().multiplyScalar(i).addScaledVector(u, j)); c.forEach(o => seg(a.clone().add(o), b.clone().add(o))); const k = Math.round(l / .9); for (let i = 0; i < k; i++) { const p = a.clone().addScaledVector(d, i * l / k), r = a.clone().addScaledVector(d, (i + 1) * l / k); seg(p.clone().add(c[0]), r.clone().add(c[1])); seg(p.clone().add(c[2]), r.clone().add(c[3])); seg(p.clone().add(c[0]), r.clone().add(c[2])); } };
    const T = 4.1; for (const s of [-1, 1]) { beam(new V(-T, H, s * T), new V(T, H, s * T)); beam(new V(s * T, H, -T), new V(s * T, H, T)); beam(new V(-T, H, s * 1.5), new V(T, H, s * 1.5)); beam(new V(-T, H, s * T), new V(-9, H + 2.5, s * 9)); beam(new V(T, H, s * T), new V(9, H + 2.5, s * 9)); }
    im.count = n; im.frustumCulled = false; g.add(im);
    // fixtures: cans with HDR lenses; these are what you see reflected in gloves, skin and canvas
    const pos = []; for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) pos.push([i * 1.2, s * T], [s * T, i * 1.2]); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) pos.push([i * 1.4, s * 1.5]);
    const can = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .22, .42, 18, 1, true), std({ color: 0x101114, roughness: .5, side: THREE.DoubleSide }), pos.length);
    this.lens = new THREE.MeshBasicMaterial({ color: new C(46, 43, 39), toneMapped: false }); const lens = new THREE.InstancedMesh(new THREE.CircleGeometry(.185, 20).rotateX(Math.PI / 2), this.lens, pos.length);
    pos.forEach(([x, z], i) => { const p = new V(x, H - .42, z), d = p.clone().multiplyScalar(-1).setY(-H + 1).normalize(); q.setFromUnitVectors(new V(0, -1, 0), d); m.compose(p, q, new V(1, 1, 1)); can.setMatrixAt(i, m); m.compose(p.clone().addScaledVector(d, .212), q, new V(1, 1, 1)); lens.setMatrixAt(i, m); });
    can.frustumCulled = lens.frustumCulled = false; g.add(can, lens); lens.layers.enable(1);
    // soft boxes in the centre of the grid
    this.softMat = new THREE.MeshBasicMaterial({ color: new C(15, 14.6, 14), toneMapped: false }); for (const [x, z] of [[-1.35, 0], [1.35, 0]]) { const s = this.add(new THREE.PlaneGeometry(1.9, 2.2).rotateX(Math.PI / 2), this.softMat, x, H - .5, z, { recv: false }); s.layers.enable(1); }
  }

  hall(crowdTex) {
    const floor = std({ color: 0x0c0d10, roughness: .22, metalness: .1 }); this.add(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), floor, 0, FLOOR, 0);
    const riser = std({ color: 0x0a0b0d, roughness: .9 }); const rows = 15;
    for (let r = 0; r < rows; r++) if (r > 2) { const d = 6.6 + r * .92; for (let s = 0; s < 4; s++) { const g = new THREE.Group(); g.rotation.y = s * Math.PI / 2; this.group.add(g); this.add(new THREE.BoxGeometry(2 * d + 2, .42 * (r - 2), .92), riser, 0, FLOOR + .21 * (r - 2), d, { to: g }); } }
    const P = [], W = 1.23, Hh = 1.845; for (let r = 0; r < rows; r++) { const d = 6.6 + r * .92, y = FLOOR + Math.max(0, r - 2) * .42; for (let s = 0; s < 4; s++) { const n = Math.floor((2 * d) / .66); for (let i = 0; i < n; i++) { if (R() < .05) continue; const x = (i - (n - 1) / 2) * .66 + (R() - .5) * .16; if (r < 3 && s % 2 === 0 && Math.abs(x) < .9) continue; const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), z = d + (R() - .5) * .14; P.push([x * ca + z * sa, y, -x * sa + z * ca, R(), Math.floor(R() * 12), r]); } } }
    const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(W, Hh); q.translate(0, Hh / 2 + .42, 0); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
    geo.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P.flatMap(p => p.slice(0, 4))), 4)); geo.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(P.flatMap(p => [p[4], p[5]])), 2)); geo.instanceCount = P.length;
    crowdTex.colorSpace = THREE.SRGBColorSpace; crowdTex.generateMipmaps = true; crowdTex.minFilter = THREE.LinearMipmapLinearFilter;
    this.crowdU = { uMap: { value: crowdTex }, uTime: G.uTime, uEx: { value: .1 }, uStage: G.uStage, uFl: { value: new Float32Array(18).fill(-99) }, uAmb: { value: 1 } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.crowdU, side: THREE.DoubleSide, vertexShader: `
      attribute vec4 aP; attribute vec2 aK; uniform float uTime,uEx; varying vec2 vUv,vCell; varying vec3 vL; varying float vS; uniform float uFl[18];
      float h(float x){ return fract(sin(x*91.17)*4375.5); }
      void main(){ float s=aP.w, beat=floor(uTime*(1.1+s*.9)+s*20.), up=step(h(beat+s*77.),uEx*1.25-.05*s);
        vec3 c=aP.xyz; vec2 toC=normalize(cameraPosition.xz-c.xz), f=normalize(mix(normalize(-c.xz),toC,.7)); vec3 rx=vec3(f.y,0.,-f.x);
        float bob=abs(sin(uTime*(5.+s*3.)+s*40.))*.09*uEx*(.3+up)+sin(uTime*(.7+s)+s*30.)*.012, sway=sin(uTime*(.9+s*.8)+s*50.)*.025;
        vec3 p=c+rx*(position.x*(s>.5?1.:-1.)+sway*position.y)+vec3(0.,position.y+bob,0.);
        vCell=vec2(mod(aK.x*2.,8.)+up,floor(aK.x/4.)); vUv=uv; vS=s;
        float d=length(c.xz), front=1./(1.+pow(max(d-6.,0.)*.16,2.)); vL=mix(vec3(.10,.13,.22),vec3(.62,.58,.54),front)*(.7+.5*s);
        for(int i=0;i<6;i++){ vec3 q=vec3(uFl[i*3],uFl[i*3+1],uFl[i*3+2]); if(q.y>-50.) vL+=vec3(.9,.95,1.1)*1.6/(1.+dot(q-c,q-c)*1.4); }
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `
      uniform sampler2D uMap; uniform float uStage,uAmb; varying vec2 vUv,vCell; varying vec3 vL; varying float vS;
      void main(){ vec2 uv=vec2((vCell.x+vUv.x)/8.,1.-(vCell.y+1.-vUv.y)/3.); vec4 t=texture2D(uMap,uv,-.6); if(t.a<.45) discard; vec3 c=t.rgb/max(t.a,.3)*mix(vec3(1.),vec3(.8+.4*fract(vS*7.),.8+.4*fract(vS*13.),.8+.4*fract(vS*29.)),.6);
        if(uStage<1.5) c=vec3(.42); gl_FragColor=vec4(c*vL*.62*uAmb,1.); }` });
    this.crowd = new THREE.Mesh(geo, mat); this.crowd.frustumCulled = false; this.group.add(this.crowd); this.seats = P;
    // press photographers' flashes + phone lights
    const N = 260, fp = new Float32Array(N * 3), fs = new Float32Array(N); for (let i = 0; i < N; i++) { const p = P[Math.floor(R() * P.length)]; fp.set([p[0] * .985, p[1] + 1.35 + R() * .4, p[2] * .985], i * 3); fs[i] = R(); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('s', new THREE.BufferAttribute(fs, 1));
    this.flU = { uTime: G.uTime, uEx: this.crowdU.uEx, uH: G.uRes }; const fl = new THREE.Points(fg, new THREE.ShaderMaterial({ uniforms: this.flU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float s; uniform float uTime,uEx; uniform vec2 uH; varying float vI; float h(float x){return fract(sin(x*127.1)*43758.5);} void main(){ float k=floor(uTime*9.+s*50.), on=step(1.-.0035-uEx*.030,h(k*.37+s*311.)); float ph=step(.93,s)*.35; vI=on*fract(1.-fract(uTime*9.+s*50.))*7.+ph; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=vI>.01?uH.y*(on>.5?.38:.05)/-m.z:0.; gl_Position=projectionMatrix*m; }`, fragmentShader: `varying float vI; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.||vI<.01) discard; float c=exp(-d*d*18.)+.12*exp(-d*3.5); gl_FragColor=vec4(vec3(.82,.90,1.)*c*vI,1.); }` })); fl.frustumCulled = false; this.group.add(fl);
    // hall shell, fascia LED ribbon, big screens
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 22, 40, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uStage: G.uStage }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float h=clamp((p.y+11.)/22.,0.,1.); float a=atan(p.z,p.x); float rib=smoothstep(.96,1.,sin(a*34.))*.012; gl_FragColor=vec4(mix(vec3(.010,.013,.022),vec3(.0015,.002,.004),h)+rib*vec3(.5,.6,1.)*(1.-h),1.); }' })); shell.position.y = 8; this.group.add(shell);
    this.ribbon = new THREE.MeshBasicMaterial({ map: bannerTex(['FINAL BELL', 'HARBOUR HALL', 'FIGHT NIGHT', 'FINAL BELL', 'HARBOUR HALL'], '#120204', '#e8372b', 4096, 128, 5), toneMapped: false }); this.ribbon.color.setScalar(3.2); this.ribbon.map.wrapS = THREE.RepeatWrapping;
    for (let s = 0; s < 4; s++) { const g = new THREE.Group(); g.rotation.y = s * Math.PI / 2; this.group.add(g); const m = this.add(new THREE.PlaneGeometry(34, .8), this.ribbon, 0, 6.5, -21.5, { to: g, recv: false }); m.rotation.x = .06; }
    const [sc, sg] = cv(1024, 512); this.sc = sc; this.sg = sg; this.screenTex = tex(sc); this.screenMat = new THREE.MeshBasicMaterial({ map: this.screenTex, toneMapped: false }); this.screenMat.color.setScalar(2.6);
    for (const [x, z, a] of [[0, -19, 0], [19, 0, -Math.PI / 2], [-19, 0, Math.PI / 2], [0, 19, Math.PI]]) { const m = this.add(new THREE.PlaneGeometry(8.4, 4.2), this.screenMat, x, 9.4, z, { recv: false }); m.rotation.y = a; m.rotation.order = 'YXZ'; m.rotation.x = .14; }
    this.screen('FINAL BELL', '', '');
  }
  screen(a, b, c) {
    const g = this.sg, W = 1024, H = 512; g.fillStyle = '#0a0b0e'; g.fillRect(0, 0, W, H); g.fillStyle = '#a3161d'; g.fillRect(0, 0, W / 2, 26); g.fillStyle = '#173f8f'; g.fillRect(W / 2, 0, W / 2, 26);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2efe8'; if (!b) { g.font = `400 190px ${FONT}`; track(g, a, W / 2, H * .53, 6); } else { g.font = `400 250px ${FONT}`; g.fillText(b, W / 2, H * .55); g.font = `400 58px ${FONT}`; g.fillText(a, W / 2, H * .18); g.fillStyle = '#b9bcc4'; g.fillText(c, W / 2, H * .90); } this.screenTex.needsUpdate = true;
  }

  lights() {
    const spot = (col, I, x, y, z, ang, size, cast) => { const l = new THREE.SpotLight(col, I, 0, ang, .62, 1.6); l.position.set(x, y, z); l.target.position.set(0, .4, 0); l.layers.enable(1); this.scene.add(l, l.target); if (cast) { l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.camera.near = 2.5; l.shadow.camera.far = 13; l.shadow.bias = -.0014; l.shadow.normalBias = .024; l.shadow.radius = 11; } return l; };
    this.key = spot(0xfff2e2, 262, 1.2, 6.8, 2.0, .74, 2048, true);
    this.fill = spot(0xdfe9ff, 96, -3.0, 6.2, -1.9, .74, 1536, true);
    this.rimA = spot(0xbcd3ff, 34, 4.0, 5.4, -4.6, .72, 0, false); this.rimB = spot(0xffd9b0, 16, -4.6, 5.0, 4.4, .72, 0, false);
    this.base = [262, 96, 34, 16];
    G.uFloorE.value.set(1.0, .96, .90).multiplyScalar(4.4); G.uKey.value.set(1, .96, .9);
  }
  set dim(k) { [this.key, this.fill, this.rimA, this.rimB].forEach((l, i) => l.intensity = this.base[i] * k); G.uFloorE.value.set(1.0, .96, .90).multiplyScalar(4.4 * k); }

  update(dt, cam, excite, snap) {
    this.crowdLevel += (excite - this.crowdLevel) * Math.min(1, dt * (excite > this.crowdLevel ? 5 : .8)); this.crowdU.uEx.value = this.crowdLevel;
    this.led.emissiveMap.offset.x += dt * .02; this.ribbon.map.offset.x -= dt * .015;
    // ropes between the lens and the fighters fade out of the way
    for (const r of this.ropes) { const out = cam.position.dot(r.n) - ROPE; const t = out > -.25 ? 0 : 1; r.fade.value += (t - r.fade.value) * (snap ? 1 : Math.min(1, dt * 9)); if (r.fade.value < .02) r.fade.value = 0; }
    // a corner post standing between the lens and the ring gets out of the shot
    const cx = cam.position.x, cz = cam.position.z, cl = Math.hypot(cx, cz) || 1; for (const a of this.corners) { const px = a.wx.x, pz = a.wx.z, along = (px * cx + pz * cz) / cl, off = Math.abs(px * cz - pz * cx) / cl; a.g.visible = !(along > 1.5 && along < cl + .4 && off < 2.6 && cl > 3.4) ; }
  }
}
