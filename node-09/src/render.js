// Renderer: one physically based material for the whole world, sun shadows (a sharp cached
// map for the town plus a live one for moving things), HDR target, SSAO, bloom, motion blur, grade.
import { THREE, W, clamp } from './core.js';

export const NB = 18; // bones per character
export const G = { // uniforms shared by every material
  tAlb: { value: null }, tNrm: { value: null }, tSky: { value: null },
  tG0: { value: null }, tG1: { value: null }, tG2: { value: null }, uGMin: { value: new THREE.Vector3() }, uGInv: { value: new THREE.Vector3() },
  uSun: { value: W.sun.clone() }, uSunC: { value: new THREE.Vector3(3.55, 3.12, 2.52) },
  uShS: { value: new THREE.Matrix4() }, uShD: { value: new THREE.Matrix4() }, tShS: { value: null }, tShD: { value: null }, uShT: { value: new THREE.Vector4() },
  uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uFlashC: { value: new THREE.Vector3(1, 0.6, 0.25) },
};

export const LIGHT = /* glsl */`
uniform sampler2D tSky; uniform highp sampler3D tG0,tG1,tG2; uniform vec3 uGMin,uGInv,uSun,uSunC,uCam; uniform mat4 uShS,uShD; uniform highp sampler2DShadow tShS,tShD; uniform vec4 uShT; uniform vec4 uFlash; uniform vec3 uFlashC; uniform float uTime;
vec2 skyUv(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5, 1.-min(acos(clamp(d.y,-1.,1.))*.31830989/.53,.999)); }
vec3 skyCol(vec3 d,float lod){ vec3 c=textureLod(tSky,skyUv(d),lod).rgb; c=c*c*(.3*c+.7)*2.; return c; }
vec3 giE(vec3 p,vec3 n){ vec3 q=((p+n*1.5)-uGMin)*uGInv; q=q.xzy; vec4 k=vec4(1.,n); return max(vec3(dot(texture(tG0,q),k),dot(texture(tG1,q),k),dot(texture(tG2,q),k)),vec3(.012)); }
float shTap(sampler2DShadow t,vec3 c,float s){
#if HQ
  float r=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) r+=texture(t,vec3(c.xy+vec2(x,y)*s*1.15,c.z)); return r/9.;
#else
  return (texture(t,vec3(c.xy+vec2(-.6,-.35)*s,c.z))+texture(t,vec3(c.xy+vec2(.35,-.6)*s,c.z))+texture(t,vec3(c.xy+vec2(.6,.35)*s,c.z))+texture(t,vec3(c.xy+vec2(-.35,.6)*s,c.z)))*.25;
#endif
}
float shadow(vec3 p,vec3 n){ float k=1.-max(0.,dot(n,uSun)); vec3 c=(uShS*vec4(p+n*(uShT.z*(.7+1.6*k)),1.)).xyz; float s=1.;
  if(all(greaterThan(c.xy,vec2(0.)))&&all(lessThan(c.xy,vec2(1.)))) s=shTap(tShS,c,uShT.x);
#ifndef VIEW
  vec3 d=(uShD*vec4(p+n*(uShT.w*(.7+1.2*k)),1.)).xyz; vec2 b=min(d.xy,1.-d.xy); if(min(b.x,b.y)>.0&&d.z<1.) s=min(s,mix(1.,shTap(tShD,d,uShT.y),smoothstep(0.,.05,min(b.x,b.y))));
#endif
  return s; }
vec3 fog(vec3 c,vec3 p){ vec3 v=p-uCam; float d=length(v); v/=max(d,1e-3); float h=exp(-max(0.,(p.y+uCam.y)*.5)*.016); float f=1.-exp(-d*.0021*h-pow(d*.00085,2.)); float s=pow(max(dot(v,uSun),0.),5.); return mix(c,mix(vec3(.52,.62,.76),vec3(1.25,1.02,.74),s*.75),f); }
vec3 flash(vec3 p,vec3 n){ vec3 d=uFlash.xyz-p; float l=dot(d,d); return uFlashC*uFlash.w*(max(dot(n,d)/sqrt(l+1e-3),0.)*.8+.2)/(1.+l); }
vec3 shade(vec3 p,vec3 gn,vec3 n,vec3 alb,float rough,float metal,float ao,float sh){
  vec3 V=normalize(uCam-p), H=normalize(V+uSun); float nl=max(dot(n,uSun),0.), nv=max(dot(n,V),.02), nh=max(dot(n,H),0.), vh=max(dot(V,H),0.);
  float a=max(rough*rough,.004), a2=a*a; vec3 F0=mix(vec3(.04),alb,metal), dif=alb*(1.-metal);
  float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)), Vis=.5/mix(2.*nl*nv,nl+nv,a); vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
  vec3 E=giE(p,mix(gn,n,.75)); vec3 col=(dif+F*min(D*Vis,30.)*3.1416)*uSunC*nl*sh + dif*E*ao + dif*flash(p,n);
  vec3 R=reflect(-V,n); float occ=clamp(dot(giE(p+gn*.5,normalize(gn+R)),vec3(.33))*1.9,0.,1.)*ao; vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04); vec4 r=rough*c0+c1; float a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a4+r.zw;
  vec3 env=R.y>-.05?skyCol(R,rough*8.):vec3(.24,.22,.19); env=mix(vec3(.30,.27,.22),env,smoothstep(-.25,.15,R.y)); col+=env*(F0*ab.x+ab.y)*occ; return col; }
`;

