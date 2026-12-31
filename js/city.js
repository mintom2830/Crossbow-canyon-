// Venice, one 64 m reach at a time: facades, promenades, bridges and washing lines.
import * as THREE from 'three';
import { U, LIGHT_GLSL, rng, hex, lerp, clamp, noise1 } from './core.js';
import { L } from './textures.js';
import { Geo, F, ANIM } from './geo.js';
import { CHUNK } from './track.js';
import * as P from './props.js';

const C = P.C;
const WALLS = [0xd07a58, 0xb8584a, 0xe2bf6a, 0xeadcb8, 0x7cc4b2, 0x9cc4dc, 0xe09c90, 0xca766a, 0xb3c596, 0xdfa272, 0x8accbc, 0xddd0b8, 0xe8d08a, 0xd58a68, 0xe2a4aa, 0xb8d3d6].map(hex);
const SHUT = [0x1f7a58, 0x2b9484, 0x2a5a94, 0x74442c, 0x1f6a4c, 0x2f8f73, 0xe9e2d2, 0x355c46].map(hex);
export const QUAY_Y = 1.05, QUAY_D = 5.6;

// ---------------------------------------------------------------- materials
const VS = /* glsl */`
in vec4 misc; in vec4 color;
out vec3 vW; out vec3 vN; out vec2 vUv; out vec4 vCol; flat out vec4 vM; out float vDepth;
uniform float uTime; uniform float uRise;
void main(){
  vec3 p=position; vec3 n=normal; float w=misc.z/255., ph=misc.w/255.*6.2832;
  int an=int(misc.y+.5);
  if(an==1){ float g=sin(uTime*2.1+ph+p.y*.7)+.5*sin(uTime*4.7+ph*2.+p.y*1.7); p+=n*g*.22*w; p.y+=abs(g)*.05*w; n=normalize(n+vec3(0.,.25*g*w,0.)); }
  else if(an==2){ p+=vec3(sin(uTime*1.7+ph+p.x),.3*sin(uTime*2.3+ph),cos(uTime*1.3+ph+p.z))*.06*w; }
  else if(an==3){ float j=sin(uTime*7.+ph); p.y+=max(0.,j)*.13; p+=n*0.+vec3(sin(uTime*9.+ph)*.16,0.,0.)*w; }
  float a_=color.a;
  if(an==7){ float k=fract(uTime*2.3+misc.w/255.); a_=k<.5?step(.5,fract(k*8.)):0.; }
  p.y*=uRise;
  vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vN=mat3(modelMatrix)*n; vUv=uv; vCol=vec4(color.rgb,a_); vM=vec4(misc.xy,w,misc.w/255.);
  vec4 v=viewMatrix*q; vDepth=-v.z; gl_Position=projectionMatrix*v;
}`;
const FS = /* glsl */`
precision highp float; precision highp sampler2DArray;
in vec3 vW; in vec3 vN; in vec2 vUv; in vec4 vCol; flat in vec4 vM; in float vDepth;
out vec4 o;
uniform sampler2DArray uAlb, uNrm; uniform vec3 uTint; uniform float uMask, uWet, uChar;
${LIGHT_GLSL}
float hsh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+1.),f.x),f.y); }
void main(){
  int layer=int(vM.x+.5), an=int(vM.y+.5);
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  vec3 tint=vCol.rgb*uTint; float ao=vCol.a;
  vec4 t=texture(uAlb,vec3(vUv,vM.x));
  vec3 alb=t.rgb*mix(vec3(1.),tint,t.a); float rough=.8;
  vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
#ifndef LOW
  vec4 nm=texture(uNrm,vec3(vUv,vM.x));
#endif
  if(layer==${L.PLASTER} && an==0 && vM.z>.01){
    // stucco falls away in patches, most of all near the water
    float m=ns(vUv*2.3+tint.rg*31.)*.55+ns(vUv*7.1+3.)*.28+ns(vUv*23.)*.17;
    float th=vM.z*(.52+.42*smoothstep(6.,.6,vW.y)); float peel=smoothstep(th-.03,th+.03,1.-m)<.5?0.:1.; peel=1.-smoothstep(th-.02,th+.02,m);
    vec4 b=texture(uAlb,vec3(vUv*1.6,${L.BRICK}.));
    float edge=smoothstep(th+.075,th+.02,m)*(1.-peel);
    alb=mix(alb*(1.-.22*edge),b.rgb,peel);
#ifndef LOW
    nm=mix(nm,texture(uNrm,vec3(vUv*1.6,${L.BRICK}.)),peel); ao*=1.-.35*edge*0.;
#endif
    alb*=.88+.24*ns(vUv*.9+7.); // broad sun-fade
    alb=mix(alb,alb*vec3(.62,.60,.56),smoothstep(.55,.9,ns(vec2(vUv.x*9.,vUv.y*.55)))*.42);
  }
#ifndef LOW
  vec3 dp1=dFdx(vW),dp2=dFdy(vW); vec2 du1=dFdx(vUv),du2=dFdy(vUv);
  vec3 dp2p=cross(dp2,N),dp1p=cross(N,dp1); vec3 T=dp2p*du1.x+dp1p*du2.x,B=dp2p*du1.y+dp1p*du2.y;
  float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec2 nn=(nm.xy*2.-1.)*1.25;
  vec3 N0=N; N=normalize(N+T*im*nn.x+B*im*nn.y); ao*=nm.z; rough=nm.w;
  float sh=shadowAt(vW,N0);
#else
  vec3 N0=N; float sh=shadowFar(vW,N0);
#endif
  // tide line: slimy green then bleached stone
  if(uWet>.5){
    float wl=vW.y+(ns(vW.xz*1.3+vW.y)-.5)*.5; float wet=smoothstep(.95,.35,wl), alg=smoothstep(.62,.12,wl);
    alb=mix(alb,alb*vec3(.52,.50,.44),wet); alb=mix(alb,vec3(.13,.17,.09)*(.6+.8*ns(vW.xz*9.+vW.y*7.)),alg*.86); rough=mix(rough,.25,wet);
  }
  alb=lin(alb); alb=mix(alb,vec3(.018,.016,.015)*(.6+ns(vUv*9.)),uChar);
  if(an==4){ o=vec4(alb*(1.+vM.z*9.),vDepth); return; }
  if(an==7){ o=vec4(alb*(.25+vCol.a*(6.+vM.z*20.)),uMask>.5?-vDepth:vDepth); return; }
  float nl=max(0.,dot(N,uSunDir)); if(layer==${L.LEAF}||layer==${L.CLOTH}||layer==${L.STRIPE}) nl=mix(nl,.55+.25*dot(N,uSunDir),.45);
  vec3 sun=SUNC*nl*sh; vec3 c=alb*(sun+(ambient(N)*ao+pointLights(vW,N)));
#ifndef LOW
  vec3 R=reflect(-V,N); float fr=pow(1.-max(0.,dot(N,V)),5.);
  if(layer==${L.GLASS}||layer==${L.SHOP}){ float g=1.-smoothstep(.1,.4,rough); c+=envDir(normalize(R+vec3(0.,.12,0.)),2.)*(.10+.9*fr)*g*.9; }
  else if(an==6){ // varnish, gelcoat (weight = coat) or chrome (weight above .9)
    float ex=vM.w, sg=max(0.,dot(R,uSunDir)); // ex: metal flake in paint, or brushed roughness in bare metal
    if(vM.z>.97){ vec3 e=env(R,.3+ex*5.); c=alb*(mix(vec3(dot(e,vec3(.3,.5,.2))),e,.62)*1.15+SUNC*sh*(pow(sg,mix(420.,14.,sqrt(ex)))*mix(7.,.5,ex)))*ao+alb*pointLights(vW,N); }
    else {
      if(ex>.01){ vec2 q=vUv*260.; vec2 id=floor(q); float s1=hsh(id), s2=hsh(id+17.3), k=smoothstep(9.,2.5,dist)*ex; vec3 fn=normalize(N+(vec3(s1,s2,hsh(id+5.1))-.5)*.9); c+=alb*SUNC*sh*pow(max(0.,dot(fn,normalize(V+uSunDir))),34.)*k*1.3+alb*pow(1.-max(0.,dot(N,V)),1.5)*ex*.22; }
      float f=vM.z*(.045+.955*fr); vec3 e=env(R,rough>.5&&layer!=${L.FLAT}?2.2:.6); c=c*(1.-f*.6)+mix(vec3(dot(e,vec3(.3,.5,.2))),e,.75)*f*mix(1.,ao,.6)+SUNC*sh*(pow(sg,900.)*9.+pow(sg,90.)*.35)*vM.z*vM.z; } }
  else c+=ambient(R)*(.03+.35*fr*(1.-rough))*ao*(1.-rough);
  vec3 H=normalize(V+uSunDir); float a2=rough*rough*rough*rough+1e-3; float nh=max(0.,dot(N,H)); float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)); c+=SUNC*sh*nl*min(D*.05,3.)*(1.-rough*.7);
#endif
  if(layer==${L.SHOP}) c+=alb*vec3(1.,.7,.4)*.7;
  o=vec4(min(haze(c,vW),vec3(40.)),uMask>0.5?-vDepth:vDepth);
}`;
const FS_DEPTH = 'precision highp float; out vec4 o; void main(){ o=vec4(1.); }';

