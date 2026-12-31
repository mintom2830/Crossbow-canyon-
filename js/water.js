// The canal surface. A GPU height-field carries every boat's wake and foam in a
// window that scrolls with the player; the surface mesh fans out from the camera.
import * as THREE from 'three';
import { U, LIT, LIGHT_GLSL, fsMaterial, fsPass, makeRT } from './core.js';
import { L } from './textures.js';

const SPAN = 100, MAXB = 10, MAXS = 10;

// Gentle ambient swell, shared by the shader and by floating bodies.
const SWELL = [[0.31, 0.62, 1.25, 0.042], [-0.57, 0.71, 1.7, 0.030], [0.95, 0.22, 2.1, 0.022], [1.35, -1.1, 2.9, 0.012]];
export function swell(x, z, t) { let h = 0; for (const [a, b, w, k] of SWELL) h += k * Math.sin(a * x + b * z + w * t); return h * U.uSea.value; }
// What a hull actually rides: the swell plus the two arms of every other boat's wake.
export function chop(x, z, t, wakes, self) {
  let h = swell(x, z, t); if (wakes) for (const w of wakes) { if (w.id === self || !w.speed) continue; const qx = x - w.x, qz = z - w.z, a = qx * w.fx + qz * w.fz; if (a > w.len * .5 || a < -70) continue; const b = Math.abs(qz * w.fx - qx * w.fz), u = b - w.wid * .6 + Math.min(0, a) * .34, A = .20 * Math.min(1.3, w.speed / 30) * Math.exp(Math.min(0, a) / 34); h += A * (Math.exp(-u * u * 1.3) - .55 * Math.exp(-(u + 1.5) * (u + 1.5) * .8)); }
  return h;
}
const SWELL_GLSL = `uniform float uSea; vec3 swell(vec2 p,float t){ vec3 r=vec3(0.); float c;
${SWELL.map(([a, b, w, k]) => `c=${a.toFixed(3)}*p.x+${b.toFixed(3)}*p.y+${w.toFixed(3)}*t; r+=${k.toFixed(4)}*vec3(sin(c),${a.toFixed(3)}*cos(c),${b.toFixed(3)}*cos(c));`).join('\n')}
return r*uSea; }`;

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
        for(int i=0;i<uNS;i++){ float q=length(w-uS[i].xy)/uS[i].z; if(q<2.2){ float g2=exp(-q*q*2.); vec2 sd=w-uS[i].xy; float an=atan(sd.y,sd.x), ray=.5+.28*sin(an*7.+uS[i].x)+.22*sin(an*17.+uS[i].y*3.); h+=uS[i].w*(g2*1.1-exp(-pow((q-1.1)*2.6,2.))*.8)*(.10+.10*ray); foam=max(foam,min(1.,abs(uS[i].w))*smoothstep(.75+.9*ray,.15,q)*(.38+.72*rnd)*(.72+.28*ray)); aer=max(aer,g2); } }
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
      uSea: U.uSea, uDrops: U.uDrops,
      ...LIT,
      uSim: { value: null }, uOrg: { value: this.org }, uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uYaw: { value: 0 },
      // colour of the canal: what it swallows per metre, the bed, the haze in it, and lit bubbles
      uBank: { value: new THREE.Vector4(12, 0, 0, 0) }, uAbs: { value: new THREE.Vector3(1.25, .60, .56) }, uBed: { value: new THREE.Vector3(.115, .108, .088) }, uScat: { value: new THREE.Vector3(.016, .041, .047) }, uGlow: { value: new THREE.Vector3(.066, .165, .168) },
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
        uniform sampler2DArray uAlb, uNrm; uniform sampler2D uSim, uRefl; uniform vec2 uOrg; uniform mat4 uReflM; uniform vec4 uBank; uniform vec3 uAbs, uBed, uScat, uGlow; uniform float uDrops;
        ${LIGHT_GLSL}
        vec2 drops(vec2 q,float t){ vec2 c=floor(q), f=fract(q)-.5; vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5453); float a=fract(t+h.z); vec2 d=f-(h.xy-.5)*.55; float l=length(d)+1e-4, R=a*.42, w=(l-R)*34.; return d/l*sin(w)*exp(-w*w*.16)*(1.-a)*(1.-a); }
        ${SWELL_GLSL}
        void main(){
          vec2 p=vW.xz; vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
          vec2 suv=(p-uOrg)/${SPAN}.+.5; vec4 s=vec4(0.); vec2 g=vec2(0.);
          vec2 b=abs(suv-.5); float in_=smoothstep(.5,.47,max(b.x,b.y));
          if(in_>0.){ float e=1./${this.N}.; s=texture(uSim,suv)*in_; vec2 e2=vec2(e*1.3,0.); g=vec2(texture(uSim,suv+e2.xy).x-texture(uSim,suv-e2.xy).x, texture(uSim,suv+e2.yx).x-texture(uSim,suv-e2.yx).x)/(2.6*e*${SPAN}.)*in_; }
          vec3 sw=swell(p,uTime);
          #define RIP(q,k) (texture(uNrm,vec3(q,${L.WATER}.)).xy*2.-1.)*k
          float churn=clamp(s.w+length(g)*1.2+s.z*.35,0.,1.), calm=1./(1.+dist*.012), fine_=smoothstep(60.,8.,dist);
          float gust=texture(uAlb,vec3(p*.0065+uTime*.0021,${L.WATER}.)).b; gust=smoothstep(.30,.62,gust); // cat's-paws: patches of wind on the water
          vec2 r1=RIP(p*.062+vec2(uTime*.018,uTime*.011),1.), r2=RIP(vec2(p.y,-p.x)*.155+vec2(-uTime*.030,uTime*.024),1.), r3=RIP((p*mat2(.8,.6,-.6,.8))*.43+vec2(uTime*.055,-uTime*.043),1.), r4=RIP(p.yx*1.27+vec2(uTime*.11,uTime*.09),1.); r2=vec2(-r2.y,r2.x); r3=mat2(.8,-.6,.6,.8)*r3; r4=r4.yx;
          vec2 rip=r1*(.10+.10*gust)+r2*(.11+.12*gust+.22*churn)*mix(1.,calm,.3)+r3*(.07+.14*gust+.26*churn)*calm+r4*(.04+.09*gust+.20*churn)*fine_;
          vec2 slope=sw.yz*1.2+g*1.0-rip; if(uDrops>0.) slope+=(drops(p*2.6,uTime*1.7)+drops(p.yx*3.7+7.3,uTime*2.1)+drops(p*5.1+3.1,uTime*2.6)*.7)*uDrops*.9*smoothstep(26.,5.,dist);
          vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
          float sh=shadowAt(vW+vec3(0.,.02,0.),vec3(0.,1.,0.));
          float nv=max(0.,dot(N,V)); vec3 amb=ambient(vec3(0.,1.,0.));
          // Looking in: the flatter the view the longer the light travels through green water. Shallow by the walls, bubbles glow turquoise.
          float bank=smoothstep(3.4,.2,uBank.x-abs(dot(p-uBank.yz,vec2(cos(uBank.w),sin(uBank.w))))); float depth=mix(2.6,.55,bank); vec3 Vr=refract(-V,N,.752); float path=depth/max(.28,-Vr.y); vec3 tr=exp(-path*uAbs);
          vec3 bed=uBed*(.55+.9*texture(uAlb,vec3((p+Vr.xz/max(.3,-Vr.y)*depth)*.21,${L.DAMP}.)).rgb); float ca=texture(uAlb,vec3((p+Vr.xz*depth)*.11+uTime*.012,${L.WATER}.)).r*texture(uAlb,vec3((p.yx+Vr.zx*depth)*.15-uTime*.015,${L.WATER}.)).r; // light nets on the mud
          float crest=clamp(s.x*1.8+.10+sw.x*2.2+gust*.05,0.,1.); float back=pow(max(0.,dot(-V,normalize(uSunDir+vec3(0.,-.3,0.)))),2.)*.7+.4; vec3 sunIn=SUNC*sh;
          vec3 body=bed*tr*(amb*.45+sunIn*(.30+1.6*ca))+uScat*(1.-tr)*(amb*.55+sunIn*.24)+uGlow*(crest*.75*back+s.w*1.05)*(amb*.30+sunIn*.23);
          // mirror
          vec4 rp=uReflM*vec4(vW.x,0.,vW.z,1.); vec2 ruv=rp.xy/rp.w;
          vec2 ds=vec2(dot(slope,normalize(vec2(V.z,-V.x)+1e-5)),dot(slope,normalize(V.xz+1e-5))); vec2 rd=vec2(ds.x*.085,-ds.y*.20)*min(1.,15./dist+.10);
          vec3 refl=vec3(0.); for(int i=0;i<4;i++){ vec2 q=ruv+rd*(.55+.30*float(i)); refl+=min(texture(uRefl,clamp(q,.002,.998)).rgb,vec3(9.))*.25; }
          vec3 Nr=normalize(vec3(-slope.x*.8,1.,-slope.y*.8)); float fr=.02+.98*pow(1.-max(0.,dot(Nr,V)),5.); fr=min(1.,fr*1.02+.012)*(1.-.40*churn); fr=mix(fr,min(fr,.72),smoothstep(20.,120.,dist));
          vec3 c=mix(body,refl,fr);
          // the sun in ten thousand facets
          vec3 H=normalize(V+uSunDir); vec3 Ng=normalize(vec3(-slope.x*1.25,1.,-slope.y*1.25)); float nh=max(0.,dot(Ng,H)); c+=SUNC*sh*(pow(nh,mix(620.,240.,smoothstep(10.,70.,dist)))*mix(6.,2.2,smoothstep(10.,70.,dist))+pow(nh,160.)*.35)*(1.-churn*.5);
          // foam: solid by the propellers, tearing into strings and bubbles as it ages
          float foam=0.;
          vec2 hd=vec2(sin(uBank.w),-cos(uBank.w)), sp_=vec2(dot(p,vec2(-hd.y,hd.x)),dot(p,hd)*.42); // strings are drawn out along the canal by everything that has raced through
          float raw=clamp(s.z,0.,1.25), edge_=smoothstep(.25,.6,length(g))*.12; vec2 X=dFdx(p), Y=dFdy(p), Xs=dFdx(sp_), Ys=dFdy(sp_);
          if(raw+edge_>.012){ // most of the canal has none, and is spared the work
          #define FT(q,k,a,b) textureGrad(uAlb,vec3(q,${L.WATER}.),(a)*k*1.5,(b)*k*1.5)
          vec2 wq=sp_+(FT(p*.045+uTime*.006,.045,X,Y).bg-.5)*1.5+slope*.5; vec4 f1=FT(wq*.105,.105,Xs,Ys), f2=FT(wq.yx*vec2(.29,.33)+.3,vec2(.29,.33),Xs.yx,Ys.yx), f3=FT(p*.83+.7,.83,X,Y);
          vec4 f0=FT(sp_*vec2(.034,.052)+.6,vec2(.034,.052),Xs,Ys); float gap=clamp(f0.b*.75+f0.r*.7+(f1.b-.5)*.5,0.,1.); float fm=raw*mix(.52,1.12,smoothstep(.22,.78,gap))+edge_; float lace=max(f1.r*.85,f2.r*.78), froth=f3.r*.55+f3.g*.45, mott=f1.b*.55+f2.b*.45; float pat=lace*.42+mott*.58+(froth-.5)*.30;
          float th=1.04-fm*.64; foam=smoothstep(th-.10,th+.19,pat)*smoothstep(.03,.2,fm); foam=max(foam,smoothstep(1.00,1.36,fm)*smoothstep(.10,.62,pat+froth*.25)*(.45+.55*froth)); float wash=smoothstep(.02,.9,fm)*.30*(1.-foam); // a veil of fine bubbles between the strings
          vec3 fN=normalize(vec3(-slope.x*2.4-(f3.r-.5)*.8-(f2.r-.5)*.5,1.,-slope.y*2.4-(f3.g-.5)*.8)); float fl=max(0.,dot(fN,uSunDir));
          vec3 fc=vec3(.84,.88,.88)*(SUNC*sh*fl*.27+amb*.52)*(.50+.55*froth+.25*mott)*mix(1.,.66+.52*smoothstep(.18,.72,f1.b*.6+f0.r*.7),smoothstep(.9,1.25,fm)); c=mix(c,uGlow*1.5*(amb*.35+sunIn*.24)+refl*.15,wash); c=mix(c,fc,foam*.96); }
          vec3 PL=pointLights(vW,N); vec3 PF=PL-lamps(vW,N); c+=PL*(foam*.55+.012)+PF*(.023+pow(1.-nv,2.)*.12);
          o=vec4(min(haze(c,vW),vec3(40.)),vDepth);
        }`,
    });
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.userData.water = true; scene.add(this.mesh); // drawn after the city, so what the quays hide costs nothing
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