const VERT = /* glsl */`
attribute vec4 tint, mat;
#ifdef SKIN
attribute vec3 skin; uniform mat4 uB[${NB}];
#endif
#ifdef USE_INSTANCING
attribute vec4 iMat;
#endif
varying vec3 vP,vN; varying vec2 vUv; varying vec4 vT; flat varying vec4 vM; uniform float uTime;
void main(){ vec3 p=position, n=normal; vT=vec4(tint.rgb*tint.rgb,tint.a); vM=mat; vUv=uv;
#ifdef SKIN
  mat4 b=uB[int(skin.x)]*skin.z+uB[int(skin.y)]*(1.-skin.z); p=(b*vec4(p,1.)).xyz; n=mat3(b)*n;
#endif
#ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz; mat3 im=mat3(instanceMatrix); n=im*(n/max(vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),1e-6)); vT.rgb*=instanceColor; vM=vec4(iMat.x,iMat.y,iMat.z,iMat.w);
#endif
  vec4 w=modelMatrix*vec4(p,1.); n=normalize(mat3(modelMatrix)*n);
#ifdef STATIC
  if(mat.w>199.5){ float s=(mat.w-200.)/55.; vec3 q=w.xyz; float a=uTime*1.9+q.x*.55+q.z*.45; w.xyz+=vec3(sin(a)+.5*sin(a*2.3+q.y*2.),.25*sin(a*1.7),cos(a*.9+q.y)+.4*sin(a*2.9))*s*.16; vM.w=0.; }
#endif
  vP=w.xyz; vN=n; gl_Position=projectionMatrix*viewMatrix*w; }
`;
const FRAG = /* glsl */`
uniform highp sampler2DArray tAlb,tNrm; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vT; flat varying vec4 vM;
${LIGHT}
#ifdef CHAR
uniform vec4 uHit; uniform vec3 uRim;
#endif
void main(){ float ly=vM.x; vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec4 A=texture(tAlb,vec3(vUv,ly)), B=texture(tNrm,vec3(vUv,ly)); vec3 alb=A.rgb*A.rgb*vT.rgb;
  vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(vUv),uy=dFdy(vUv); vec3 px=cross(dy,N),py=cross(N,dx); vec3 T=px*ux.x+py*uy.x, Bt=px*ux.y+py*uy.y; float im=inversesqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-12)); vec2 nm=(B.xy*2.-1.); vec3 n=normalize(T*im*nm.x+Bt*im*nm.y+N*sqrt(max(.04,1.-dot(nm,nm))));
  float rough=clamp(B.z*mix(.35,1.65,vM.y/255.),.04,1.), ao=B.w, metal=vM.z/255.;
#ifdef STATIC
  // large scale weathering: rain streaks on walls, dust and splash-back near the ground, dirt patches
  float big=texture(tAlb,vec3(vP.xz*.021+vP.y*.013,0.)).a; float wall=1.-smoothstep(.35,.6,abs(N.y));
  float hc=dot(vP.xz,normalize(vec2(-N.z,N.x)+1e-4)); float st=texture(tAlb,vec3(hc*.13,vP.y*.011+hc*.003,0.)).a;
  if(ly<5.5||ly==11.){ alb*=mix(1.,.58+.84*big,.55); alb*=1.-wall*smoothstep(.50,.82,st)*.42; alb=mix(alb,alb*vec3(.62,.56,.47),wall*(1.-smoothstep(.0,1.5+big*1.5,vP.y+ (vP.y<-.05?9.:0.)))*.6); }
  if(vP.y<-.1) alb*=mix(vec3(1.),vec3(.42,.50,.38),smoothstep(-.6,-2.1,vP.y));
  alb*=1.-vT.a*.85; ao*=1.-vT.a*.5;
#endif
  float sh=dot(N,uSun)>0.?shadow(vP,N):0.; vec3 c=shade(vP,N,n,alb,rough,metal,ao,sh); c+=alb*vM.w*vM.w*.0009;
#ifdef CHAR
  float fr=pow(1.-max(dot(n,normalize(uCam-vP)),0.),3.); c+=uRim*fr*.5+uHit.rgb*uHit.a;
#endif
  gl_FragColor=vec4(fog(c,vP),1.); }
`;
const DVERT = VERT.replace('varying vec3 vP,vN; varying vec2 vUv; varying vec4 vT; flat varying vec4 vM;', 'vec3 vP,vN; vec2 vUv; vec4 vT,vM;');