const base = { uTime: U.uTime, uSunDir: U.uSunDir, uAlb: U.uAlb, uNrm: U.uNrm, uSky: U.uSky, uSh0: U.uSh0, uSh1: U.uSh1, uShM0: U.uShM0, uShM1: U.uShM1, uFlashP: U.uFlashP, uFlashC: U.uFlashC, uBlueP: U.uBlueP, uBlueC: U.uBlueC, uEnv: U.uEnv, uEnvOn: U.uEnvOn };
// Every solid mesh gets three materials: beauty, cheap reflection and shadow depth.
export function solidMaterials(extra = {}) {
  const u = { ...base, uRise: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uMask: { value: 0 }, uWet: { value: 0 }, uChar: { value: 0 }, ...extra };
  const mk = (fs, defines) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms: u, defines, side: THREE.DoubleSide });
  return { main: mk(FS, {}), low: mk(FS, { LOW: 1 }), depth: mk(FS_DEPTH, {}), u };
}
export function solidMesh(geometry, mats = solidMaterials()) {
  const m = new THREE.Mesh(geometry, mats.main);
  m.userData.mats = mats; m.userData.solid = true;
  return m;
}

// ---------------------------------------------------------------- facade parts
function arch(g, x, y, w, h, z0, z1, t, seg = 7) {
  // Stone surround with a round head; opening w wide, h to the springing.
  const s = .5, ri = w / 2, ro = ri + t;
  g.box(x - ro, y, z0, x - ri, y + h, z1, s, F.SHELL & ~F.TOP); g.box(x + ri, y, z0, x + ro, y + h, z1, s, F.SHELL & ~F.TOP);
  for (let i = 0; i < seg; i++) {
    const a = Math.PI * i / seg, b = Math.PI * (i + 1) / seg, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), Y = y + h;
    const p = (r, c, q, z) => [x + r * c, Y + r * q, z];
    g.quad(p(ri, ca, sa, z1), p(ro, ca, sa, z1), p(ro, cb, sb, z1), p(ri, cb, sb, z1), 0, i * .2, t * s, i * .2 + .2);
    g.quad(p(ro, ca, sa, z1), p(ro, ca, sa, z0), p(ro, cb, sb, z0), p(ro, cb, sb, z1), 0, 0, .1, .2);
    g.quad(p(ri, ca, sa, z0), p(ri, ca, sa, z1), p(ri, cb, sb, z1), p(ri, cb, sb, z0), 0, 0, .1, .2);
  }
}
function archFill(g, x, y, w, h, z, seg = 7) {
  const r = w / 2, H = h + r, c = g.vert(x, y + h * .6, z, 0, 0, 1, .5, h * .6 / H), V = (px, py) => g.vert(px, py, z, 0, 0, 1, (px - x) / w + .5, (py - y) / H);
  let p = V(x - r, y); const first = p; let q = V(x + r, y); g.face3(c, p, q); p = q;
  for (let i = 0; i <= seg; i++) { const a = Math.PI * i / seg; q = V(x + r * Math.cos(a), y + h + r * Math.sin(a)); g.face3(c, p, q); p = q; }
  g.face3(c, p, first);
}
function balcony(g, r, x0, x1, y, stone, iron) {
  const d = .85;
  g.tint(stone, .95).mat(L.MARBLE).box(x0, y - .16, 0, x1, y, d, .5, F.NOBACK);
  g.ao(.7); for (let x = x0 + .25; x < x1; x += Math.max(.8, (x1 - x0 - .5) / 2)) g.box(x - .09, y - .52, 0, x + .09, y - .16, d * .6, .5, F.NOBACK);
  if (iron) {
    g.tint(C.iron).mat(L.FLAT);
    for (const [a, b] of [[[x0, 0], [x0, d]], [[x0, d], [x1, d]], [[x1, d], [x1, 0]]]) {
      const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .19));
      for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n); g.box(x - .012, y, z - .012, x + .012, y + .95, z + .012, 1, 15); }
      g.rod([a[0], y + .95, a[1]], [b[0], y + .95, b[1]], .03, 4); g.rod([a[0], y + .12, a[1]], [b[0], y + .12, b[1]], .018, 3);
    }
  } else {
    g.tint(stone).mat(L.MARBLE);
    const n = Math.round((x1 - x0) / .27);
    const bal = (x, z) => g.push().move(x, y, z).lathe([[.07, 0], [.045, .12], [.105, .34], [.05, .62], [.075, .74]], 5, .3, .5).pop();
    for (let i = 1; i < n; i++) bal(lerp(x0, x1, i / n), d - .09);
    for (const x of [x0 + .08, x1 - .08]) { g.box(x - .09, y, d - .2, x + .09, y + .86, d, .5, F.NOBOT); for (let k = 1; k < 3; k++) bal(x, d - .09 - k * .27); }
    g.box(x0, y + .74, d - .2, x1, y + .88, d + .03, .5); g.box(x0, y + .74, 0, x0 + .17, y + .88, d, .5); g.box(x1 - .17, y + .74, 0, x1, y + .88, d, .5);
  }
}
function windowUnit(g, r, x, y, w, h, st) {
  const { stone, shut, style } = st, hw = w / 2, t = .13, arched = style === 'arch';
  const k = r.range(.75, 1.1);
  g.tint([k, k, k], .9).mat(L.GLASS);
  if (arched) archFill(g, x, y, w, h - hw, .02); else g.wall(x - hw, y, x + hw, y + h, .02, 1);
  if (!arched) { const n = g.n; const q = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 0; i < 4; i++) { g.uv[(n - 4 + i) * 2] = q[i][0]; g.uv[(n - 4 + i) * 2 + 1] = q[i][1]; } }
  g.tint(stone, .95).mat(L.MARBLE);
  if (arched) arch(g, x, y, w, h - hw, 0, .12, .16, 6);
  else {
    g.box(x - hw - t, y, 0, x - hw, y + h, .09, .5, F.FRONT | F.LEFT | F.RIGHT); g.box(x + hw, y, 0, x + hw + t, y + h, .09, .5, F.FRONT | F.LEFT | F.RIGHT);
    g.box(x - hw - t, y + h, 0, x + hw + t, y + h + t * 1.1, .10, .5, F.NOBACK);
  }
  g.box(x - hw - t * 1.6, y - .11, 0, x + hw + t * 1.6, y, .19, .5, F.NOBACK);
  if (style === 'pediment') { g.box(x - hw - .24, y + h + .24, 0, x + hw + .24, y + h + .36, .26, .5, F.NOBACK); }
  if (shut) {
    if (r.chance(.10)) { g.tint(shut).mat(L.SHUTTER); for (const s of [-1, 1]) { const a = Math.min(x, x + s * hw), i = g.n; g.quad([a, y, .05], [a + hw, y, .05], [a + hw, y + h, .05], [a, y + h, .05]); } }
    else for (const s of [-1, 1]) {
      const an = r.chance(.82) ? r.range(.08, .30) : r.range(.6, 1.3), sw = hw + .03, X = x + s * (hw + t * .55);
      const ex = X + s * sw * Math.cos(an), ez = .11 + sw * Math.sin(an);
      const A = s > 0 ? [X, .11] : [ex, ez], B = s > 0 ? [ex, ez] : [X, .11], th = .05, k2 = r.range(.88, 1.06);
      g.tint([shut[0] * k2, shut[1] * k2, shut[2] * k2]).mat(L.SHUTTER).quad([A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + h, B[1]], [A[0], y + h, A[1]]);
      g.mat(L.FLAT).ao(.8).quad([ex, y, ez - th], [ex, y, ez], [ex, y + h, ez], [ex, y + h, ez - th]).quad([A[0], y + h, A[1]], [B[0], y + h, B[1]], [B[0], y + h, B[1] - th], [A[0], y + h, A[1] - th]);
    }
  }
}
function flowerBox(g, r, x, y, w) {
  const hw = w / 2 + .08;
  g.tint(hex(0xb5613c)).mat(L.PLASTER).box(x - hw, y - .02, .16, x + hw, y + .20, .42, .5);
  const col = r.pick(C.flower), hang = r.chance(.3);
  P.blooms(g, r, x - hw, y + (hang ? -.45 : .14), .16, x + hw, y + .46, .5, hang ? 60 : 44, col, .42, .075);
}

