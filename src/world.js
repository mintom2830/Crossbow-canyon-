// Ground, sky, water, sun and grass; every colour slides from zone to zone as you walk.
import * as T from 'three';
import { ZONES, ZL, NZ } from './data.js';
import { SHOPS, STAND, MUTB } from './market.js';
import { X0, X1, Z0, Z1, W, D, LOOKS, height, heightTex, paletteTex, noiseTex, zmix, PATH_GLSL, PLOTS, PLOT, STALL } from './land.js';
import { U, patch, FOG } from './mats.js';
import { col } from './geo.js';
import { lerp, clamp, rng } from './util.js';
const { pal, flc } = paletteTex(), hTex = heightTex(), nTex = noiseTex(); U.uNoise.value = nTex;
const G = { uPal: { value: pal }, uFlc: { value: flc }, uH: { value: hTex } };
/** trodden ground round the stalls: middle and half sizes */
const APRON = [...Object.values(SHOPS).map((s) => [s.x * 0.84, s.z, 4.9, 3.5]), [STAND.x + 0.4, STAND.z + 0.1, 3.5, 2.9], [MUTB.x - 1, MUTB.z, 3.2, 2.7], [-9.4, 3.4, 4.6, 3.3]];
const LOOK_GLSL = `uniform sampler2D uPal; uniform sampler2D uFlc; ${PATH_GLSL}
struct Zn{ int a; int b; float t; };
Zn zoneOf(float z, float wob){ float f=clamp(-z/${ZL}.+1.+wob,0.,${NZ}.999); float k=floor(f); Zn r; r.a=int(k); r.b=min(r.a+1,${LOOKS.length - 1}); r.t=smoothstep(.88,1.,f-k); return r; }
vec4 pal(int row, Zn q){ return mix(texelFetch(uPal,ivec2(q.a,row),0),texelFetch(uPal,ivec2(q.b,row),0),q.t); }
float plotMask(vec2 p){ if(p.y<1.) return 0.; float m=0.; ${[...new Set(PLOTS.map((p) => p.z))].map((z) => `m=max(m,step(abs(abs(p.x)-21.5),${PLOT.toFixed(2)})*step(abs(p.y-${z}.),${PLOT.toFixed(2)}));`).join('')} m=max(m,step(length((p-vec2(${(STALL.x - 2).toFixed(2)},${STALL.z}.))*vec2(.262,.178)),1.)); return m; }
vec3 groundCol(vec2 p, vec4 n1, vec4 n2, out float path, out Zn q){ q=zoneOf(p.y,(n2.r-.5)*.16); vec3 A=pal(0,q).rgb,B=pal(1,q).rgb; float g=smoothstep(.34,.66,n1.r*.62+n2.g*.42); vec3 c=mix(A,B,g);
  float w=p.y>0.?mix(5.2,3.,smoothstep(8.,0.,p.y)):2.9; float d=abs(p.x-pathX(p.y))+(n2.r-.5)*2.4+(n2.b-.5)*.35; path=1.-smoothstep(w-.35,w+.25,d); path=max(path,(1.-smoothstep(7.5,8.2,length(p-vec2(0.,82.))+(n2.r-.5)*2.))); if(p.y>0.){ ${APRON.map(([x, z, a, b]) => `path=max(path,1.-smoothstep(.86,1.02,length((p-vec2(${x.toFixed(2)},${z.toFixed(2)}))*vec2(${(1 / a).toFixed(4)},${(1 / b).toFixed(4)}))+(n2.r-.5)*.3));`).join(' ')} }
  return c; }
`;
function ground(scene) {
  const m = new T.MeshStandardMaterial({ roughness: 0.93, metalness: 0, envMapIntensity: 0.12 });
  patch(m, { key: 'ground', rim: 0.1, uniforms: G, fragHead: LOOK_GLSL, frag: `
    vec2 p=vW.xz; vec4 n1=texture2D(uNoise,p*.013), n2=texture2D(uNoise,p*.07), n3=texture2D(uNoise,p*.45); float path; Zn q; vec3 c=groundCol(p,n1,n2,path,q);
    vec4 par=pal(4,q); c*=.86+.26*n3.g; vec3 pc=pal(2,q).rgb; float peb=smoothstep(.6,.72,n3.r)*.5; vec3 pth=pc*(.8+.3*n2.g+.14*n3.b)+peb*.08; float rim=path*(1.-path)*4.; c=mix(c,pth,path); c*=1.-.28*rim;
    vec3 gn=normalize(vWN); float st=1.-smoothstep(.62,.84,gn.y); vec3 rk=pal(3,q).rgb*(.62+.5*n2.g+.25*texture2D(uNoise,vec2(p.x+p.y,vW.y*3.)*.05).g); c=mix(c,rk,st);
    float wet=par.w*(1.-smoothstep(-2.1,-1.1,vW.y)); c*=1.-.35*wet;
    vec4 ve=pal(5,q); float vr=pow(n1.a,14.)*.6+pow(texture2D(uNoise,p*.031).a,22.); addE+=ve.rgb*ve.a*vr*(1.-path*.7)*(1.6+.5*sin(uTime*1.3+p.x*.2))*smoothstep(3.,-1.,vW.y);
    diffuseColor.rgb=c; snowK=1.-path*.55; ` });
  const o = m.onBeforeCompile; m.onBeforeCompile = (s) => { o(s); s.vertexShader = s.vertexShader.replace('varying vec3 vW;', 'varying vec3 vW; varying vec3 vWN;').replace('#include <project_vertex>', 'vWN=normal;\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vW;', 'varying vec3 vW; varying vec3 vWN;'); };
  const xs = []; for (let x = X0; x < -44; x += 4) xs.push(x); for (let x = -44; x <= 44; x++) xs.push(x); for (let x = 48; x <= X1; x += 4) xs.push(x);
  const e = 0.75, chunks = [];
  for (let z0 = Z0; z0 < Z1; z0 += ZL) {
    const z1 = Math.min(Z1, z0 + ZL), nz = Math.round(z1 - z0), P = [], N = [], I = [];
    for (let j = 0; j <= nz; j++) for (const x of xs) { const z = z0 + j, h = height(x, z), nx = height(x - e, z) - height(x + e, z), nzz = height(x, z - e) - height(x, z + e), l = Math.hypot(nx, 2 * e, nzz); P.push(x, h, z); N.push(nx / l, (2 * e) / l, nzz / l); }
    const w = xs.length; for (let j = 0; j < nz; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
    const k = new T.Mesh(g, m); k.receiveShadow = true; scene.add(k); chunks.push(k);
  }
  return chunks;
}
function sky(scene) {
  const u = { uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uStar: { value: 0 }, uCl: { value: 1 }, ...Object.fromEntries(['uTime', 'uNoise', 'uFogCol', 'uSunCol', 'uSunDir', 'uFlash', 'uFogSun'].map((k) => [k, U[k]])) };
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 uTop,uHor,uFogCol,uSunCol,uSunDir,uFogSun; uniform float uTime,uStar,uCl,uFlash; uniform sampler2D uNoise;
    float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5453); }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.75,y),.62)); c=mix(uFogCol,c,smoothstep(-.01,.16,v.y));
      float s=max(dot(v,uSunDir),0.); c+=uSunCol*(smoothstep(.9985,.9992,s)*3.*(1.-uStar*.6)+pow(s,90.)*.35+pow(s,9.)*.13);
      if(uStar>0.){ vec3 g=floor(v*190.); float r=h(g); float tw=.6+.4*sin(uTime*2.+r*90.); c+=vec3(.9,.93,1.)*smoothstep(.9972,1.,r)*tw*uStar*2.2*smoothstep(.05,.3,v.y); vec2 mw=v.xz/(abs(v.y)+.5); float neb=texture2D(uNoise,mw*.22+.3).r*texture2D(uNoise,mw*.5).g; c+=(vec3(.55,.25,.9)*neb+vec3(.1,.45,.8)*neb*neb*1.5)*uStar*.8*smoothstep(0.,.4,v.y); }
      if(v.y>.02){ vec2 p=v.xz/(v.y+.18); float n=texture2D(uNoise,p*.055+vec2(uTime*.0011,0.)).r*.65+texture2D(uNoise,p*.17+vec2(uTime*.002,.4)).g*.35; float k=smoothstep(.52,.6,n), l=smoothstep(.5,.72,texture2D(uNoise,(p+uSunDir.xz*.5)*.055+vec2(uTime*.0011,0.)).r*.65+texture2D(uNoise,p*.17+vec2(uTime*.002,.4)).g*.35); vec3 cc=mix(mix(vec3(1.),uFogSun,.35),mix(uHor,uTop,.25)*.95,l*.75); c=mix(c,cc*mix(1.,.3,uStar),k*uCl*smoothstep(.02,.2,v.y)*.9); }
      c+=uFlash*vec3(.7,.8,1.); gl_FragColor=vec4(c,1.); }` });
  const s = new T.Mesh(new T.SphereGeometry(1, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s); return { mesh: s, u };
}
function water(scene) {
  const all = [];
  ZONES.forEach((L, i) => {
    if (!L.water) return; const u = { uA: { value: new T.Color(L.water[0]) }, uB: { value: new T.Color(L.water[1]) }, uK: { value: L.lava ? 1 : L.space ? 2 : L.clouds ? 3 : 0 }, uH: G.uH, ...U };
    const m = new T.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `varying vec3 w; uniform vec3 uA,uB,uSunCol; uniform float uK,uTime; uniform sampler2D uNoise,uH; ${FOG}
      void main(){ vec2 p=w.xz; float n=texture2D(uNoise,p*.03+uTime*vec2(.006,.004)).r, m=texture2D(uNoise,p*.05-uTime*vec2(.005,.007)).g; float hh=texture2D(uH,(p-vec2(${X0}.,${Z0}.)+.5)/vec2(${W}.,${D}.)).r; float dep=w.y-hh; vec3 v=normalize(cameraPosition-w); vec3 N=normalize(vec3((n-.5)*1.1,1.,(m-.5)*1.1)); float fr=pow(1.-max(dot(N,v),0.),3.);
        vec3 c; float a;
        if(uK<.5){ c=mix(uB,uA,clamp(dep*.32,0.,1.)); float ca=pow(1.-abs(n-m)*2.2,14.); c+=ca*.16; float fo=smoothstep(.55,.1,dep+sin(uTime*1.1+p.y*.25+n*6.)*.22); c=mix(c,vec3(1.),fo*smoothstep(.32,.55,n+.12)*.9); c=mix(c,uFogCol,fr*.55); c+=uSunCol*pow(max(dot(reflect(-uSunDir,N),v),0.),120.)*1.4; a=clamp(dep*2.2,0.,1.)*.9; }
        else if(uK<1.5){ float r=abs(n-m); c=mix(uB*2.6,uA*1.1,smoothstep(0.,.13,r)); c=mix(c,vec3(.09,.03,.03),smoothstep(.1,.24,r)*.88); c+=uB*smoothstep(.9,.0,dep)*1.1; a=1.; }
        else if(uK>2.5){ float b=texture2D(uNoise,p*.018+uTime*vec2(.0012,.0006)).r*.6+n*.4; c=mix(uA,uB,smoothstep(.32,.62,b)); c+=uSunCol*.10*smoothstep(.5,.75,b+m*.2); a=smoothstep(0.,.9,dep+(b-.5)*1.6); }
        else { c=mix(uA,uB,smoothstep(.35,.75,n*m*2.2)); float s=fract(sin(dot(floor(p*2.2),vec2(12.98,78.2)))*43758.5); c+=step(.994,s)*vec3(1.6)*(.5+.5*sin(uTime*2.+s*900.)); a=.96; }
        gl_FragColor=vec4(applyFog(c,w,cameraPosition),a); }` });
    const zc = -(i + 0.5) * ZL, s = new T.Mesh(new T.PlaneGeometry(X1 - X0 + 160, ZL + 6).rotateX(-Math.PI / 2), m); s.position.set(0, L.space ? -5.5 : L.lava ? -2.3 : L.clouds ? -1.5 : -1.7, zc); s.renderOrder = 2; scene.add(s); all.push(s);
  }); return all;
}
/** grass and flowers live in a square that wraps around the camera's focus */
function grass(scene, count, span) {
  const mk = (geo, n, flower) => {
    const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const r = rng(flower ? 9 : 4), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([r(), r(), r(), r()], i * 4); g.setAttribute('seed', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.9, envMapIntensity: 0.1 }), span_ = { value: span };
    patch(m, { key: flower ? 'flower' : 'grass', rim: 0.08, uniforms: { ...G, uSpan: span_ } });
    m.onBeforeCompile = ((o) => (s) => {
      o(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 seed; uniform float uSpan; uniform vec3 uFocus; uniform sampler2D uNoise; uniform sampler2D uH; uniform vec4 uPush[6]; varying vec3 vC; varying float vTip; varying float vGl; ${LOOK_GLSL}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
        .replace('#include <begin_vertex>', `vec2 q0=(seed.xy-.5)*uSpan; vec2 gp=q0+uSpan*floor((uFocus.xz-q0)/uSpan+.5); float dc=length(gp-uFocus.xz)/(uSpan*.5);
          vec4 n1=textureLod(uNoise,gp*.013,0.), n2=textureLod(uNoise,gp*.07,0.); float path; Zn zq; vec3 gc=groundCol(gp,n1,n2,path,zq); vec4 par=pal(4,zq);
          float hh=textureLod(uH,(gp-vec2(${X0}.,${Z0}.)+.5)/vec2(${W}.,${D}.),0.).r; float hx=textureLod(uH,(gp+vec2(1.2,0.)-vec2(${X0}.,${Z0}.)+.5)/vec2(${W}.,${D}.),0.).r; float slope=abs(hx-hh);
          float keep=(1.-smoothstep(.05,.5,path))*(1.-plotMask(gp))*(1.-smoothstep(.75,1.,dc))*(1.-smoothstep(.7,1.3,slope)); keep*=par.w>.5?smoothstep(-1.2,-.4,hh):smoothstep(-3.,-1.,hh);
          ${flower ? 'keep*=step(seed.z,par.y*smoothstep(.35,.62,n2.r)*1.3); float sc=(.7+.6*seed.w)*keep;' : 'float sc=keep*(.55+.75*n2.g)*(.6+.8*seed.z);'}
          float an=seed.w*6.283; vec3 tp=position; ${flower ? 'tp*=sc; tp.y+=max(par.x*.55,.1)*keep*step(.5,vUp);' : 'tp.y*=sc*par.x*1.55; tp.xz*=(.6+.5*seed.z)*step(.01,sc)*(par.x<.15?.6:1.);'}
          tp.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*tp.xz; float k=clamp(tp.y/max(par.x*1.2,.1),0.,1.4); float wv=sin(uTime*1.7+gp.x*.33+gp.y*.27)*.6+sin(uTime*4.1+gp.x*.9+seed.w*9.)*.25; tp.x+=k*k*(wv*.16+(seed.z-.5)*.3)*uWind*par.x*2.; tp.z+=k*k*(wv*.09+(seed.w-.5)*.25)*par.x*2.;
          for(int i=0;i<6;i++){ vec2 dv=gp-uPush[i].xz; float l=length(dv); float f=(1.-smoothstep(.15,uPush[i].w,l))*step(abs(hh-uPush[i].y),2.); tp.xz+=dv/max(l,.05)*f*k*.42; tp.y*=1.-f*.55; }
          vec3 transformed=vec3(gp.x,hh-.03,gp.y)+tp; vAux=vec3(0.,.5,0.); vTip=k; ${flower ? 'vec4 fa=mix(texelFetch(uFlc,ivec2(zq.a,0),0),texelFetch(uFlc,ivec2(zq.b,0),0),zq.t); vC=mix(fa.rgb,vec3(1.),step(.72,seed.w)*.75); vC=mix(vC,vec3(1.,.78,.15),step(length(position.xz),.028)*step(par.z,.1)); vGl=par.z;' : 'vC=gc*mix(.42,1.12,k)*(.86+.28*seed.w); vGl=pal(5,zq).a*.0;'}`)
        .replace('attribute vec3 aux;', flower ? '#define vUp 1.\nconst vec3 aux=vec3(0.);' : 'const vec3 aux=vec3(0.);').replace('uniform vec3 uFocus; uniform sampler2D uNoise;', 'uniform vec3 uFocus; uniform sampler2D uNoise;');
      s.fragmentShader = s.fragmentShader.replace('varying vec3 vAux;', 'varying vec3 vAux; varying vec3 vC; varying float vTip; varying float vGl;').replace('float glow=vAux.x;', '').replace('float snowK=1.;', 'float snowK=1.;' + (flower ? 'diffuseColor.rgb=vC; snowK=0.; float glow=vGl*.8;' : 'diffuseColor.rgb=vC; snowK=smoothstep(.12,.7,vTip); float glow=vGl*.8;')).replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    })(m.onBeforeCompile);
    const k = new T.Mesh(g, m); k.frustumCulled = false; k.receiveShadow = true; scene.add(k); return k;
  };
  const P = [], I = []; // a tuft of three curved blades
  for (let b = 0; b < 3; b++) { const a = b * 2.1 + 0.3, ox = Math.cos(a) * 0.09, oz = Math.sin(a) * 0.09, dx = Math.cos(a + 1.5), dz = Math.sin(a + 1.5), h = [1, 0.8, 0.9][b], w = 0.052, s = P.length / 3; for (const [y, ww, ln] of [[0, 1, 0], [0.55, 0.8, 0.05], [1, 0, 0.17]]) { const lx = Math.cos(a) * ln, lz = Math.sin(a) * ln; P.push(ox + dx * w * ww + lx, y * h, oz + dz * w * ww + lz, ox - dx * w * ww + lx, y * h, oz - dz * w * ww + lz); } I.push(s, s + 1, s + 2, s + 1, s + 3, s + 2, s + 2, s + 3, s + 4); }
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); tg.setIndex(I);
  const F = [0, 0.02, 0], FI = []; for (let i = 0; i < 5; i++) { const a = i * 1.2566, k = F.length / 3; F.push(Math.cos(a - 0.45) * 0.09, 0.05, Math.sin(a - 0.45) * 0.09, Math.cos(a) * 0.14, 0.055, Math.sin(a) * 0.14, Math.cos(a + 0.45) * 0.09, 0.05, Math.sin(a + 0.45) * 0.09); FI.push(0, k + 1, k, 0, k + 2, k + 1); }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(F, 3)); fg.setIndex(FI);
  return { blades: mk(tg, count, false), flowers: mk(fg, Math.round(count * 0.09), true) };
}
const cA = new T.Color(), cB = new T.Color(), mixC = (o, a, b, t) => o.copy(cA.set(a)).lerp(cB.set(b), t);
export function makeWorld(scene, q) {
  const chunks = ground(scene), sk = sky(scene), wat = water(scene), gr = grass(scene, q.grass, q.grassSpan);
  const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#888', 1); sun.castShadow = true; sun.shadow.mapSize.set(q.shadow, q.shadow); const c = sun.shadow.camera, S = 30; c.left = -S; c.right = S; c.top = S; c.bottom = -S; c.near = 1; c.far = 130; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3; scene.add(sun, sun.target, hemi);
  const st = { look: LOOKS[0], dim: 0, stars: 0, storm: 0 }, right = new T.Vector3(), up = new T.Vector3(), f = new T.Vector3();
  return { chunks, sk, wat, gr, sun, hemi, st,
    update(dt, focus, cam) {
      U.uFocus.value.copy(focus); const [a, b, t] = zmix(focus.z), A = LOOKS[a], B = LOOKS[b], dim = st.dim, sd = 1 - st.storm * 0.58;
      mixC(sk.u.uTop.value, A.sky[0], B.sky[0], t).multiplyScalar(sd * (1 - dim * 0.75)); mixC(sk.u.uHor.value, A.sky[1], B.sky[1], t).multiplyScalar(sd * (1 - dim * 0.75)); mixC(U.uFogCol.value, A.fog, B.fog, t).multiplyScalar(sd * (1 - dim * 0.8)); const sn = U.uSnow.value * lerp(A.snow, B.snow, t); if (sn > 0) { U.uFogCol.value.lerp(cA.set('#dbe8f6').multiplyScalar(sd * (1 - dim * 0.8)), sn * 0.5); sk.u.uHor.value.lerp(cA.set('#e6eef8').multiplyScalar(sd * (1 - dim * 0.75)), sn * 0.35); } sk.u.uStar.value = Math.max(lerp(A.stars || 0, B.stars || 0, t), dim * 0.8); sk.u.uCl.value = 1 - sk.u.uStar.value * 0.6;
      mixC(sun.color, A.sun[0], B.sun[0], t); sun.intensity = lerp(A.sun[1], B.sun[1], t) * 1.18 * sd * (1 - dim * 0.95) * (1 - sn * 0.14); mixC(hemi.color, A.hemi[0], B.hemi[0], t); mixC(hemi.groundColor, A.hemi[1], B.hemi[1], t); hemi.intensity = lerp(A.hemi[2], B.hemi[2], t) * 1.2 * (1 - dim * 0.8) * (1 - st.storm * 0.3) + U.uFlash.value * 2;
      scene.environmentIntensity = 0.24 * (1 - dim * 0.75);
      U.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity / 3.2); U.uFogSun.value.copy(U.uFogCol.value).lerp(sun.color, 0.5); U.uRim.value.copy(sk.u.uHor.value).lerp(cA.set('#ffffff'), 0.25); U.uCloud.value = 0.32 * (1 - sk.u.uStar.value);
      const L = U.uSunDir.value, s = (S * 2) / sun.shadow.mapSize.x; f.copy(focus); right.set(L.z, 0, -L.x).normalize(); up.crossVectors(L, right); const pr = Math.round(f.dot(right) / s) * s, pu = Math.round(f.dot(up) / s) * s, pl = f.dot(L); sun.target.position.set(0, 0, 0).addScaledVector(right, pr).addScaledVector(up, pu).addScaledVector(L, pl); sun.position.copy(sun.target.position).addScaledVector(L, 65);
      for (const k of chunks) { const zc = k.geometry.boundingSphere?.center.z ?? 0; k.visible = Math.abs(zc - focus.z) < 170; } for (const k of wat) k.visible = Math.abs(k.position.z - focus.z) < 150;
    } };
}
export { G as landUniforms };
