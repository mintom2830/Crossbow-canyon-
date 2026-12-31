// The canal surface. A GPU height-field carries every boat's wake and foam in a
// window that scrolls with the player; the surface mesh fans out from the camera.
import * as THREE from 'three';
import { U, LIGHT_GLSL, fsMaterial, fsPass, makeRT } from './core.js';
import { L } from './textures.js';

const SPAN = 100, MAXB = 10, MAXS = 10;

// Gentle ambient swell, shared by the shader and by floating bodies.
const SWELL = [[0.31, 0.62, 1.25, 0.042], [-0.57, 0.71, 1.7, 0.030], [0.95, 0.22, 2.1, 0.022], [1.35, -1.1, 2.9, 0.012]];
export function swell(x, z, t) { let h = 0; for (const [a, b, w, k] of SWELL) h += k * Math.sin(a * x + b * z + w * t); return h; }
const SWELL_GLSL = `vec3 swell(vec2 p,float t){ vec3 r=vec3(0.); float c;
${SWELL.map(([a, b, w, k]) => `c=${a.toFixed(3)}*p.x+${b.toFixed(3)}*p.y+${w.toFixed(3)}*t; r+=${k.toFixed(4)}*vec3(sin(c),${a.toFixed(3)}*cos(c),${b.toFixed(3)}*cos(c));`).join('\n')}
return r; }`;