function building(g, r, W, H, o) {
  const { quay, tint, brick } = o, y0 = quay ? QUAY_Y : -1.2, D = o.depth || 9;
  const wall = brick ? C.white : tint, layer = brick ? L.BRICK : L.PLASTER, s = brick ? .42 : .25, us = r() * 7, peel = brick ? 0 : r.chance(.35) ? r.range(.45, .62) : r.range(.1, .42);
  const stone = r.chance(.7) ? C.stone : C.warm, base = quay ? QUAY_Y + r.range(.5, 1) : r.range(1.1, 2.1);
  // walls with contact shading at the foot and under the eaves
  g.tint(wall).mat(layer, 0, peel);
  g.wall(0, base, W, base + 1.4, 0, s, .82, 1, us).wall(0, base + 1.4, W, H - 1, 0, s, 1, 1, us).wall(0, H - 1, W, H, 0, s, 1, .55, us);
  g.tint(stone).mat(L.STONE).wall(0, y0, W, base, .05, .32, .75, .95, us); g.box(0, base, 0, W, base + .10, .09, .5, F.FRONT | F.TOP);
  // flanks
  g.tint(wall, .85).mat(layer, 0, peel);
  g.quad([0, y0, -D], [0, y0, 0], [0, H, 0], [0, H, -D], 0, y0 * s, D * s, H * s); g.quad([W, y0, 0], [W, y0, -D], [W, H, -D], [W, H, 0], 0, y0 * s, D * s, H * s);
  // cornice and roof
  const ov = .5, rise = r.range(1.5, 2.3), rd = D * .5;
  g.tint(stone, .8).mat(L.MARBLE).box(0, H - .22, 0, W, H, .22, .5, F.FRONT | F.BOTTOM | F.LEFT | F.RIGHT);
  if (r.chance(.45)) for (let x = .25, n = Math.floor(W / .5), i = 0; i < n; i++) g.box(.25 + i * .5 - .07, H - .42, 0, .25 + i * .5 + .07, H - .22, .32, .5, F.FRONT | F.LEFT | F.RIGHT | F.BOTTOM);
  g.tint(hex(0x7d5a44), .8).mat(L.WOOD).box(-.06, H, -.2, W + .06, H + .10, ov, .5, F.FRONT | F.BOTTOM | F.LEFT | F.RIGHT);
  const k = r.range(.88, 1.08); g.tint([k, k, k]).mat(L.ROOF);
  g.quad([-.1, H + .10, ov + .04], [W + .1, H + .10, ov + .04], [W + .1, H + rise, -rd], [-.1, H + rise, -rd], 0, 0, W * .34, 1.7);
  g.quad([W + .1, H + .10, -D - .3], [-.1, H + .10, -D - .3], [-.1, H + rise, -rd], [W + .1, H + rise, -rd], 0, 0, W * .34, 1.7);
  g.tint(wall, .8).mat(layer, 0, peel);
  for (const [x, f] of [[0, 1], [W, 0]]) { const i = g.n, nx = f ? -1 : 1; g.vert(x, H, 0, nx, 0, 0, 0, 0); g.vert(x, H, -D, nx, 0, 0, D * s, 0); g.vert(x, H + rise - .05, -rd, nx, 0, 0, rd * s, rise * s); g.face3(i, i + 1, i + 2); }
  // flared Venetian chimneys
  for (let n = r.int(0, 2); n > 0; n--) {
    const x = r.range(.8, W - .8), z = r.range(-3.4, -.9), y = H + .1 + rise * clamp(-z / rd) - .2, h = r.range(1.0, 1.9), w = r.range(.28, .42);
    g.tint(r.chance(.5) ? wall : hex(0xd98f6c)).mat(L.PLASTER, 0, .3).box(x - w, y, z - w, x + w, y + h, z + w, .3, 15);
    g.push().move(x, y + h, z).rot(1, Math.PI / 4); const q = w * 1.414; g.lathe([[q, 0], [q * 1.75, .55]], 4, 1, .3); g.tint(hex(0x5a3527), .5).lathe([[q * 1.75, .55], [q * 1.2, .62], [.02, .74]], 4); g.pop();
  }
  if (r.chance(.16)) { // rooftop altana
    const x = r.range(.3, W - 3.6), y = H + rise * .7, z = -1.2; g.tint(hex(0x9a7a58)).mat(L.WOOD);
    for (const [a, b] of [[0, 0], [3, 0], [0, -2.4], [3, -2.4]]) g.box(x + a - .06, H, z + b - .06, x + a + .06, y + 2.9, z + b + .06, .5, 15);
    g.box(x - .2, y + .9, z - 2.6, x + 3.2, y + 1, z + .2, .5);
    for (const yy of [1.5, 1.95, 2.9]) { g.rod([x, y + yy, z], [x + 3, y + yy, z], .035, 4); g.rod([x, y + yy, z - 2.4], [x + 3, y + yy, z - 2.4], .035, 4); g.rod([x, y + yy, z], [x, y + yy, z - 2.4], .035, 4); g.rod([x + 3, y + yy, z], [x + 3, y + yy, z - 2.4], .035, 4); }
    for (let i = 0; i < 5; i++) g.rod([x + i * .75, y + 2.9, z], [x + i * .75, y + 2.9, z - 2.4], .02, 3);
  }
  if (r.chance(.4)) { const x = r.range(.5, W - .5), y = H + rise * .6; g.tint(hex(0x55595c)).mat(L.FLAT).rod([x, y, -2], [x, y + 2.6, -2], .025, 3); for (let i = 0; i < 4; i++) g.rod([x - .4 + i * .06, y + 1.8 + i * .22, -2], [x + .4 - i * .06, y + 1.8 + i * .22, -2], .012, 3); }
  // drainpipe, cables
  g.tint(hex(0x8a5a40), .9).mat(L.FLAT); const px = r.chance(.5) ? .16 : W - .16; g.rod([px, base, .12], [px, H - .1, .12], .055, 5);
  if (r.chance(.5)) { g.tint(C.iron).mat(L.FLAT); const y = base + r.range(2.2, 3.2); g.cable([0, y, .08], [W, y + r.range(-.2, .2), .08], .12, 4, .014); g.cable([0, y - .16, .08], [W, y - .1, .08], .16, 4, .014); }

  // windows
  const bays = Math.max(2, Math.round(W / r.range(2.35, 2.95))), bw = W / bays, floorH = r.range(2.95, 3.25), first = (quay ? QUAY_Y : .4) + 3.35;
  const floors = Math.max(1, Math.floor((H - first - .3) / floorH)), palazzo = !quay && r.chance(.22);
  const shut = palazzo && r.chance(.6) ? null : r.pick(SHUT), st = { stone, shut, style: palazzo ? 'arch' : r.pick(['plain', 'plain', 'plain', 'pediment', 'arch']) };
  if (st.style === 'arch' && !palazzo) st.shut = r.chance(.5) ? null : shut;
  const w = Math.min(1.12, bw * .44), blank = r.chance(.25) ? r.int(0, bays - 1) : -1, flowery = r.range(.1, .55);
  for (let f = 0; f < floors; f++) {
    const y = first + f * floorH + .75, top = f === floors - 1 && r.chance(.5), h = top ? 1.15 : 1.72;
    if (f && r.chance(.25)) g.tint(stone, .95).mat(L.MARBLE).box(0, y - .95, 0, W, y - .82, .09, .5, F.FRONT | F.TOP | F.BOTTOM);
    let bal = null;
    if (!top && r.chance(palazzo ? .85 : .2)) { const a = palazzo && bays > 3 ? 1 : r.int(0, bays - 1), n = palazzo ? Math.max(1, bays - 2 * a) : 1; bal = [a, a + n - 1]; }
    for (let b = 0; b < bays; b++) {
      const x = (b + .5) * bw; if (b === blank) continue;
      if (bal && b >= bal[0] && b <= bal[1]) { windowUnit(g, r, x, y - .62, w * 1.1, h + .55, { ...st, shut: palazzo ? null : st.shut }); continue; }
      windowUnit(g, r, x, y, w, h, st);
      if (!top && r.chance(flowery)) flowerBox(g, r, x, y - .08, w);
      else if (r.chance(.06)) { P.hang(g, r, [[x - .7, y - .1, .55], [x + .7, y - .1, .55]], 'laundry', .4); }
    }
    if (bal) { const x0 = bal[0] * bw + .12, x1 = (bal[1] + 1) * bw - .12; balcony(g, r, x0, x1, y - .66, stone, !palazzo && r.chance(.5)); if (r.chance(.6)) { const n = r.int(1, 2); for (let i = 0; i < n; i++) P.blooms(g, r, x0 + .1, y - .5, .8, x1 - .1, y + .42, 1.0, 44, r.pick(C.flower), .5, .08); } if (r.chance(.35)) P.person(g, r, (x0 + x1) / 2 + r.range(-.3, .3), y - .66, .45, 0, { cheer: true }); }
  }
  // ground floor
  const gy = quay ? QUAY_Y : .35;
  if (quay) {
    if (r.chance(.62)) { // shopfronts under an awning
      const n = Math.max(1, Math.floor(W / 3.4)), sw = W / n;
      for (let i = 0; i < n; i++) { const x0 = i * sw + .35, x1 = (i + 1) * sw - .35; g.tint(C.white).mat(L.SHOP).quad([x0, gy + .1, .105], [x1, gy + .1, .105], [x1, gy + 2.5, .105], [x0, gy + 2.5, .105]); g.tint(stone).mat(L.MARBLE).box(x0 - .16, gy, 0, x0, gy + 2.6, .19, .5, F.SHELL).box(x1, gy, 0, x1 + .16, gy + 2.6, .19, .5, F.SHELL).box(x0 - .16, gy + 2.5, 0, x1 + .16, gy + 2.72, .21, .5, F.NOBACK); }
      P.awning(g, r, .25, W - .25, gy + 3.05, r.pick(C.awn), r.range(1.4, 2.1));
    } else for (let b = 0; b < bays; b++) {
      const x = (b + .5) * bw;
      if (b === (bays >> 1)) { g.tint(r.pick(SHUT), .9).mat(L.DOOR); archFill(g, x, gy, 1.15, 1.75, .105); g.tint(stone).mat(L.MARBLE); arch(g, x, gy, 1.15, 1.75, 0, .2, .2); }
      else { g.tint(C.white).mat(L.GRILLE).quad([x - .5, gy + 1, .105], [x + .5, gy + 1, .105], [x + .5, gy + 2.2, .105], [x - .5, gy + 2.2, .105]); g.tint(stone).mat(L.MARBLE).box(x - .64, gy + .88, 0, x + .64, gy + 1, .22, .5, F.NOBACK).box(x - .64, gy + 2.2, 0, x + .64, gy + 2.36, .18, .5, F.NOBACK).box(x - .64, gy + 1, 0, x - .5, gy + 2.2, .15, .5, F.SHELL).box(x + .5, gy + 1, 0, x + .64, gy + 2.2, .15, .5, F.SHELL); }
    }
  } else {
    const gate = r.int(0, bays - 1);
    for (let b = 0; b < bays; b++) {
      const x = (b + .5) * bw;
      if (b === gate) {
        const gw = Math.min(2.0, bw * .7);
        if (r.chance(.5)) { g.tint(hex(0x3a2a20), .55).mat(L.DOOR); } else g.tint(hex(0x14110f), .5).mat(L.FLAT);
        archFill(g, x, -.4, gw, 2.45, .105); g.tint(stone).mat(L.MARBLE); arch(g, x, -.4, gw, 2.45, 0, .26, .3, 9);
        g.tint(stone, .9).mat(L.MARBLE).box(x - gw / 2 - .4, -1, 0, x + gw / 2 + .4, .22, .75, .4, F.NOBACK).box(x - gw / 2 - .4, -1, 0, x + gw / 2 + .4, .02, 1.2, .4, F.NOBACK);
      } else if (r.chance(.75)) { const y = 1.75; g.tint(C.white).mat(L.GRILLE).quad([x - .48, y, .105], [x + .48, y, .105], [x + .48, y + 1.1, .105], [x - .48, y + 1.1, .105]); g.tint(stone).mat(L.MARBLE).box(x - .62, y - .13, 0, x + .62, y, .24, .5, F.NOBACK).box(x - .62, y + 1.1, 0, x + .62, y + 1.24, .18, .5, F.NOBACK).box(x - .62, y, 0, x - .48, y + 1.1, .16, .5, F.SHELL).box(x + .48, y, 0, x + .62, y + 1.1, .16, .5, F.SHELL); }
    }
    if (r.chance(.22)) { // wisteria spilling down the wall
      const x = r.range(1, W - 2), y = r.range(4.2, 6); P.blooms(g, r, x - .9, y, .05, x + 1.7, y + 1.1, .5, 90, C.flower[2], .6, .12); P.blooms(g, r, x - .5, y - .9, .1, x + 1.3, y + .2, .5, 90, C.flower[2], .15, .09);
    }
  }
}
// Plain mass behind the front row, only seen above the roofs.
function backBuilding(g, r, W, H, z) {
  const t = r.pick(WALLS), D = 8; g.tint(t).mat(L.PLASTER, 0, .2);
  g.wall(0, 3, W, H - 1, z, .25, .8, 1).wall(0, H - 1, W, H, z, .25, 1, .6);
  g.ao(.85).quad([0, 3, z - D], [0, 3, z], [0, H, z], [0, H, z - D], 0, 0, 2, H * .25).quad([W, 3, z], [W, 3, z - D], [W, H, z - D], [W, H, z], 0, 0, 2, H * .25);
  g.tint([.95, .95, .95]).mat(L.ROOF).quad([-.2, H, z + .5], [W + .2, H, z + .5], [W + .2, H + 1.9, z - 4], [-.2, H + 1.9, z - 4], 0, 0, W * .34, 1.7).quad([W + .2, H, z - D], [-.2, H, z - D], [-.2, H + 1.9, z - 4], [W + .2, H + 1.9, z - 4], 0, 0, W * .34, 1.7);
  const n = Math.round(W / 2.8), sh = r.pick(SHUT);
  for (let f = 0; f < 3; f++) for (let b = 0; b < n; b++) { const x = (b + .5) * W / n, y = H - 2.7 - f * 3.1; g.tint(C.white).mat(L.GLASS).quad([x - .5, y, z + .03], [x + .5, y, z + .03], [x + .5, y + 1.6, z + .03], [x - .5, y + 1.6, z + .03]); g.tint(sh).mat(L.SHUTTER); for (const s of [-1, 1]) g.quad([x + s * .8 - .27, y, z + .06], [x + s * .8 + .27, y, z + .06], [x + s * .8 + .27, y + 1.6, z + .06], [x + s * .8 - .27, y + 1.6, z + .06]); }
  if (r.chance(.6)) { const x = r.range(1, W - 1); g.tint(hex(0xcf8a68)).mat(L.PLASTER).box(x - .35, H, z - 2.5, x + .35, H + 2.6, z - 1.8, .3, 15); g.push().move(x, H + 2.6, z - 2.15).rot(1, .785).lathe([[.5, 0], [.85, .6], [.02, .75]], 4).pop(); }
}
function garden(g, r, W) {
  g.tint(C.white).mat(L.BRICK).wall(0, -1.2, W, 3.1, 0, .42, .8, 1); g.quad([0, -1.2, -2], [0, -1.2, 0], [0, 3.1, 0], [0, 3.1, -2]).quad([W, -1.2, 0], [W, -1.2, -2], [W, 3.1, -2], [W, 3.1, 0]);
  g.tint(C.stone).mat(L.MARBLE).box(-.05, 3.1, -.4, W + .05, 3.3, .14, .5); g.mat(L.STONE).wall(0, -1.2, W, 1.1, .05, .32, .75, .95);
  P.blooms(g, r, .3, 2.2, 0, W - .3, 4, .5, 170, C.flower[2], .55, .12);
  for (let i = 0; i < 2; i++) P.tree(g, r, r.range(1.5, W - 1.5), 1, -r.range(2.2, 4), r.range(5, 6.5));
  P.cypress(g, r, r.range(1, W - 1), 1, -r.range(1.8, 3), r.range(8, 12));
  g.tint(hex(0x6f7b4d)).mat(L.LEAF).quad([0, 1, 0], [W, 1, 0], [W, 1, -9], [0, 1, -9], 0, 0, 2, 2);
}

