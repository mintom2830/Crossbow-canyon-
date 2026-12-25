// Frame pipeline: opaque -> refracting/transparent layer -> bloom, god rays, ink lines, grade.
import * as THREE from 'three';
import { U } from './materials.js';

export const FX = { tScene: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNF: { value: new THREE.Vector2(0.2, 9000) }, uPI: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() } };
export const GLSL_FX = /* glsl */`
uniform sampler2D tScene,tDepth; uniform vec2 uRes,uNF; uniform mat4 uPI,uP,uCamW;
float linZ(float d){ float z=d*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
float sceneZ(vec2 uv){ return linZ(texture2D(tDepth,uv).r); }
#define FX_DEPTH vec2 suv=gl_FragCoord.xy/uRes; float sz=sceneZ(suv), fz=linZ(gl_FragCoord.z); if(sz<fz-.01-fz*.0005) discard;
`;
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false });

export class Pipeline {
  constructor(r, Q) {
    this.r = r; this.Q = Q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.copy = mk('uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,vUv); }', { t: { value: null } });
    this.down = mk(`uniform sampler2D t; uniform vec2 px; uniform float first; void main(){ vec3 a=texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px).rgb; vec3 b=texture2D(t,vUv).rgb; vec3 c=a*.2+b*.2; if(first>.5){ c=min(c,vec3(7.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.05,2.4,l); } gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = mk(`uniform sampler2D t,t2; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ float w=(2.-abs(float(i)))*(2.-abs(float(j)))/16.; c+=texture2D(t,vUv+px*vec2(i,j)*1.3).rgb*w; } gl_FragColor=vec4(c*k+texture2D(t2,vUv).rgb,1.); }`, { t: { value: null }, t2: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.rayM = mk(`uniform sampler2D t,tDepth; uniform vec2 sun; uniform float asp; void main(){ float d=texture2D(tDepth,vUv).r; vec3 c=texture2D(t,vUv).rgb; vec2 v=(vUv-sun)*vec2(asp,1.); float g=exp(-dot(v,v)*4.2); gl_FragColor=vec4(d>=.99999?min(c,vec3(3.))*g:vec3(0.),1.); }`, { t: { value: null }, tDepth: { value: null }, sun: { value: new THREE.Vector2() }, asp: { value: 1 } });
    this.rayB = mk(`uniform sampler2D t; uniform vec2 sun; uniform float len; void main(){ vec2 d=(sun-vUv)*len/14.; vec2 p=vUv; vec3 c=vec3(0.); float w=1.,s=0.; p+=d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5); for(int i=0;i<14;i++){ vec2 q=clamp(p,0.,1.); c+=texture2D(t,q).rgb*w; s+=w; w*=.94; p+=d; } gl_FragColor=vec4(c/s,1.); }`, { t: { value: null }, sun: { value: new THREE.Vector2() }, len: { value: 0.5 } });
    this.final = mk(`uniform sampler2D t,tB,tR,tH,tDepth; uniform vec2 px,uNF; uniform float uBloom,uRay,uInk,uExp,uTime,uWater,uDof,uFocus,uHurt,uSat,uVig,uWarm; uniform vec3 uRayCol,uWCol;
      float lz(vec2 u){ float z=texture2D(tDepth,u).r*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
      vec3 tone(vec3 c){ c*=uExp; vec3 a=c*(2.51*c+.08)/(c*(2.43*c+.62)+.12); float l=dot(c,vec3(.25,.65,.1)); vec3 soft=1.-exp(-c*1.18); return clamp(mix(a,soft,.42),0.,1.); }
      void main(){ vec2 uv=vUv; if(uWater>.5) uv+=vec2(sin(uv.y*22.+uTime*2.1),cos(uv.x*19.+uTime*1.7))*.0022;
        float z=lz(uv); vec3 c=texture2D(t,uv).rgb;
        ${'' /* gentle lens softness: far haze and very near foreground */}
        #ifdef DOF
        { float coc=max(smoothstep(uFocus*40.+300.,uFocus*90.+1800.,z)*.4, 1.-smoothstep(uFocus*.18,uFocus*.42,z)); c=mix(c,texture2D(tH,uv).rgb,clamp(coc*uDof,0.,1.)); }
        #endif
        #ifdef INK
        { vec2 o=px*INK; float a=lz(uv+vec2(o.x,0.)),b=lz(uv-vec2(o.x,0.)),d=lz(uv+vec2(0.,o.y)),e=lz(uv-vec2(0.,o.y)); float g=max(a+b-2.*z,d+e-2.*z)/z; float k=smoothstep(.035,.14,g)*(1.-smoothstep(28.,120.,z)); c*=1.-k*uInk*vec3(.72,.8,.86); }
        #endif
        if(uWater>.5){ float f=1.-exp(-z*.011); c*=mix(vec3(1.),vec3(.42,.86,.9),.75); c=mix(c,uWCol,f); }
        c+=texture2D(tB,uv).rgb*uBloom; vec3 r=texture2D(tR,vUv).rgb; c+=r*uRayCol*uRay*(1.-.6*exp(-z*.02));
        c=tone(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); c=mix(c,c*c*(3.-2.*c),.22); c*=mix(mix(vec3(.985,.99,1.04),vec3(1.035,1.012,.95),smoothstep(.05,.85,l)),mix(vec3(1.03,1.,.95),vec3(1.075,1.02,.885),smoothstep(.05,.8,l)),uWarm);
        vec2 v=vUv-.5; c*=1.-dot(v,v)*uVig; c=mix(c,vec3(.75,.08,.05),uHurt*smoothstep(.15,.5,dot(v,v)*1.4));
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, tB: { value: null }, tR: { value: null }, tH: { value: null }, tDepth: FX.tDepth, uNF: FX.uNF, px: { value: new THREE.Vector2() }, uBloom: { value: 0.3 }, uRay: { value: 0.5 }, uInk: { value: 0.5 }, uExp: { value: 0.84 }, uTime: U.uTime, uWater: { value: 0 }, uDof: { value: 0.8 }, uFocus: { value: 6 }, uHurt: { value: 0 }, uSat: { value: 1.08 }, uVig: { value: 0.42 }, uWarm: { value: 0 }, uRay2: { value: 0 }, uRayCol: { value: new THREE.Color(1, 0.9, 0.65) }, uWCol: { value: new THREE.Color('#1f7f8f') } });
    this.setQ(Q);
  }
  setQ(Q) { this.Q = Q; this.final.defines = {}; if (Q.dof) this.final.defines.DOF = 1; if (Q.ink) this.final.defines.INK = '1.0'; this.final.needsUpdate = true; this.size(this.w || 2, this.h || 2, true); }
  size(w, h, force) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (!force && w === this.w && h === this.h) return; this.w = w; this.h = h; this.all?.forEach((t) => t.dispose());
    const small = this.small ??= !!this.r.getContext().getExtension('EXT_color_buffer_float'), rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, ...(small ? { format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' } : {}), depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); // half the memory traffic of RGBA16F
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.main = rt(w, h, { depthBuffer: true, depthTexture: dt, samples: this.Q.msaa || 0 }); this.fx = rt(w, h, { depthBuffer: true });
    this.half = this.Q.dof ? rt(w / 2, h / 2) : null; this.half2 = this.Q.dof ? rt(w / 4, h / 4) : null; this.dn = []; this.upT = []; for (let i = 1; i <= this.Q.bloomN; i++) { this.dn.push(rt(w >> i, h >> i)); this.upT.push(rt(w >> i, h >> i)); }
    this.ra = rt(w / 4, h / 4); this.rb = rt(w / 4, h / 4); this.all = [this.main, this.fx, this.half, this.half2, ...this.dn, ...this.upT, this.ra, this.rb].filter(Boolean);
    FX.tDepth.value = dt; FX.uRes.value.set(w, h); this.final.uniforms.px.value.set(1 / w, 1 / h);
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); }
  render(scene, fx, cam, sunScreen) {
    const r = this.r, Q = this.Q; FX.uNF.value.set(cam.near, cam.far); FX.uP.value.copy(cam.projectionMatrix); FX.uPI.value.copy(cam.projectionMatrixInverse); FX.uCamW.value.copy(cam.matrixWorld);
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); this.info = { tri: r.info.render.triangles, calls: r.info.render.calls };
    this.copy.uniforms.t.value = this.main.texture; r.setRenderTarget(this.fx); r.clear(); this.pass(this.copy, this.fx); FX.tScene.value = this.main.texture; r.render(fx, cam); this.info.tri += r.info.render.triangles; this.info.calls += r.info.render.calls;
    const D = this.down.uniforms, F = this.final.uniforms;
    if (this.half) { D.first.value = 0; D.t.value = this.fx.texture; D.px.value.set(1 / this.w, 1 / this.h); this.pass(this.down, this.half); D.t.value = this.half.texture; D.px.value.set(2.4 / this.w, 2.4 / this.h); this.pass(this.down, this.half2); D.t.value = this.half2.texture; D.px.value.set(4.5 / this.w, 4.5 / this.h); this.pass(this.down, this.half); F.tH.value = this.half.texture; }
    let src = this.fx.texture, n = this.dn.length; for (let i = 0; i < n; i++) { D.first.value = i ? 0 : 1; D.t.value = src; D.px.value.set((1 << i) / this.w, (1 << i) / this.h); this.pass(this.down, this.dn[i]); src = this.dn[i].texture; }
    const P = this.up.uniforms; let u = this.dn[n - 1].texture; for (let i = n - 2; i >= 0; i--) { P.t.value = u; P.t2.value = this.dn[i].texture; P.k.value = 0.92; P.px.value.set((2 << (i + 1)) / this.w, (2 << (i + 1)) / this.h); this.pass(this.up, this.upT[i]); u = this.upT[i].texture; }
    F.tB.value = u; if (sunScreen.k > 0.01 && Q.rays) { const m = this.rayM.uniforms, b = this.rayB.uniforms; m.t.value = this.main.texture; m.tDepth.value = FX.tDepth.value; m.sun.value.copy(sunScreen.p); m.asp.value = this.w / this.h; this.pass(this.rayM, this.ra); b.sun.value.copy(sunScreen.p); b.t.value = this.ra.texture; b.len.value = 0.85; this.pass(this.rayB, this.rb); b.t.value = this.rb.texture; b.len.value = 0.18; this.pass(this.rayB, this.ra); F.tR.value = this.ra.texture; F.uRay.value = sunScreen.k; } else F.uRay.value = 0, F.tR.value = this.ra.texture;
    F.t.value = this.fx.texture; this.pass(this.final, null);
  }
}