export class Water {
  constructor(renderer, scene, q) {
    this.r = renderer; this.N = q.sim;
    const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.a = makeRT(this.N, this.N, opt); this.b = makeRT(this.N, this.N, opt);
    this.org = new THREE.Vector2(); this.acc = 0; this.splash = [];
    const zero = fsMaterial('void main(){ o=vec4(0.); }'); this.zero = zero;
    fsPass(renderer, zero, this.a); fsPass(renderer, zero, this.b);
    this.simU = {
      uPrev: { value: null }, uShift: { value: new THREE.Vector2() }, uOrg: { value: this.org }, uTime: U.uTime,
      uB: { value: Array.from({ length: MAXB }, () => new THREE.Vector4()) }, uBv: { value: Array.from({ length: MAXB }, () => new THREE.Vector4()) },
      uS: { value: Array.from({ length: MAXS }, () => new THREE.Vector4()) }, uNB: { value: 0 }, uNS: { value: 0 },
    };
    this.sim = fsMaterial(/* glsl */`
      uniform sampler2D uPrev; uniform vec2 uShift, uOrg; uniform float uTime; uniform int uNB, uNS;
      uniform vec4 uB[${MAXB}], uBv[${MAXB}], uS[${MAXS}];
      const float N=${this.N}.; const float DX=${(SPAN / this.N).toFixed(6)};
      float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        vec2 uv=vUv+uShift; float e=1./N;
        vec4 c=texture(uPrev,uv), l=texture(uPrev,uv-vec2(e,0.)), r=texture(uPrev,uv+vec2(e,0.)), d=texture(uPrev,uv-vec2(0.,e)), u=texture(uPrev,uv+vec2(0.,e));
        if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))) { o=vec4(0.); return; }
        float lap=l.x+r.x+d.x+u.x-4.*c.x;
        float h=(2.*c.x-c.y+.24*lap)*.9935; h=mix(h,(l.x+r.x+d.x+u.x)*.25,.035);
        // foam drifts outward down the slope, spreads and dies
        vec2 g=vec2(r.x-l.x,u.x-d.x); vec4 ad=texture(uPrev,uv+g*e*3.5); float av=(l.z+r.z+d.z+u.z)*.25;
        float foam=mix(ad.z,av,.045)*.9905-.0006; float aer=mix(ad.w,(l.w+r.w+d.w+u.w)*.25,.14)*.9935;
        vec2 w=uOrg+(vUv-.5)*${SPAN}.;
        float rnd=hs(floor(w*5.)+floor(uTime*30.));
        #define VN(x) mix(hs(vec2(floor(x),3.)),hs(vec2(floor(x)+1.,3.)),smoothstep(0.,1.,fract(x)))
        for(int i=0;i<uNB;i++){
          vec2 q=w-uB[i].xy; vec2 f=uB[i].zw; float a=dot(q,f), b=dot(q,vec2(-f.y,f.x)); float len=uBv[i].x, wid=uBv[i].y, sp=uBv[i].z, tr=uBv[i].w;
          if(abs(a)>len*2.2||abs(b)>wid*5.) continue;
          float k=clamp(sp/30.,0.,1.5); float str=.25+1.15*VN(b*3.1+float(i)*7.+uTime*1.3)*VN(b*1.3-uTime*2.1+9.)*1.9;
          // bow pushes up two crests, stern leaves a trough
          float bow=exp(-pow((a-len*.12)/(len*.30),2.)-pow((abs(b)-wid*.62)/(wid*.30),2.)); float hull=exp(-pow(a/(len*.5),2.)-pow(b/(wid*.55),2.)); float ast=exp(-pow((a+len*.62)/(len*.22),2.)-pow(b/(wid*.5),2.));
          h+=k*(bow*.030-hull*.020-ast*.030);
          foam=max(foam,k*bow*(.50+.45*rnd)*str); aer=max(aer,k*bow*.55); foam=max(foam,k*tr*exp(-pow((a+len*.62)/(len*.26),2.))*smoothstep(wid*.75,wid*.25,abs(abs(b)-wid*.16))*(.55+.45*rnd)*str); aer=max(aer,k*tr*exp(-pow((a+len*.7)/(len*.35),2.)-pow(b/(wid*.9),2.)));
        }
        for(int i=0;i<uNS;i++){ float q=length(w-uS[i].xy)/uS[i].z; if(q<2.2){ float g2=exp(-q*q*2.); h+=uS[i].w*(g2*1.4-exp(-pow((q-1.1)*2.6,2.))*.9)*.32; foam=max(foam,min(1.3,abs(uS[i].w)*1.4)*smoothstep(1.5,.2,q)*(.6+.8*rnd)); aer=max(aer,g2); } }
        h=clamp(h,-.85,.85); vec2 b0=min(vUv,1.-vUv); float edge=smoothstep(0.,.03,min(b0.x,b0.y));
        foam+=smoothstep(.05,.16,length(g))*.05;
        o=vec4(h*edge,c.x*edge,clamp(foam,0.,1.4)*edge,clamp(aer,0.,1.)*edge);
      }`, this.simU);

    // camera-centred fan: fine near the lens, coarse at the horizon
    const A = q.fanA, R = q.fanR, pos = new Float32Array((A + 1) * (R + 1) * 3), idx = new Uint32Array(A * R * 6);
    for (let j = 0, k = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const t = j / R, rad = j === 0 ? 0 : 2.2 * Math.pow(340, t), an = (i / A - .5) * Math.PI * 1.0; pos[k++] = Math.sin(an) * rad; pos[k++] = 0; pos[k++] = -Math.cos(an) * rad; }
    for (let j = 0, k = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + A + 1; idx[k++] = a + 1; idx[k++] = a + A + 2; idx[k++] = a + A + 1; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.u = {
      uTime: U.uTime, uSunDir: U.uSunDir, uAlb: U.uAlb, uNrm: U.uNrm, uSky: U.uSky, uSh0: U.uSh0, uSh1: U.uSh1, uShM0: U.uShM0, uShM1: U.uShM1, uFlashP: U.uFlashP, uFlashC: U.uFlashC, uBlueP: U.uBlueP, uBlueC: U.uBlueC,
      uSim: { value: null }, uOrg: { value: this.org }, uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uYaw: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        uniform float uTime, uYaw; uniform vec3 uCam; uniform vec2 uOrg; uniform sampler2D uSim; out vec3 vW; out float vDepth; out float vFar;
        ${SWELL_GLSL}
        void main(){ float c=cos(uYaw), s=sin(uYaw); vec3 p=vec3(position.x*c-position.z*s,0.,position.x*s+position.z*c)+vec3(uCam.x-s*6.,0.,uCam.z+c*6.);
          vec2 suv=(p.xz-uOrg)/${SPAN}.+.5; float r=length(position.xz); float fade=smoothstep(130.,40.,r); float h=swell(p.xz,uTime).x*fade;
          vec2 b=abs(suv-.5); if(max(b.x,b.y)<.5) h+=textureLod(uSim,suv,0.).x;
          p.y=h; vW=p; vFar=r; vec4 v=viewMatrix*vec4(p,1.); vDepth=-v.z; gl_Position=projectionMatrix*v; }`,
      fragmentShader: /* glsl */`
        precision highp float; precision highp sampler2DArray;
        in vec3 vW; in float vDepth; in float vFar; out vec4 o;
        uniform sampler2DArray uAlb, uNrm; uniform sampler2D uSim, uRefl; uniform vec2 uOrg; uniform mat4 uReflM;
        ${LIGHT_GLSL}
        ${SWELL_GLSL}
        void main(){
          vec2 p=vW.xz; vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
          vec2 suv=(p-uOrg)/${SPAN}.+.5; vec4 s=vec4(0.); vec2 g=vec2(0.);
          vec2 b=abs(suv-.5); float in_=smoothstep(.5,.47,max(b.x,b.y));
          if(in_>0.){ float e=1./${this.N}.; s=texture(uSim,suv)*in_; vec2 e2=vec2(e*1.3,0.); g=vec2(texture(uSim,suv+e2.xy).x-texture(uSim,suv-e2.xy).x, texture(uSim,suv+e2.yx).x-texture(uSim,suv-e2.yx).x)/(2.6*e*${SPAN}.)*in_; }
          vec3 sw=swell(p,uTime);
          vec2 d1=texture(uNrm,vec3(p*.115+vec2(uTime*.021,uTime*.013),${L.WATER}.)).xy*2.-1.;
          vec2 d2=texture(uNrm,vec3(p.yx*.31+vec2(-uTime*.045,uTime*.034),${L.WATER}.)).xy*2.-1.;
          vec2 d3=texture(uNrm,vec3(p*.93+vec2(uTime*.08,-uTime*.06),${L.WATER}.)).xy*2.-1.;
          float churn=clamp(s.w+length(g)*1.2+s.z*.35,0.,1.); float calm=1./(1.+dist*.018);
          vec2 slope=sw.yz*1.2+g*1.0+(-d1*(.20+.34*churn)-d2*(.15+.30*churn)*calm-d3*(.06+.22*churn)*calm);
          vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
          float sh=shadowAt(vW+vec3(0.,.02,0.),vec3(0.,1.,0.));
          // body colour: bottle green in shade, jade where the sun gets in
          float nv=max(0.,dot(N,V)); vec3 amb=ambient(vec3(0.,1.,0.));
          vec3 deep=vec3(.017,.062,.054), jade=vec3(.050,.176,.138);
          float crest=clamp(s.x*1.8+.12+sw.x*2.,0.,1.);
          float back=pow(max(0.,dot(-V,normalize(uSunDir+vec3(0.,-.3,0.)))),2.)*.6+.4;
          vec3 body=deep*(amb*.9+SUNC*sh*.55)+jade*(.10+crest*1.1*back+s.w*1.15)*(amb*.30+SUNC*sh*.23);
          // mirror
          vec4 rp=uReflM*vec4(vW.x,0.,vW.z,1.); vec2 ruv=rp.xy/rp.w; 
          vec2 ds=vec2(dot(slope,normalize(vec2(V.z,-V.x)+1e-5)),dot(slope,normalize(V.xz+1e-5))); vec2 rd=vec2(ds.x*.06,-ds.y*.13)*min(1.,16./dist+.08);
          vec3 refl=vec3(0.); for(int i=0;i<4;i++){ vec2 q=ruv+rd*(.35+.36*float(i)); refl+=min(texture(uRefl,clamp(q,.002,.998)).rgb,vec3(9.))*.25; } // four taps smear each ripple into a streak
          vec3 Nr=normalize(vec3(-slope.x*.7,1.,-slope.y*.7)); float fr=.022+.978*pow(1.-max(0.,dot(Nr,V)),5.); fr=min(1.,fr*1.05+.035); fr*=1.-.45*churn;
          vec3 c=mix(body,refl,fr);
          // sun glitter
          vec3 H=normalize(V+uSunDir); float nh=max(0.,dot(N,H)); c+=SUNC*sh*(pow(nh,420.)*5.+pow(nh,60.)*.10)*(1.-churn*.5);
          // foam: thick near the props, breaking into lace as it ages
          vec2 wq=p+(texture(uAlb,vec3(p*.045+uTime*.006,${L.WATER}.)).bg-.5)*2.6; vec4 f1=texture(uAlb,vec3(wq*.105+slope*.07,${L.WATER}.)), f2=texture(uAlb,vec3(wq.yx*.31-slope*.05+.3,${L.WATER}.));
          float fm=clamp(s.z,0.,1.15)+smoothstep(.22,.6,length(g))*.18; float lace=max(f1.r*.8,f2.r*.7), mott=f1.b*.55+f2.b*.45; float pat=mix(mott,lace,.50)+f2.g*.14*mott;
          float th=1.-fm*.70; float foam=smoothstep(th-.06,th+.20,pat)*smoothstep(.03,.22,fm); foam=max(foam,smoothstep(.95,1.35,fm)*.55);
          vec3 fN=normalize(vec3(-slope.x*2.2-(f2.r-.5)*.7,1.,-slope.y*2.2-(f1.r-.5)*.7)); float fl=max(0.,dot(fN,uSunDir));
          vec3 fc=vec3(.80,.86,.85)*(SUNC*sh*fl*.36+vec3(dot(amb,vec3(.33)))*vec3(.62,.70,.73))*(.18+1.35*mott*mott+.42*f1.r*mott+.25*f2.r); c=mix(c,fc,foam*.94);
          vec3 PL=pointLights(vW,N); c+=PL*(foam*.55+.035)+PL*pow(1.-nv,2.)*.12;
          o=vec4(min(haze(c,vW),vec3(40.)),vDepth*1.8); // the blur reads this depth: water smears less than walls, so the wake keeps its shape
        }`,
    });
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.frustumCulled = false; this.mesh.userData.water = true; scene.add(this.mesh);
  }
  addSplash(x, z, r, k) { if (this.splash.length < MAXS) this.splash.push([x, z, r, k]); }
  reset() { fsPass(this.r, this.zero, this.a); fsPass(this.r, this.zero, this.b); this.splash.length = 0; }
  // boats: [{x,z,fx,fz,len,wid,speed,trail}]
  update(dt, cx, cz, boats) {
    this.acc = Math.min(this.acc + dt, 0.07);
    const step = 1 / 60, u = this.simU, tex = SPAN / this.N; let guard = 0;
    while (this.acc >= step * .999 && guard++ < 4) {
      this.acc -= step;
      const nx = Math.round(cx / tex) * tex, nz = Math.round(cz / tex) * tex;
      u.uShift.value.set((nx - this.org.x) / SPAN, (nz - this.org.y) / SPAN); this.org.set(nx, nz);
      const nb = Math.min(MAXB, boats.length); u.uNB.value = nb;
      for (let i = 0; i < nb; i++) { const b = boats[i]; u.uB.value[i].set(b.x, b.z, b.fx, b.fz); u.uBv.value[i].set(b.len, b.wid, b.speed, b.trail); }
      u.uNS.value = this.splash.length; this.splash.forEach((s, i) => u.uS.value[i].set(s[0], s[1], s[2], s[3])); this.splash.length = 0;
      u.uPrev.value = this.a.texture; fsPass(this.r, this.sim, this.b); [this.a, this.b] = [this.b, this.a];
    }
    this.u.uSim.value = this.a.texture;
  }
}