// ---------------------------------------------------------------- bridges
function bridge(g, r, kind, X) {
  // local x across the canal, y up, z toward the oncoming player
  const N = 22, hz = kind === 'sighs' ? 1.9 : 2.1, spring = 1.5;
  const crown = kind === 'sighs' ? 6.6 : 5.5;
  const under = x => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / X, 2.3)));
  const strip = (f0, f1, z, layer, tint, s, ao0, ao1, flip) => {
    g.tint(tint).mat(layer); const b = g.n;
    for (let i = 0; i <= N; i++) { const x = lerp(-X, X, i / N), a = f0(x), c = f1(x); g.a = ao0 * 255; g.vert(x, a, z, 0, 0, flip ? -1 : 1, x * s, a * s); g.a = ao1 * 255; g.vert(x, c, z, 0, 0, flip ? -1 : 1, x * s, c * s); }
    for (let i = 0; i < N; i++) { const k = b + i * 2; g.face4(k, k + 2, k + 3, k + 1); }
  };
  const slab = (f, z0, z1, layer, tint, s, ao, down) => {
    g.tint(tint, ao).mat(layer); const b = g.n;
    for (let i = 0; i <= N; i++) { const x = lerp(-X, X, i / N), e = .05, d = (f(x + e) - f(x - e)) / (2 * e); const k = clamp(d, -4, 4), sg = down ? -1 : 1; g.vert(x, f(x), z0, -k * sg, sg, 0, z0 * s, x * s); g.vert(x, f(x), z1, -k * sg, sg, 0, z1 * s, x * s); }
    for (let i = 0; i < N; i++) { const k = b + i * 2; g.face4(k, k + 1, k + 3, k + 2); }
  };
  if (kind === 'iron') {
    const dk = x => 4.35 + .55 * (1 - (x / X) ** 2), gr = hex(0x2c5a45);
    const un = x => dk(x) - .35 - 1.7 * (x / X) ** 2;
    for (const z of [hz, -hz]) {
      strip(un, x => un(x) + .22, z + .04, L.FLAT, gr, .5, .8, 1); strip(x => dk(x) - .2, x => dk(x) + .06, z + .06, L.FLAT, gr, .5, 1, 1);
      g.tint(gr).mat(L.FLAT); const n = 26;
      for (let i = 0; i <= n; i++) { const x = lerp(-X, X, i / n), y = dk(x); if (y - .2 > un(x) + .22) g.box(x - .04, un(x) + .1, z - .03, x + .04, y - .1, z + .05, 1, 15); g.box(x - .03, y, z - .03, x + .03, y + 1.1, z + .03, 1, 15); if (i < n) { const x2 = lerp(-X, X, (i + 1) / n), y2 = dk(x2); g.rod([x, y + 1.1, z], [x2, y2 + 1.1, z], .04, 4); g.rod([x, y + .6, z], [x2, y2 + .6, z], .02, 3); g.rod([x, y + .1, z], [x2, y2 + 1.05, z], .015, 3); g.rod([x, y + 1.05, z], [x2, y2 + .1, z], .015, 3); } }
    }
    slab(dk, -hz, hz, L.WOOD, C.white, .4, 1); slab(x => dk(x) - .2, -hz, hz, L.FLAT, gr, .4, .5, true);
    for (const s of [-1, 1]) { g.tint(C.stone).mat(L.STONE).box(s * X - 1.4, -1.5, -hz - .5, s * X + 1.4, 4.3, hz + .5, .32); g.mat(L.MARBLE).box(s * X - 1.5, 4.3, -hz - .6, s * X + 1.5, 4.5, hz + .6, .4); g.box(s * (X - 1.1) - .3, 4.5, hz - .1, s * (X - 1.1) + .3, 5.9, hz + .5, .4).box(s * (X - 1.1) - .3, 4.5, -hz - .5, s * (X - 1.1) + .3, 5.9, -hz + .1, .4); }
    for (let i = 0; i < 7; i++) { const x = r.range(-X * .75, X * .75); P.person(g, r, x, dk(x), r.range(-1, 1.4), r.range(-.4, .4), { cheer: r.chance(.7) }); }
    return;
  }
  const white = kind === 'white', tex = kind === 'brick' ? L.BRICK : L.STONE, tint = kind === 'brick' ? C.white : white ? hex(0xfaf6ee) : C.stone, sc = kind === 'brick' ? .42 : .32;
  if (kind === 'sighs') {
    const top = x => 12.2, X2 = X + .6;
    for (const f of [1, -1]) {
      g.push(); if (f < 0) g.rot(1, Math.PI);
      strip(under, top, hz, L.STONE, tint, .32, .75, 1); strip(under, x => under(x) + .62, hz + .12, L.MARBLE, C.stone, .5, .95, 1);
      g.tint(C.stone).mat(L.MARBLE);
      for (const [y, h, d] of [[7.3, .28, .22], [7.75, .14, .14], [11.3, .22, .24], [11.75, .35, .42]]) g.box(-X2, y, hz, X2, y + h, hz + d, .5, F.NOBACK);
      for (let i = 0; i < 30; i++) { const x = lerp(-X, X, (i + .5) / 30); g.box(x - .1, 11.5, hz, x + .1, 11.76, hz + .36, .5, F.NOBACK); }
      for (const x of [-X * .95, -X * .62, -X * .24, X * .24, X * .62, X * .95]) { g.box(x - .26, 7.9, hz, x + .26, 11.3, hz + .2, .5, F.SHELL); g.box(x - .33, 10.95, hz, x + .33, 11.3, hz + .28, .5, F.NOBACK); g.box(x - .33, 7.9, hz, x + .33, 8.2, hz + .28, .5, F.NOBACK); }
      for (const s of [-1, 1]) { const x = s * X * .43; g.tint(C.white).mat(L.GRILLE).quad([x - 1.05, 8.6, hz + .05], [x + 1.05, 8.6, hz + .05], [x + 1.05, 10.3, hz + .05], [x - 1.05, 10.3, hz + .05], 0, 0, 2, 1.6); g.tint(C.stone).mat(L.MARBLE).box(x - 1.25, 8.4, hz, x + 1.25, 8.6, hz + .22, .5, F.NOBACK).box(x - 1.25, 10.3, hz, x + 1.25, 10.5, hz + .22, .5, F.NOBACK).box(x - 1.25, 8.6, hz, x - 1.05, 10.3, hz + .16, .5, F.SHELL).box(x + 1.05, 8.6, hz, x + 1.25, 10.3, hz + .16, .5, F.SHELL); }
      g.tint(C.white).mat(L.RELIEF).quad([-1.1, 8.3, hz + .12], [1.1, 8.3, hz + .12], [1.1, 10.7, hz + .12], [-1.1, 10.7, hz + .12]);
      // segmental pediment
      g.tint(C.stone).mat(L.MARBLE); const c = g.vert(0, 12.1, hz, 0, 0, 1, 0, 0); let p = -1; for (let i = 0; i <= 14; i++) { const x = lerp(-X * .8, X * .8, i / 14), y = 12.1 + 2.2 * Math.cos(x / (X * .8) * 1.45); const q = g.vert(x, y, hz, 0, 0, 1, x * .4, y * .4); if (p >= 0) g.face3(c, q, p); p = q; }
      for (let i = 0; i < 14; i++) { const x = lerp(-X * .8, X * .8, i / 14), x2 = lerp(-X * .8, X * .8, (i + 1) / 14), y = 12.1 + 2.2 * Math.cos(x / (X * .8) * 1.45), y2 = 12.1 + 2.2 * Math.cos(x2 / (X * .8) * 1.45); g.quad([x, y, hz + .3], [x2, y2, hz + .3], [x2, y2 + .26, hz + .3], [x, y + .26, hz + .3], 0, 0, .4, .1).quad([x, y + .26, hz + .3], [x2, y2 + .26, hz + .3], [x2, y2 + .26, -hz], [x, y + .26, -hz], 0, 0, .4, 1.4).quad([x2, y2, hz + .3], [x, y, hz + .3], [x, y, hz], [x2, y2, hz], 0, 0, .3, .1); }
      g.pop();
    }
    slab(under, -hz, hz, L.STONE, C.warm, .32, .55, true);
    g.tint(C.white).mat(L.RELIEF).box(-.5, crown - .2, -hz - .3, .5, crown + .95, hz + .34, 1);
    for (const s of [-1, 1]) g.tint(C.stone).mat(L.STONE).box(s * (X + .4) - 1.6, -1.5, -hz - .3, s * (X + .4) + 1.6, 3.2, hz + .3, .32);
    return;
  }
  const dk = x => 3.1 + 3.2 * Math.pow(Math.cos(clamp(x / X, -1, 1) * 1.35), 1.0), ph = .95;
  for (const f of [1, -1]) {
    g.push(); if (f < 0) g.rot(1, Math.PI);
    strip(under, x => Math.max(under(x) + .1, dk(x)), hz, tex, tint, sc, .8, 1);
    strip(under, x => under(x) + .5, hz + .09, L.MARBLE, C.stone, .5, .9, 1); slab(under, hz, hz + .09, L.MARBLE, C.stone, .5, .7, true);
    strip(x => dk(x) - .05, x => dk(x) + .16, hz + .16, L.MARBLE, C.stone, .5, .9, 1); slab(x => dk(x) + .16, hz - .1, hz + .16, L.MARBLE, C.stone, .5, 1);
    if (white) {
      const n = Math.round(X * 2 / .42); g.tint(tint).mat(L.MARBLE);
      for (let i = 1; i < n; i++) { const x = lerp(-X, X, i / n); if (i % 9 === 0) g.box(x - .2, dk(x), hz - .28, x + .2, dk(x) + 1.18, hz + .08, .5, 31); else g.push().move(x, dk(x) + .12, hz - .1).lathe([[.09, 0], [.055, .1], [.125, .32], [.055, .6], [.09, .74]], 5, .3, .5).pop(); }
      strip(x => dk(x) + .84, x => dk(x) + 1.04, hz + .06, L.MARBLE, tint, .5, 1, 1); slab(x => dk(x) + 1.04, hz - .26, hz + .06, L.MARBLE, tint, .5, 1);
    } else {
      strip(dk, x => dk(x) + ph, hz, tex, tint, sc, .95, 1); strip(dk, x => dk(x) + ph, hz - .35, tex, tint, sc, .8, 1, true);
      strip(x => dk(x) + ph, x => dk(x) + ph + .16, hz + .08, L.MARBLE, C.stone, .5, 1, 1); slab(x => dk(x) + ph + .16, hz - .43, hz + .08, L.MARBLE, C.stone, .5, 1);
    }
    g.tint(C.white).mat(L.RELIEF).box(-.48, crown - .22, hz, .48, crown + .82, hz + .34, 1, F.NOBACK);
    g.pop();
  }
  slab(under, -hz, hz, kind === 'brick' ? L.BRICK : L.STONE, C.warm, sc, .5, true); slab(dk, -hz, hz, L.PAVE, C.white, .3, .9);
  for (const s of [-1, 1]) g.tint(C.stone).mat(L.STONE).box(s * X - 1.3, -1.5, -hz - .25, s * X + 1.3, 2.1, hz + .25, .32).box(s * X - 1.4, 2.1, -hz - .35, s * X + 1.4, 2.3, hz + .35, .32);
  for (let i = r.int(4, 7); i > 0; i--) { const x = r.range(-X * .7, X * .7); P.person(g, r, x, dk(x), hz - .75, r.range(-.4, .4), { cheer: r.chance(.75) }); }
}