export const Q = { hq: true, ssao: true, msaa: 4, scale: 1, blur: true, shadow: 4096, tex: 1024, debris: 520, parts: 1400 };

export function worldMaterial(kind = 'STATIC', extra = {}) {
  const defines = { HQ: Q.hq ? 1 : 0 }; for (const k of kind.split(' ')) defines[k] = 1;
  const u = { ...G, ...extra }; if (defines.CHAR) { u.uHit ||= { value: new THREE.Vector4() }; u.uRim ||= { value: new THREE.Vector3() }; }
  if (defines.SKIN) u.uB ||= { value: Array.from({ length: NB }, () => new THREE.Matrix4()) };
  return new THREE.ShaderMaterial({ defines, uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: kind.includes('DOUBLE') ? THREE.DoubleSide : THREE.FrontSide });
}
export function depthMaterial(kind = 'STATIC', uniforms = {}) {
  const defines = {}; for (const k of kind.split(' ')) defines[k] = 1;
  return new THREE.ShaderMaterial({ defines, uniforms: { uTime: G.uTime, ...uniforms }, vertexShader: DVERT, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', colorWrite: false, side: THREE.DoubleSide });
}

// ---------------------------------------------------------------- post
const PV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, defines, depthTest: false, depthWrite: false });

export class Renderer {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false });
    r.autoClear = false; r.shadowMap.enabled = false; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.view = new THREE.Scene(); this.fx = new THREE.Scene(); this.sStatic = new THREE.Scene(); this.sDyn = new THREE.Scene();
    for (const s of [this.scene, this.view, this.sStatic, this.sDyn]) s.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(80, 1, 0.12, 1600); this.vcam = new THREE.PerspectiveCamera(58, 1, 0.012, 6);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.dirty = true; this.dirtyT = 0; this.w = this.h = 0; this.prevVP = new THREE.Matrix4(); this.grade = { hurt: 0, heal: 0, flash: 0, speed: 0, dead: 0, fade: 1, blur: 1 };
  }
  init() {
    const mk = n => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.magFilter = t.depthTexture.minFilter = THREE.LinearFilter; t.texture.generateMipmaps = false; return t; };
    this.shS = mk(Math.min(Q.shadow, this.r.capabilities.maxTextureSize)); this.shD = mk(Q.hq ? 2048 : 1024); G.tShS.value = this.shS.depthTexture; G.tShD.value = this.shD.depthTexture;
    this.scam = new THREE.OrthographicCamera(-92, 92, 78, -78, 1, 330); this.dR = 34; this.dcam = new THREE.OrthographicCamera(-this.dR, this.dR, this.dR, -this.dR, 1, 260);
    this.scam.position.copy(W.sun).multiplyScalar(165).add(new THREE.Vector3(0, 8, 0)); this.scam.lookAt(0, 8, 0); this.scam.updateMatrixWorld(); this.scam.updateProjectionMatrix();
    const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.4992, 0, 0, 0, 1); this.bias = bias;
    G.uShS.value.copy(bias).multiply(this.scam.projectionMatrix).multiply(this.scam.matrixWorldInverse);
    G.uShT.value.set(1 / this.shS.width, 1 / this.shD.width, 184 / this.shS.width, this.dR * 2 / this.shD.width);
    const depth = Q.ssao || Q.blur; this.useDepth = depth;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.msaa, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (depth) this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.mips = Array.from({ length: Q.hq ? 6 : 5 }, () => new THREE.WebGLRenderTarget(4, 4, o)); this.ups = this.mips.slice(0, -1).map(() => new THREE.WebGLRenderTarget(4, 4, o));
    this.aoRT = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }));
    const T = v => ({ value: v }), px = () => T(new THREE.Vector2());
    this.mDown = pass(`uniform sampler2D t; uniform vec2 p; uniform float k; vec3 s(vec2 o){ return min(texture2D(t,vUv+o*p).rgb,vec3(24.)); }
      void main(){ vec3 c=s(vec2(0))*.125+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125+(s(vec2(0,-2))+s(vec2(0,2))+s(vec2(-2,0))+s(vec2(2,0)))*.0625+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125;
      if(k>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-k)/max(l,1e-3); } gl_FragColor=vec4(c,1.); }`, { t: T(null), p: px(), k: T(0) });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 p; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*p).rgb; } void main(){ vec3 c=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))+4.*s(0.,0.))/16.; gl_FragColor=vec4(c*.82+texture2D(b,vUv).rgb,1.); }`, { t: T(null), b: T(null), p: px() });
    this.mAO = pass(`uniform highp sampler2D d; uniform mat4 ip; uniform vec4 pr; uniform vec2 p; vec3 vp(vec2 u){ float z=texture2D(d,u).r; vec4 c=ip*vec4(vec3(u,z)*2.-1.,1.); return c.xyz/c.w; }
      void main(){ float z=texture2D(d,vUv).r; if(z>.99999||z<.02){ gl_FragColor=vec4(1.); return; } vec3 P=vp(vUv); vec3 a=vp(vUv+vec2(p.x,0.))-P,b=P-vp(vUv-vec2(p.x,0.)),c=vp(vUv+vec2(0.,p.y))-P,e=P-vp(vUv-vec2(0.,p.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float r=.85, o=0., j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; vec2 sc=vec2(pr.x,pr.y)*r/max(-P.z,.3); sc=min(sc,vec2(.22));
      for(int i=0;i<10;i++){ float t=(float(i)+.5)/10., an=j+float(i)*2.39996; vec3 v=vp(vUv+vec2(cos(an),sin(an))*sc*t)-P; float l2=dot(v,v); o+=max(0.,dot(v,N)-.02-.0025*-P.z)/(l2+.035)*max(0.,1.-l2/(r*r)); }
      gl_FragColor=vec4(vec3(clamp(1.-o*.115,0.,1.)),1.); }`, { d: T(null), ip: T(new THREE.Matrix4()), pr: T(new THREE.Vector4()), p: px() });
    this.mAOb = pass(`uniform sampler2D t; uniform highp sampler2D d; uniform vec2 p; uniform vec2 nf; float lz(float z){ return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); } void main(){ float z=lz(texture2D(d,vUv).r),s=0.,w=0.; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*p; float k=exp(-abs(lz(texture2D(d,u).r)-z)*3./(1.+z*.08)); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(vec3(s/max(w,1e-3)),1.); }`, { t: T(null), d: T(null), p: px(), nf: T(new THREE.Vector2()) });
    this.mOut = pass(`uniform sampler2D t,bl,ao; uniform highp sampler2D d; uniform mat4 rp; uniform vec4 g; uniform vec4 g2; uniform vec2 p; uniform float time;
      vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      void main(){ vec2 u=vUv, c=u-.5; vec3 col;
      #ifdef BLUR
        float z=texture2D(d,u).r; vec2 v=vec2(0.); if(z>.02){ vec4 q=rp*vec4(vec3(u,z)*2.-1.,1.); v=(u-(q.xy/q.w*.5+.5))*g2.x; float l=length(v); v*=min(l,.045)/max(l,1e-5); }
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; col=vec3(0.); float w=0.; for(int i=0;i<9;i++){ vec2 q=u+v*((float(i)+j)/8.-.5); float k=(i==4||texture2D(d,q).r>.02)?1.:0.; col+=texture2D(t,q).rgb*k; w+=k; } col/=w;
      #else
        col=texture2D(t,u).rgb;
      #endif
        // unsharp for crisp stone
        vec3 nb=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25; vec3 ct=texture2D(t,u).rgb; col=max(col+(ct-nb)*.35*min(vec3(1.),1./(ct+.4)),col*.5);
      #ifdef AO
        col*=texture2D(ao,u).r;
      #endif
        col+=texture2D(bl,u).rgb*.055; col*=1.06;
        float vg=dot(c,c); col*=1.-vg*.62; col=aces(col*1.02);
        // sun-bleached grade: warm highlights, cool shade, a touch more contrast
        float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,.93); col=pow(col,vec3(1./2.2)); col=mix(col,col*col*(3.-2.*col),.34); col+=mix(vec3(-.004,.002,.014),vec3(.014,.006,-.014),smoothstep(.2,.8,l));
        float e=smoothstep(.16,.62,length(c*vec2(1.,.86))); col=mix(col,vec3(.62,.03,.02)*(.4+l),e*g.x*.75); col=mix(col,vec3(.10,.72,.55)*(.5+l),e*g.y*.4); col+=g.z; col=mix(col,vec3(l)*vec3(.75,.8,.9),g2.y*.8);
        float n=fract(sin(dot(gl_FragCoord.xy+time*61.7,vec2(12.9898,78.233)))*43758.5453); col+=(n-.5)*.020; gl_FragColor=vec4(col*g.w,1.); }`,
      { t: T(null), bl: T(null), ao: T(null), d: T(null), rp: T(new THREE.Matrix4()), g: T(new THREE.Vector4(0, 0, 0, 1)), g2: T(new THREE.Vector4()), p: px(), time: T(0) }, { ...(Q.ssao ? { AO: 1 } : {}), ...(Q.blur ? { BLUR: 1 } : {}) });
    // sky dome
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...G, ivp: T(new THREE.Matrix4()) }, defines: { HQ: 0 }, vertexShader: 'uniform mat4 ivp; varying vec3 vD; void main(){ gl_Position=vec4(position.xy,1.,1.); vec4 a=ivp*vec4(position.xy,1.,1.); vD=a.xyz/a.w; }', fragmentShader: `varying vec3 vD; ${LIGHT} void main(){ vec3 d=normalize(vD-uCam); vec3 c=skyCol(d,0.); float s=max(dot(d,uSun),0.); c+=vec3(1.,.9,.72)*(smoothstep(.99985,.99995,s)*18.+.9*pow(s,900.)+.16*pow(s,60.)); gl_FragColor=vec4(c,1.); }`, depthWrite: false, depthFunc: THREE.LessEqualDepth }));
    sky.frustumCulled = false; sky.renderOrder = 50; this.sky = sky; this.scene.add(sky);
  }
  resize(w, h, dpr) {
    w = Math.max(2, Math.round(w * dpr)); h = Math.max(2, Math.round(h * dpr)); if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.rt.setSize(w, h); let a = w, b = h;
    this.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); if (this.ups[i]) this.ups[i].setSize(a, b); }); this.aoRT.forEach(t => t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)));
  }
  _q(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  _shadow(rt, scene, cam) { this.r.setRenderTarget(rt); this.r.clear(true, true, false); this.r.render(scene, cam); }
  render(dt, focus) {
    const { r, cam, vcam } = this; r.info.reset(); cam.aspect = vcam.aspect = this.w / this.h; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); cam.updateMatrixWorld(); G.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    this.dirtyT -= dt; if (this.dirty && this.dirtyT <= 0) { this._shadow(this.shS, this.sStatic, this.scam); this.dirty = false; this.dirtyT = 0.22; }
    // live shadow map follows the player, snapped to texels
    const c = this.dcam, f = new THREE.Vector3(); cam.getWorldDirection(f); f.y *= 0.3; f.multiplyScalar(this.dR * 0.55).add(focus); const t = this.dR * 2 / this.shD.width; c.position.copy(W.sun).multiplyScalar(130).add(f); c.lookAt(f); c.updateMatrixWorld(); const l = f.clone().applyMatrix4(c.matrixWorldInverse), o = new THREE.Vector3(Math.round(l.x / t) * t - l.x, Math.round(l.y / t) * t - l.y, 0).transformDirection(c.matrixWorld).multiplyScalar(Math.hypot(Math.round(l.x / t) * t - l.x, Math.round(l.y / t) * t - l.y));
    c.position.add(o); c.updateMatrixWorld(); G.uShD.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this._shadow(this.shD, this.sDyn, c);
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), ivp = vp.clone().invert(); this.sky.material.uniforms.ivp.value.copy(ivp);
    r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.scene, cam); r.render(this.fx, cam);
    // first-person arms and weapon: squeezed into the nearest slice of depth so they never clip walls
    const gl = r.getContext(); gl.depthRange(0, 0.018); r.render(this.view, vcam); gl.depthRange(0, 1);
    const d = this.rt.depthTexture;
    if (Q.ssao) { const u = this.mAO.uniforms; u.d.value = d; u.ip.value.copy(cam.projectionMatrixInverse); u.pr.value.set(cam.projectionMatrix.elements[0] * 0.5, cam.projectionMatrix.elements[5] * 0.5, 0, 0); u.p.value.set(1 / this.w, 1 / this.h); this._q(this.mAO, this.aoRT[0]); const v = this.mAOb.uniforms; v.t.value = this.aoRT[0].texture; v.d.value = d; v.p.value.set(2 / this.w, 2 / this.h); v.nf.value.set(cam.near, cam.far); this._q(this.mAOb, this.aoRT[1]); }
    let src = this.rt; const D = this.mDown.uniforms; this.mips.forEach((m, i) => { D.t.value = src.texture; D.p.value.set(1 / src.width, 1 / src.height); D.k.value = i ? 0 : 1.15; this._q(this.mDown, m); src = m; });
    const U = this.mUp.uniforms; for (let i = this.ups.length - 1; i >= 0; i--) { U.t.value = src.texture; U.b.value = this.mips[i].texture; U.p.value.set(1 / src.width, 1 / src.height); this._q(this.mUp, this.ups[i]); src = this.ups[i]; }
    const u = this.mOut.uniforms, g = this.grade; u.t.value = this.rt.texture; u.bl.value = src.texture; u.ao.value = this.aoRT[1].texture; u.d.value = d; u.rp.value.multiplyMatrices(this.prevVP, ivp); u.p.value.set(1 / this.w, 1 / this.h); u.time.value = (G.uTime.value * 60) % 64; u.g.value.set(g.hurt, g.heal, g.flash, g.fade); u.g2.value.set(g.blur * clamp(0.0085 / Math.max(dt, 1e-3), 0, 1), g.dead, 0, 0);
    this._q(this.mOut, null); this.prevVP.copy(vp);
  }
}
