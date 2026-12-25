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
    // soft shade where things meet
    this.ao = mk(`uniform sampler2D tDepth; uniform vec2 px,uNF,uTan; float lz(vec2 u){ float z=texture2D(tDepth,u).r*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); } vec3 pos(vec2 u){ float z=lz(u); return vec3((u*2.-1.)*uTan*z,-z); }
      void main(){ vec3 p=pos(vUv); float z=-p.z; if(z>170.){ gl_FragColor=vec4(1.); return; } vec3 a=pos(vUv+vec2(px.x,0.))-p,b=p-pos(vUv-vec2(px.x,0.)),c=pos(vUv+vec2(0.,px.y))-p,d=p-pos(vUv-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float R=1.1+z*.035, rr=clamp(R/z,.012,.16), o=0., an=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<9;i++){ float f=(float(i)+.6)/9.; an+=2.39996; vec2 q=vUv+vec2(cos(an),sin(an))*f*rr*.5/uTan; vec3 v=pos(q)-p; float l=dot(v,v); o+=max(0.,dot(v,n)-.012*z)/(l+.05*R)*max(0.,1.-l/(R*R*1.6)); }
        gl_FragColor=vec4(max(0.,1.-o*.3*R)*smoothstep(170.,90.,z)+smoothstep(90.,170.,z)); }`, { tDepth: FX.tDepth, uNF: FX.uNF, px: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2(1, 1) } });
    // the lens: far things melt a little, and the edges of the picture streak with speed
    const COC = `uniform vec4 uDof; uniform float uRush; float coc(float z){ return max(clamp((z-uDof.x)/uDof.y,0.,1.),clamp((uDof.z-z)/max(uDof.z,.01),0.,1.)); }`, DU = { uDof: { value: new THREE.Vector4(60, 260, 0, 1) }, uRush: { value: 0 } };
    this.dofA = mk(`uniform sampler2D t,tDepth; uniform vec2 px,uNF; ${COC} float lz(vec2 u){ float z=texture2D(tDepth,u).r*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); } void main(){ vec3 c=texture2D(t,vUv-px*.5).rgb+texture2D(t,vUv+px*.5).rgb+texture2D(t,vUv+vec2(px.x,-px.y)*.5).rgb+texture2D(t,vUv+vec2(-px.x,px.y)*.5).rgb; gl_FragColor=vec4(min(c*.25,vec3(9.)),coc(lz(vUv))); }`, { t: { value: null }, tDepth: FX.tDepth, uNF: FX.uNF, px: { value: new THREE.Vector2() }, ...DU });
    this.dofB = mk(`uniform sampler2D t; uniform float asp; ${COC} void main(){ vec4 m=texture2D(t,vUv); vec2 v=vUv-.5; float ed=uRush*smoothstep(.2,.62,length(v*vec2(1.,.8))), k=max(m.a,ed); vec3 c=m.rgb*(k+.05); float w=k+.05; float an=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(k>.02) for(int i=0;i<14;i++){ float f=sqrt((float(i)+.5)/14.); an+=2.39996; vec2 o=vec2(cos(an)/asp,sin(an))*f*uDof.w*m.a+v*(float(i)/6.5-1.)*ed*.05; vec4 s=texture2D(t,vUv+o); float q=max(s.a,ed)*step(.02,max(s.a,ed))+.004; c+=s.rgb*q; w+=q; } gl_FragColor=vec4(c/w,k); }`, { t: { value: null }, asp: { value: 1 }, ...DU }); this.DU = DU;
    this.final = mk(`uniform sampler2D t,tB,tR,tDepth,tA,tD; uniform vec2 px,uNF; uniform float uBloom,uRay,uInk,uExp,uTime,uWater,uHurt,uSat,uVig,uWarm,uSharp,uAO,uLens; uniform vec3 uRayCol,uWCol;
      float lz(vec2 u){ float z=texture2D(tDepth,u).r*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
      // film curve: deep but open shadows, bright things roll off to cream
      vec3 tone(vec3 c){ c=max(c*uExp,0.); float ex=max(0.,c.g-max(c.r,c.b)); c.r+=ex*.3; c.g-=ex*.14; vec3 a=c*(2.51*c+.05)/(c*(2.43*c+.59)+.11); return clamp(a,0.,1.); }
      float lu(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); return l/(1.+l); }
      // smooths stair-stepped edges, and sharpens everything that is not an edge
      vec3 crisp(vec2 uv){ vec3 m=texture2D(t,uv).rgb; vec2 h=px*.7; vec3 A=texture2D(t,uv-h).rgb,B=texture2D(t,uv+vec2(h.x,-h.y)).rgb,C=texture2D(t,uv+vec2(-h.x,h.y)).rgb,D=texture2D(t,uv+h).rgb; float a=lu(A),b=lu(B),c=lu(C),d=lu(D),l=lu(m); float lo=min(l,min(min(a,b),min(c,d))),hi=max(l,max(max(a,b),max(c,d))),k=smoothstep(.1,.26,(hi-lo)/(hi+.06));
        vec3 av=(A+B+C+D)*.25, s=clamp(m+(m-av)*uSharp,min(min(A,B),min(C,D))*.86,max(max(A,B),max(C,D))*1.12); if(k<=0.) return s;
        vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)); g=clamp(g*r,-6.,6.)*px; vec3 e=.5*(texture2D(t,uv-g*.1667).rgb+texture2D(t,uv+g*.1667).rgb),f=e*.5+.25*(texture2D(t,uv-g*.5).rgb+texture2D(t,uv+g*.5).rgb); float q=lu(f); return mix(s,q<lo||q>hi?e:f,k); }
      void main(){ vec2 uv=vUv; if(uWater>.5) uv+=vec2(sin(uv.y*22.+uTime*2.1),cos(uv.x*19.+uTime*1.7))*.0022;
        float z=lz(uv); vec3 c=crisp(uv);
        if(uAO>0.){ vec2 o=px*1.5; float a=(texture2D(tA,uv+o).r+texture2D(tA,uv-o).r+texture2D(tA,uv+vec2(o.x,-o.y)).r+texture2D(tA,uv+vec2(-o.x,o.y)).r)*.25; c*=mix(vec3(1.),mix(vec3(.10,.07,.05),vec3(1.),a),uAO); }
        if(uInk>0.){ vec2 o=px; float a=lz(uv+vec2(o.x,0.)),b=lz(uv-vec2(o.x,0.)),d=lz(uv+vec2(0.,o.y)),e=lz(uv-vec2(0.,o.y)); float g=max(a+b-2.*z,d+e-2.*z)/z; float k=smoothstep(.035,.14,g)*(1.-smoothstep(28.,120.,z)); c*=1.-k*uInk*vec3(.72,.8,.86); }
        if(uLens>0.){ vec4 d=texture2D(tD,uv); c=mix(c,d.rgb,smoothstep(.06,.5,d.a)*uLens); }
        if(uWater>.5){ float f=1.-exp(-z*.011); c*=mix(vec3(1.),vec3(.42,.86,.9),.75); c=mix(c,uWCol,f); }
        c+=texture2D(tB,uv).rgb*uBloom; vec3 r=texture2D(tR,vUv).rgb; c+=r*uRayCol*uRay*(1.-.6*exp(-z*.02));
        c=tone(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); c=mix(c,vec3(l)*vec3(1.03,1.,.94),smoothstep(.5,.98,l)*.5); c=mix(c,c*c*(3.-2.*c),.28); c*=mix(mix(vec3(.985,.99,1.04),vec3(1.03,1.01,.95),smoothstep(.05,.85,l)),mix(vec3(1.03,.995,1.),vec3(1.02,1.,.96),smoothstep(.05,.8,l)),uWarm);
        vec2 v=vUv-.5; c*=1.-dot(v,v)*uVig; c=mix(c,vec3(.75,.08,.05),uHurt*smoothstep(.15,.5,dot(v,v)*1.4));
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/170.; gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, tB: { value: null }, tR: { value: null }, tA: { value: null }, tD: { value: null }, tDepth: FX.tDepth, uNF: FX.uNF, px: { value: new THREE.Vector2() }, uBloom: { value: 0.22 }, uRay: { value: 0.5 }, uInk: { value: 0 }, uAO: { value: 0 }, uLens: { value: 0 }, uExp: { value: 1.0 }, uTime: U.uTime, uWater: { value: 0 }, uSharp: { value: 0.5 }, uHurt: { value: 0 }, uSat: { value: 1 }, uVig: { value: 0.7 }, uWarm: { value: 0 }, uRay2: { value: 0 }, uRayCol: { value: new THREE.Color(1, 0.84, 0.55) }, uWCol: { value: new THREE.Color('#1f6f78') } });
    this.setQ(Q);
  }
  setQ(Q) { this.Q = Q; this.final.uniforms.uSharp.value = Q.sharp; this.size(this.w || 2, this.h || 2, true); }
  size(w, h, force) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (!force && w === this.w && h === this.h) return; this.w = w; this.h = h; this.all?.forEach((t) => t.dispose());
    const small = this.small ??= !!this.r.getContext().getExtension('EXT_color_buffer_float'), rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, ...(small ? { format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' } : {}), depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); // half the memory traffic of RGBA16F
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.main = rt(w, h, { depthBuffer: true, depthTexture: dt, samples: this.Q.msaa || 0 }); this.fx = rt(w, h, { depthBuffer: true });
    this.dn = []; this.upT = []; for (let i = 1; i <= this.Q.bloomN; i++) { this.dn.push(rt(w >> i, h >> i)); this.upT.push(rt(w >> i, h >> i)); }
    this.ra = rt(w / 4, h / 4); this.rb = rt(w / 4, h / 4); this.aoT = this.Q.ao ? rt(w / 2, h / 2, { format: THREE.RGBAFormat, internalFormat: null, type: THREE.UnsignedByteType }) : null; this.dA = this.dB = null; if (this.Q.lens) { const o = { format: THREE.RGBAFormat, internalFormat: null }; this.dA = rt(w / 2, h / 2, o); this.dB = rt(w / 2, h / 2, o); } this.all = [this.main, this.fx, ...this.dn, ...this.upT, this.ra, this.rb, this.aoT, this.dA, this.dB].filter(Boolean);
    FX.tDepth.value = dt; FX.uRes.value.set(w, h); this.final.uniforms.px.value.set(1 / w, 1 / h);
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.cam); }
  render(scene, fx, cam, sunScreen) {
    const r = this.r, Q = this.Q; FX.uNF.value.set(cam.near, cam.far); FX.uP.value.copy(cam.projectionMatrix); FX.uPI.value.copy(cam.projectionMatrixInverse); FX.uCamW.value.copy(cam.matrixWorld);
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); this.info = { tri: r.info.render.triangles, calls: r.info.render.calls };
    this.copy.uniforms.t.value = this.main.texture; r.setRenderTarget(this.fx); r.clear(); this.pass(this.copy, this.fx); FX.tScene.value = this.main.texture; r.render(fx, cam); this.info.tri += r.info.render.triangles; this.info.calls += r.info.render.calls;
    const D = this.down.uniforms, F = this.final.uniforms;
    let src = this.fx.texture, n = this.dn.length; for (let i = 0; i < n; i++) { D.first.value = i ? 0 : 1; D.t.value = src; D.px.value.set((1 << i) / this.w, (1 << i) / this.h); this.pass(this.down, this.dn[i]); src = this.dn[i].texture; }
    const P = this.up.uniforms; let u = this.dn[n - 1].texture; for (let i = n - 2; i >= 0; i--) { P.t.value = u; P.t2.value = this.dn[i].texture; P.k.value = 0.92; P.px.value.set((2 << (i + 1)) / this.w, (2 << (i + 1)) / this.h); this.pass(this.up, this.upT[i]); u = this.upT[i].texture; }
    F.tB.value = u; if (sunScreen.k > 0.01 && Q.rays) { const m = this.rayM.uniforms, b = this.rayB.uniforms; m.t.value = this.main.texture; m.tDepth.value = FX.tDepth.value; m.sun.value.copy(sunScreen.p); m.asp.value = this.w / this.h; this.pass(this.rayM, this.ra); b.sun.value.copy(sunScreen.p); b.t.value = this.ra.texture; b.len.value = 0.85; this.pass(this.rayB, this.rb); b.t.value = this.rb.texture; b.len.value = 0.18; this.pass(this.rayB, this.ra); F.tR.value = this.ra.texture; F.uRay.value = sunScreen.k; } else F.uRay.value = 0, F.tR.value = this.ra.texture;
    if (this.aoT) { const a = this.ao.uniforms; a.px.value.set(2 / this.w, 2 / this.h); const ty = Math.tan(cam.fov * Math.PI / 360); a.uTan.value.set(ty * cam.aspect, ty); this.pass(this.ao, this.aoT); F.tA.value = this.aoT.texture; F.uAO.value = this.aoK ?? 0.85; } else F.uAO.value = 0;
    if (this.dA && this.lens > 0.01) { const a = this.dofA.uniforms, b = this.dofB.uniforms; a.t.value = this.fx.texture; a.px.value.set(1 / this.w, 1 / this.h); this.pass(this.dofA, this.dA); b.t.value = this.dA.texture; b.asp.value = this.w / this.h; this.pass(this.dofB, this.dB); F.tD.value = this.dB.texture; F.uLens.value = this.lens; } else F.uLens.value = 0;
    F.t.value = this.fx.texture; this.pass(this.final, null);
  }
}