// ---------------------------------------------------------------- one reach of canal
const G = new Geo(90000);
const p0 = {}, p1 = {};
export function* chunkBuilder(track, i) {
  const plan = track.plan(i), r = rng(track.seed * 53 + i * 977), g = G.reset(), s0 = plan.s0;
  const O = track.at(s0 + CHUNK / 2, 0), ox = O.x, oz = O.z;
  const facade = (a, b, side, off) => { // frame for a facade spanning s in [a,b]
    const da = side * (track.base(a) + off), db = side * (track.base(b) + off);
    track.at(side > 0 ? b : a, side > 0 ? db : da, p0); track.at(side > 0 ? a : b, side > 0 ? da : db, p1);
    const dx = p1.x - p0.x, dz = p1.z - p0.z, w = Math.hypot(dx, dz), x = dx / w, z = dz / w;
    g.stack.length = 0; g.basis(p0.x - ox, 0, p0.z - oz, x, 0, z, 0, 1, 0, -z, 0, x); return w;
  };
  let lastTint = -1;
  for (const side of [-1, 1]) {
    const quay = side < 0 ? plan.quayL : plan.quayR, off = quay ? QUAY_D : 0;
    // front row
    let widths = [], sum = 0; while (sum < CHUNK - 4) { const w = r.range(6.2, 12.5); widths.push(w); sum += w; }
    const k = CHUNK / sum; let s = s0;
    for (const w0 of widths) {
      const a = s, b = s + w0 * k; s = b; const W = facade(a, b, side, off);
      const nearBridge = plan.bridge && Math.abs((a + b) / 2 - plan.sb) < w0 * .5 + 3;
      if (!quay && !nearBridge && r.chance(.08)) garden(g, r, W);
      else {
        let c = r.int(0, WALLS.length - 1); if (c === lastTint) c = (c + 5) % WALLS.length; lastTint = c;
        const hgt = plan.bridge === 'sighs' && nearBridge ? 15.5 : r.range(9.4, 14.4) + (r.chance(.15) ? 2 : 0) + (quay ? .8 : 0);
        building(g, r, W, hgt, { quay, tint: WALLS[c], brick: r.chance(.17) });
      }
      yield;
    }
    // rooftops behind
    s = s0; while (s < s0 + CHUNK - 3) { const w = r.range(9, 15); const W = facade(s, Math.min(s + w, s0 + CHUNK), side, off + 12); if (r.chance(.85)) backBuilding(g, r, W, r.range(13, 18.5), 0); s += w; }
    if (quay) {
      // paving, coping and promenade life
      const n = 12, hwAt = q => side * track.base(q);
      g.stack.length = 0; g.basis(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
      const pt = (q, d, y) => { track.at(q, hwAt(q) + side * d, p0); return [p0.x - ox, y, p0.z - oz]; };
      for (let j = 0; j < n; j++) {
        const a = s0 + CHUNK * j / n, b = s0 + CHUNK * (j + 1) / n, f = side > 0, y = QUAY_Y, u = a * .3, v = b * .3;
        const q = (A, B, D, E, ...uv) => f ? g.quad(A, B, D, E, ...uv) : g.quad(B, A, E, D, ...uv);
        g.tint(C.white).mat(L.PAVE); q(pt(a, .5, y), pt(a, QUAY_D + .6, y), pt(b, QUAY_D + .6, y), pt(b, .5, y), 0, u, 1.7, v);
        g.tint(C.stone).mat(L.MARBLE); q(pt(a, -.08, y + .03), pt(a, .5, y + .03), pt(b, .5, y + .03), pt(b, -.08, y + .03), 0, u, .2, v);
        q(pt(b, -.08, y - .22), pt(a, -.08, y - .22), pt(a, -.08, y + .03), pt(b, -.08, y + .03), v, 0, u, .1);
        g.tint(C.stone, .85).mat(L.STONE); q(pt(b, 0, -1.5), pt(a, 0, -1.5), pt(a, 0, y - .2), pt(b, 0, y - .2), v, -.5, u, .3);
      }
      const put = (sv, d) => { track.at(sv, side * (track.base(sv) + d), p0); const zx = -side * Math.cos(p0.th), zz = -side * Math.sin(p0.th); g.stack.length = 0; g.basis(p0.x - ox, 0, p0.z - oz, zz, 0, -zx, 0, 1, 0, zx, 0, zz); };
      const clear = q => !plan.bridge || Math.abs(q - plan.sb) > 4.5;
      const cafe = r.chance(.75), uc = r.pick(C.umb);
      for (let q = s0 + 3; q < s0 + CHUNK - 2; q += r.range(3.4, 5.2)) {
        if (!clear(q)) continue; const y = QUAY_Y;
        const what = r();
        if (cafe && what < .52) { put(q, 2.0); P.umbrella(g, r, 0, y, 0, r.chance(.75) ? uc : r.pick(C.umb)); P.table(g, r, 0, y, .1); }
        else if (what < .64) { put(q, 1.1); P.lamp(g, 0, y, 0); }
        else if (what < .74) { put(q, 2.2); P.tree(g, r, 0, y, 0, r.range(3.8, 5)); g.tint(C.stone).mat(L.MARBLE).cyl(0, 0, y, y + .4, .7, .7, 8, true); }
        else if (what < .84) { put(q, .9); P.planter(g, r, -.6, y, 0); P.planter(g, r, .6, y, 0, .28); }
        else { put(q, 1.2); g.tint(hex(0xb08a5a)).mat(L.WOOD).box(-.6, y, -.4, .1, y + .5, .3, 1).box(.2, y, -.3, .8, y + .42, .3, 1); P.blooms(g, r, -.5, y + .5, -.3, .7, y + .6, .2, 16, r.pick([C.flower[4], C.flower[0], C.green]), .3, .12); }
        if (r.chance(.75)) { put(q + 1.6, r.range(.9, 3.8)); P.person(g, r, 0, y, 0, r.range(-1.2, 1.2), { cheer: r.chance(.45) }); }
      }
      for (let q = s0 + 2; q < s0 + CHUNK; q += 8) { put(q, .3); g.tint(C.iron).mat(L.FLAT).cyl(0, 0, QUAY_Y, QUAY_Y + .4, .13, .17, 7, true); }
      yield;
    }
    // mooring poles hug the wall
    g.stack.length = 0; g.basis(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
    for (let q = s0 + r.range(1, 8); q < s0 + CHUNK; q += r.range(5, 17)) { if (plan.bridge && Math.abs(q - plan.sb) < 7) continue; track.at(q, side * (track.base(q) - .32), p0); const st = r.chance(.4), h = r.range(2.4, 3.9); P.pole(g, r, p0.x - ox, p0.z - oz, h, st); if (r.chance(.45)) { track.at(q + .8, side * (track.base(q) - .3), p0); P.pole(g, r, p0.x - ox, p0.z - oz, h + r.range(-.5, .4), st); } }
    yield;
  }
  // things strung across
  const jumps = [plan, i > 0 ? track.plan(i - 1) : null].filter(q => q?.ramp);
  const across = (s, y0, y1, kind) => {
    if (jumps.some(q => s > q.ramp.s - 24 && s < q.sb + 34)) return; // keep the flight path clear
    const hl = track.base(s) + (plan.quayL ? QUAY_D : 0) - .1, hr = track.base(s) + (plan.quayR ? QUAY_D : 0) - .1;
    track.at(s, -hl, p0); const a = [p0.x - ox, y0, p0.z - oz], th = p0.th; track.at(s + r.range(-3, 3), hr, p1); const b = [p1.x - ox, y1, p1.z - oz];
    g.stack.length = 0; g.basis(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1); g.tint(C.iron).mat(L.FLAT);
    const pts = g.cable(a, b, r.range(.5, 1.1), 10); // cloth faces down the canal
    g.m[6] = -Math.sin(th); g.m[8] = Math.cos(th); const keep = g.m; g.m = [1, 0, 0, 0, 1, 0, -Math.sin(th), 0, Math.cos(th), 0, 0, 0];
    // positions are already absolute, so only the normal column matters
    P.hang(g, r, pts, kind); g.m = keep;
  };
  if (plan.over === 'bunting') for (let q = s0 + 6; q < s0 + CHUNK - 4; q += r.range(9, 14)) { const y = r.range(8, 9.6); across(q, y, y + r.range(-.6, .6), 'bunting'); }
  if (plan.over === 'laundry') for (let q = s0 + 7; q < s0 + CHUNK - 5; q += r.range(13, 22)) { if (plan.bridge && Math.abs(q - plan.sb) < 9) continue; const y = r.range(8.6, 10.4); across(q, y, y + r.range(-.5, .5), 'laundry'); }
  if (plan.over === 'lights') for (let q = s0 + 5; q < s0 + CHUNK - 3; q += r.range(9, 13)) { const y = r.range(7.6, 8.8); across(q, y, y, 'lights'); }
  yield;
  if (plan.bridge) {
    track.at(plan.sb, 0, p0); const cs = Math.cos(p0.th), sn = Math.sin(p0.th);
    g.stack.length = 0; g.basis(p0.x - ox, 0, p0.z - oz, cs, 0, sn, 0, 1, 0, -sn, 0, cs);
    bridge(g, r, plan.bridge, track.base(plan.sb) + .35);
  }
  yield;
  const geo = g.build();
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 56);
  return { geo, ox, oz };
}

function towerGeo() {
  const g = new Geo(3000), w = 3.2;
  g.tint(C.white).mat(L.BRICK).box(-w, 0, -w, w, 30, w, .25, 15);
  g.tint(C.warm); for (const x of [-1.6, 0, 1.6]) for (const [rx] of [[0], [1], [2], [3]]) { g.push().rot(1, rx * Math.PI / 2); g.tint(hex(0xc9805e), .8).mat(L.BRICK).box(x - .35, 4, w, x + .35, 28, w + .12, .25, 13); g.pop(); }
  g.tint(C.stone).mat(L.MARBLE).box(-w - .4, 30, -w - .4, w + .4, 31, w + .4, .3);
  for (let k = 0; k < 4; k++) { g.push().rot(1, k * Math.PI / 2); g.tint(hex(0x1a1613), .5).mat(L.FLAT).wall(-w + .4, 31, w - .4, 35, w - .5, .3); g.tint(C.stone).mat(L.MARBLE); for (const x of [-2.9, -1, 1, 2.9]) g.box(x - .25, 31, w - .5, x + .25, 34, w, .3, 15); for (const x of [-1.95, 0, 1.95]) arch(g, x, 32.6, 1.4, .7, w - .5, w, .25, 5); g.pop(); }
  g.box(-w - .4, 35, -w - .4, w + .4, 36, w + .4, .3); g.tint(hex(0xd9805a)).mat(L.BRICK).box(-w + .3, 36, -w + .3, w - .3, 39, w - .3, .25, 15); g.tint(C.stone).mat(L.MARBLE).box(-w, 39, -w, w, 39.5, w, .3);
  g.tint(hex(0x8fd0b4)).mat(L.BARGE).push().move(0, 39.5, 0).rot(1, Math.PI / 4).lathe([[4.1, 0], [.06, 11]], 4, 3, .2).pop();
  g.tint(hex(0xf0c24a)).mat(L.FLAT).ball(0, 50.6, 0, .35, .7, .35, 6, 4);
  return g.build();
}

export class City {
  constructor(track, scene) {
    this.track = track; this.scene = scene; this.live = new Map(); this.job = null; this.towers = new Map(); this.towerGeo = towerGeo();
    this.ahead = 7; this.behind = 2; this.dirty = true;
  }
  clear() { for (const c of this.live.values()) this.drop(c); this.live.clear(); for (const t of this.towers.values()) this.scene.remove(t); this.towers.clear(); this.job = null; }
  drop(m) { this.scene.remove(m); m.geometry.dispose(); const k = m.userData.mats; k.main.dispose(); k.low.dispose(); k.depth.dispose(); }
  finish(i, res, instant) {
    const m = solidMesh(res.geo); m.userData.mats.u.uWet.value = 1; m.position.set(res.ox, 0, res.oz); m.updateMatrixWorld(); m.matrixAutoUpdate = false;
    m.userData.mats.u.uRise.value = instant ? 1 : 0.02; this.live.set(i, m); this.scene.add(m); this.dirty = true;
  }
  buildNow(i) { const it = chunkBuilder(this.track, i); let s; while (!(s = it.next()).done); this.finish(i, s.value, true); }
  update(s, dt, budgetMs = 3) {
    const c = Math.floor(s / CHUNK), lo = c - this.behind, hi = c + this.ahead;
    for (const [i, m] of this.live) { if (i < lo) { this.drop(m); this.live.delete(i); } else { const u = m.userData.mats.u.uRise; if (u.value < 1) { u.value = Math.min(1, u.value + dt * .9); this.dirty = true; } } }
    for (let i = c - 1; i <= c + 14; i++) if (i >= 0 && !this.towers.has(i) && this.track.plan(i).tower) {
      const p = this.track.plan(i), r = rng(i * 7 + 3), side = r.chance(.5) ? 1 : -1, w = this.track.at(p.s0 + 32, side * r.range(33, 40));
      const t = solidMesh(this.towerGeo); t.position.set(w.x, 0, w.z); t.rotation.y = -w.th; t.updateMatrixWorld(); this.scene.add(t); this.towers.set(i, t);
    }
    for (const [i, t] of this.towers) if (i < c - 2) { this.scene.remove(t); this.towers.delete(i); }
    const t0 = performance.now();
    do {
      if (!this.job) { let i = lo; while (i <= hi && (i < 0 || this.live.has(i))) i++; if (i > hi) return; this.job = { i, it: chunkBuilder(this.track, i) }; }
      const st = this.job.it.next();
      if (st.done) { this.finish(this.job.i, st.value, false); this.job = null; }
    } while (performance.now() - t0 < budgetMs);
  }
}
