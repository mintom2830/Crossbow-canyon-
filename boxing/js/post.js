// 6 smoke (ray-marched, shadowed light shafts) and 7 camera (depth of field, motion blur, bloom, film response).
import * as THREE from 'three';
import { G } from './materials.js';
export const EXPO = .37;                      // camera stop for the ring lights
const HF = THREE.HalfFloatType, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const VS = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
const COMMON = `precision highp float; varying vec2 vUv; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
class Pass { constructor(fs, uniforms) { this.m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: COMMON + fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false }); this.u = uniforms; this.mesh = new THREE.Mesh(tri, this.m); this.mesh.frustumCulled = false; this.cam = new THREE.Camera(); } render(r, target) { r.setRenderTarget(target); r.render(this.mesh, this.cam); } }
const u = v => ({ value: v });

/** Makes a picture bigger without going soft: each new dot is filtered along the edge that runs through it, not across it.
 *  Follows AMD FidelityFX Super Resolution 1 (EASU, then RCAS). Copyright (c) 2021 Advanced Micro Devices, Inc., MIT licence, see vendor/FSR-LICENSE.txt */
const ENLARGE = `uniform sampler2D t; uniform vec2 sz; ivec2 top_;
  vec3 tx(ivec2 p){ return texelFetch(t,clamp(p,ivec2(0),top_),0).rgb; } float lu(vec3 c){ return c.g+.5*(c.r+c.b); }
  void edge(inout vec2 d,inout float len,float w,float a,float b,float c,float e,float f){ // a above, b left, c here, e right, f below
    float x=e-b, k=clamp(abs(x)/max(max(abs(e-c),abs(c-b)),1e-5),0.,1.); d.x+=x*w; len+=k*k*w; float y=f-a; k=clamp(abs(y)/max(max(abs(f-c),abs(c-a)),1e-5),0.,1.); d.y+=y*w; len+=k*k*w; }
  void tap(inout vec3 S,inout float W,vec2 o,vec2 d,vec2 l,float lob,float clp,vec3 c){ vec2 v=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*l; float r=min(dot(v,v),clp), b=.4*r-1., a=lob*r-1.; float w=(1.5625*b*b-.5625)*a*a; S+=c*w; W+=w; }
  void main(){ top_=ivec2(sz)-1; vec2 q=vUv*sz-.5, f=floor(q); q-=f; ivec2 p=ivec2(f);
    vec3 b=tx(p+ivec2(0,-1)),c=tx(p+ivec2(1,-1)),e=tx(p+ivec2(-1,0)),F=tx(p),g=tx(p+ivec2(1,0)),h=tx(p+ivec2(2,0)),i=tx(p+ivec2(-1,1)),j=tx(p+ivec2(0,1)),k=tx(p+ivec2(1,1)),l=tx(p+ivec2(2,1)),n=tx(p+ivec2(0,2)),o=tx(p+ivec2(1,2));
    float bL=lu(b),cL=lu(c),eL=lu(e),fL=lu(F),gL=lu(g),hL=lu(h),iL=lu(i),jL=lu(j),kL=lu(k),lL=lu(l),nL=lu(n),oL=lu(o); vec2 d=vec2(0.); float len=0.;
    edge(d,len,(1.-q.x)*(1.-q.y),bL,eL,fL,gL,jL); edge(d,len,q.x*(1.-q.y),cL,fL,gL,hL,kL); edge(d,len,(1.-q.x)*q.y,fL,iL,jL,kL,nL); edge(d,len,q.x*q.y,gL,jL,kL,lL,oL);
    float r=dot(d,d); if(r<1./32768.) d=vec2(1.,0.); else d*=inversesqrt(r); len*=.5; len*=len; float st=dot(d,d)/max(abs(d.x),abs(d.y)); vec2 L=vec2(1.+(st-1.)*len,1.-.5*len); float lob=.5+(.21-.5)*len, clp=1./lob; vec3 S=vec3(0.); float W=0.;
    tap(S,W,vec2(0,-1)-q,d,L,lob,clp,b); tap(S,W,vec2(1,-1)-q,d,L,lob,clp,c); tap(S,W,vec2(-1,0)-q,d,L,lob,clp,e); tap(S,W,-q,d,L,lob,clp,F); tap(S,W,vec2(1,0)-q,d,L,lob,clp,g); tap(S,W,vec2(2,0)-q,d,L,lob,clp,h);
    tap(S,W,vec2(-1,1)-q,d,L,lob,clp,i); tap(S,W,vec2(0,1)-q,d,L,lob,clp,j); tap(S,W,vec2(1,1)-q,d,L,lob,clp,k); tap(S,W,vec2(2,1)-q,d,L,lob,clp,l); tap(S,W,vec2(0,2)-q,d,L,lob,clp,n); tap(S,W,vec2(1,2)-q,d,L,lob,clp,o);
    gl_FragColor=vec4(clamp(S/W,min(min(F,g),min(j,k)),max(max(F,g),max(j,k))),1.); }`;
const CRISP = `uniform sampler2D t; uniform vec2 sz; uniform float k; void main(){ ivec2 p=ivec2(gl_FragCoord.xy), m=ivec2(sz)-1; vec3 e=texelFetch(t,p,0).rgb,b=texelFetch(t,max(p-ivec2(0,1),ivec2(0)),0).rgb,d=texelFetch(t,max(p-ivec2(1,0),ivec2(0)),0).rgb,f=texelFetch(t,min(p+ivec2(1,0),m),0).rgb,h=texelFetch(t,min(p+ivec2(0,1),m),0).rgb;
    vec3 lo=min(min(b,d),min(f,h)), hi=max(max(b,d),max(f,h)), a=min(lo,e)/(4.*hi+1e-4), c=(1.-max(hi,e))/(4.*lo-4.-1e-4); vec3 q=max(-a,c); float w=max(-.1875,min(max(q.r,max(q.g,q.b)),0.))*k; gl_FragColor=vec4((w*(b+d+f+h)+e)/(4.*w+1.),1.); }`;

export class Post {
  constructor(r, arena) {
    this.r = r; this.arena = arena; this.q = { smoke: 1, lens: 1, bloom: 1, msaa: 4 }; const beams = [[-4.1, 4.1], [4.1, 4.1], [-4.1, -4.1], [4.1, -4.1], [0, 4.1], [0, -4.1]];
    this.vol = new Pass(`
      uniform sampler2D tD,tS0,tS1; uniform mat4 uInv,uM0,uM1; uniform vec3 uCam,uP0,uP1,uC0,uC1; uniform vec3 uB[6],uT0,uT1; uniform float uTime,uK,uSteps,uFr,uVR;
            #include <packing>
      float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float smoke(vec3 p){ vec3 q=p*.55+vec3(uTime*.045,-uTime*.03,uTime*.02); float n=n3(q)*.6+n3(q*2.3+n3(q)*1.5)*.4; float low=exp(-max(p.y+.2,0.)*.9)*.55; return (.14+smoothstep(.36,.76,n)*1.5)*(.55+low); }
      float shad(sampler2D m,mat4 M,vec3 p){ vec4 c=M*vec4(p,1.); c.xyz/=c.w; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.; return step(c.z-.0008,unpackRGBAToDepth(texture2D(m,c.xy))); }
      float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796; }
      vec3 spot(vec3 p,vec3 L,vec3 T,vec3 col,vec3 rd,float ca){ vec3 d=p-L; float l2=dot(d,d); vec3 n=d/sqrt(l2); float cone=smoothstep(ca,ca+.10,dot(n,normalize(T-L))); return col*cone/l2*(hg(dot(n,-rd),-.45)+.03); }
      void main(){ float z=texture2D(tD,vUv).r; vec4 w=uInv*vec4(vUv*2.-1.,z*2.-1.,1.); w.xyz/=w.w; vec3 rd=w.xyz-uCam; float L=min(length(rd),15.); rd=normalize(rd);
        float dt=L/uSteps, t=dt*fract(ign(gl_FragCoord.xy)+uFr*.618); vec3 S=vec3(0.); float T=1.;
        for(int i=0;i<28;i++){ if(float(i)>=uSteps) break; vec3 p=uCam+rd*t; t+=dt; if(p.y>8.) continue; float dn=smoke(p)*uK*.017*smoothstep(uVR*2.2,uVR,length(p.xz)); 
          vec3 l=spot(p,uP0,uT0,uC0,rd,.735)*shad(tS0,uM0,p)+spot(p,uP1,uT1,uC1,rd,.735)*shad(tS1,uM1,p)+vec3(.0065,.0075,.011);
          for(int k=0;k<6;k++){ vec3 d=p-uB[k]; float a=dot(d,normalize(vec3(0.,.3,0.)-uB[k])); vec3 ax=normalize(vec3(0.,.3,0.)-uB[k]); float r=length(d-ax*a), wd=.10+a*.085; if(a>0.) l+=vec3(.80,.88,1.)*exp(-r*r/(wd*wd)*2.2)*3.4/(1.+a*a*.16); }
          float e=exp(-dn*dt); S+=T*l*(1.-e)*8.; T*=e; }
        gl_FragColor=vec4(S,T); }`, { tD: u(null), tS0: u(null), tS1: u(null), uInv: u(new THREE.Matrix4()), uM0: u(new THREE.Matrix4()), uM1: u(new THREE.Matrix4()), uCam: u(new THREE.Vector3()), uP0: u(arena.key.position), uP1: u(arena.fill.position), uT0: u(arena.key.target.position), uT1: u(arena.fill.target.position), uVR: u(5), uC0: u(new THREE.Vector3(1, .95, .88).multiplyScalar(36)), uC1: u(new THREE.Vector3(.85, .92, 1).multiplyScalar(26)), uB: u(beams.map(([x, z]) => new THREE.Vector3(x, 6.0, z))), uTime: G.uTime, uK: u(1), uSteps: u(18), uFr: u(0) });
    // the haze is worked out coarsely, then smoothed, but never across the edge of something: that would leave a halo round it
    this.volB = new Pass(`uniform sampler2D t,tD; uniform vec2 px,uNF; float lin(float z){ return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); } void main(){ vec4 s=vec4(0.); float w=0., z0=lin(texture2D(tD,vUv).r); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=vUv+vec2(x,y)*px; float z=lin(texture2D(tD,q).r), k=(2.-abs(float(x)))*(2.-abs(float(y)))/(1.+30.*abs(z-z0)/z0); s+=texture2D(t,q)*k; w+=k; } gl_FragColor=s/w; }`, { t: u(null), tD: u(null), px: u(new THREE.Vector2()), uNF: u(new THREE.Vector2(.1, 80)) });
    this.lens = new Pass(`
      uniform sampler2D t,tD; uniform mat4 uInv,uPrev; uniform vec2 px; uniform vec4 uG[4]; uniform vec2 uGv[4]; uniform float uFocus,uAp,uN,uF,uMB,uFr,uMax;
      float lin(float z){ return uN*uF/(uF-z*(uF-uN)); }
      float coc(float z){ float c=(1./uFocus-1./z)*uAp; return clamp(abs(c)-.35,0.,uMax); }
      void main(){ float d=texture2D(tD,vUv).r, z=lin(d); float c=coc(z); vec4 w=uInv*vec4(vUv*2.-1.,d*2.-1.,1.); w/=w.w; vec4 p=uPrev*w; vec2 v=(vUv-(p.xy/p.w*.5+.5))*uMB; float as=px.x/px.y;
        vec3 s=texture2D(t,vUv).rgb; float jg=ign(gl_FragCoord.xy+uFr*5.588); bool smear=false; vec2 A=vec2(1.,as);
        for(int i=0;i<4;i++){ vec2 ab=uGv[i]; float L=length(ab*A); ab*=min(1.,.085/max(L,1e-6)); L=min(L,.085); if(L<px.x*2.||uG[i].z<=0.) continue; float R=uG[i].z*1.15; vec2 q0=(vUv-uG[i].xy)*A; float h=clamp(dot(q0,-ab*A)/(L*L),0.,1.); if(length(q0+ab*A*h)>R) continue;
          bool on=abs(z-uG[i].w)<.24&&length(q0)<R; vec3 acc=vec3(0.); float cov=0.; for(int j=0;j<12;j++){ vec2 q=vUv+ab*((float(j)+jg)/12.); float zq=lin(texture2D(tD,q).r); bool g=abs(zq-uG[i].w)<.24&&length((q-uG[i].xy)*A)<R; acc+=(g||on)?texture2D(t,q).rgb:s; if(g) cov+=1.; }
          if(z>uG[i].w-.26&&cov>0.){ s=acc/12.; smear=true; } }
        float vl=length(v*vec2(1.,as)); v*=min(1.,.016/max(vl,1e-6)); if(smear){ gl_FragColor=vec4(s,1.); return; } float a=ign(gl_FragCoord.xy+uFr*5.588)*6.2831853, j=ign(gl_FragCoord.yx+uFr*3.1); float W=1.;
        if(c<.4&&vl<px.x*.7){ // still might be covered by blurred foreground
          float nb=0.; for(int i=0;i<4;i++){ float zz=lin(texture2D(tD,vUv+vec2(cos(a+float(i)*1.571),sin(a+float(i)*1.571))*px*5.).r); if(zz<z*.8) nb=max(nb,coc(zz)); } if(nb<1.){ gl_FragColor=vec4(s,1.); return; } c=max(c,.5); }
        float R=max(c,uMax*.5*step(.5,c)); 
        for(int i=0;i<22;i++){ float f=(float(i)+.5)/22., rr=sqrt(f)*max(c,1.5), th=float(i)*2.39996+a; vec2 o=vec2(cos(th),sin(th))*rr*px+v*(fract(f*7.+j)-.5); vec2 q=vUv+o; float zs=lin(texture2D(tD,q).r), cs=coc(zs); float k=zs>z+.15?min(cs,c)+step(vl*.5,px.x)*.0:max(cs,0.); float ww=clamp(k-rr+1.2,0.,1.); ww=max(ww,smoothstep(px.x*.7,px.x*3.,vl)*step(abs(zs-z),.9)); vec3 e=texture2D(t,q).rgb; ww*=1.+min(max(e.r,max(e.g,e.b)),12.)*.18*step(1.,c); s+=min(e,vec3(24.))*ww; W+=ww; }
        gl_FragColor=vec4(s/W,1.); }`, { t: u(null), tD: u(null), uInv: u(new THREE.Matrix4()), uPrev: u(new THREE.Matrix4()), px: u(new THREE.Vector2()), uG: u([0, 1, 2, 3].map(() => new THREE.Vector4(-9, -9, 0, 0))), uGv: u([0, 1, 2, 3].map(() => new THREE.Vector2())), uFocus: u(4), uAp: u(20), uN: u(.1), uF: u(80), uMB: u(.45), uFr: u(0), uMax: u(11) });
    this.down = new Pass(`uniform sampler2D t; uniform vec2 px; uniform float uFirst,uE; void main(){ vec3 s=vec3(0.); float W=0.; for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 o=(vec2(x,y)*2.-1.); vec3 c=texture2D(t,vUv+o*px).rgb; float w=1.; if(uFirst>.5){ c=min(c*uE,vec3(14.)); float l=max(c.r,max(c.g,c.b)); w=1./(1.+l*.25); c*=smoothstep(.95,2.6,l); } s+=c*w; W+=w; } gl_FragColor=vec4(s/W,1.); }`, { t: u(null), px: u(new THREE.Vector2()), uFirst: u(0), uE: u(EXPO) });
    this.up = new Pass(`uniform sampler2D t,t2; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) s+=texture2D(t,vUv+vec2(x,y)*px*1.2).rgb*(2.-abs(float(x)))*(2.-abs(float(y))); gl_FragColor=vec4(s/16.*.92+texture2D(t2,vUv).rgb,1.); }`, { t: u(null), t2: u(null), px: u(new THREE.Vector2()) });
    this.comp = new Pass(`
      #include <tonemapping_pars_fragment>
      uniform sampler2D t,tB,tV,tD; uniform vec2 vSz,uNF; float lin(float z){ return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
      vec4 haze(vec2 uv){ vec2 q=uv*vSz-.5, f=floor(q); q-=f; float z0=lin(texture2D(tD,uv).r), W=0.; vec4 S=vec4(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1), p=(f+o+.5)/vSz; float w=mix(1.-q.x,q.x,o.x)*mix(1.-q.y,q.y,o.y), z=lin(texture2D(tD,p).r); w=(w+.02)/(1.+40.*abs(z-z0)/z0); S+=texture2D(tV,p)*w; W+=w; } return S/W; }
      uniform float uStage,uTime,uHurt,uCA,uFade,uExp,uSat,uGrain,uBloom,uVig; uniform vec2 px; uniform vec3 uFlashC; uniform vec4 uSide; uniform float uLid,uDbl,uTear,uTun,uDes,uSharp,uAir;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      // blood running into an eye from the brow: q.x = distance from that side, q.y = down from the top
      float film(vec2 q,float s){ return smoothstep(0.,.32,s*1.05-length(q*vec2(1.5,.80))+(vn(q*vec2(13.,3.)+vec2(0.,-uTime*.12))-.5)*.42)*step(.01,s); }
      void main(){ vec2 c=vUv-.5; float cam=step(6.5,uStage), r2=dot(c,c); vec2 uv=vUv;
        if(uTear>.002){ vec2 q=vUv*vec2(6.,3.6); uv+=vec2(sin(q.y*2.7+uTime*1.7+sin(q.x*2.1+uTime)),cos(q.x*2.3-uTime*1.3+sin(q.y*3.1)))*.0050*uTear; }
        vec2 o=c*r2*(uGrain>.03?.005+uCA*.022:0.)*cam; vec3 col; vec3 e=texture2D(t,uv).rgb; if(cam>.5) col=vec3(texture2D(t,uv+o).r,e.g,texture2D(t,uv-o).b); else col=e;
        // crisp edges: sharpen against the four neighbours, but never beyond the brightest and darkest of them
        if(uSharp>.001){ vec3 a=texture2D(t,uv+vec2(px.x,0.)).rgb, b=texture2D(t,uv-vec2(px.x,0.)).rgb, d=texture2D(t,uv+vec2(0.,px.y)).rgb, f=texture2D(t,uv-vec2(0.,px.y)).rgb; vec3 lo=min(min(a,b),min(d,min(f,e))), hi=max(max(a,b),max(d,max(f,e))); vec3 w=sqrt(clamp(lo/max(hi,vec3(1e-4)),0.,1.)); col=clamp(col+(col*4.-a-b-d-f)*uSharp*(.25+.75*w)*.25,lo*.86,hi*1.12); }
        if(uTear>.002){ vec3 s=col; for(int i=0;i<8;i++){ float a=float(i)*2.39996, r=sqrt((float(i)+.5)/8.); s+=min(texture2D(t,uv+vec2(cos(a),sin(a))*r*px*10.*uTear).rgb,vec3(20.)); } col=s/9.; }
        // concussion: the two eyes stop agreeing
        if(uDbl>.002){ vec2 d=vec2(.017+.008*sin(uTime*1.3),.006*sin(uTime*.9))*uDbl; col=mix(col,.5*(texture2D(t,uv+d).rgb+texture2D(t,uv-d).rgb),min(1.,uDbl*1.4)); }
        if(uStage>5.5&&uAir>.5){ vec4 v=haze(uv); col=col*v.a+v.rgb; }
        col*=uExp; if(cam>.5){ vec3 b=texture2D(tB,uv).rgb; col+=b*uBloom*(1.+uTear*1.2)*vec3(.95,1.,1.08); } col+=uFlashC; col=AgXToneMapping(col); 
        // print look: more contrast, cool shadows, warm highlights
        float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,uSat); if(uStage>1.5){ col=mix(col,col*col*(3.-2.*col),.42); if(cam>.5){ l=dot(col,vec3(.2126,.7152,.0722)); col*=mix(vec3(.93,1.,1.08),vec3(1.05,1.,.94),smoothstep(.05,.6,l)); } }
        col=mix(12.92*col,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));
        if(cam>.5){ col*=1.-smoothstep(.12,.62,r2)*uVig; col=mix(col,vec3(dot(col,vec3(.333)))*vec3(1.05,.42,.38),uHurt*smoothstep(.08,.45,r2)); float g=h(gl_FragCoord.xy*.731+fract(uTime)*91.)-.5; col+=g*uGrain*(1.-.6*l); }
        if(uDes>.001) col=mix(col,vec3(dot(col,vec3(.3,.59,.11)))*vec3(.97,1.,1.03),uDes);
        // swollen lids close in from their own side (x left, y right), blood films (z, w)
        if(uSide.x+uSide.y+uSide.z+uSide.w>.002){ float w=.045*sin(vUv.y*5.+.6)+.10*(vUv.y-.45)*(vUv.y-.45); vec2 q=vec2(vUv.x,1.-vUv.x)-w, s=uSide.xy; vec2 m=smoothstep(s*.35,s*.35-.19,q)*smoothstep(0.,.25,s); float a=max(m.x,m.y); col=mix(col,vec3(.045,.012,.010)*(.6+.4*vUv.y),a*.97);
          float b=max(film(vec2(vUv.x,1.-vUv.y),uSide.z),film(vec2(1.-vUv.x,1.-vUv.y),uSide.w)); col=mix(col,col*vec3(.62,.05,.04)+vec3(.075,.002,.002),b*.86); }
        if(uTun>.001) col*=1.-uTun*smoothstep(.62-.42*uTun,.86-.30*uTun,length(c*vec2(1.25,1.05)));
        if(uLid>.002){ float bow=c.x*c.x*.55, yt=mix(1.16,.47,uLid)-bow*uLid, yb=mix(-.14,.47,uLid)+bow*.7*uLid; col*=smoothstep(yt,yt-.15,vUv.y)*smoothstep(yb,yb+.11,vUv.y)*(1.-.25*uLid); }
        gl_FragColor=vec4(col*uFade,1.); }`, { t: u(null), tB: u(null), tV: u(null), tD: u(null), vSz: u(new THREE.Vector2(1, 1)), uNF: u(new THREE.Vector2(.1, 80)), uStage: G.uStage, uTime: G.uTime, uHurt: u(0), uCA: u(0), uFade: u(1), uExp: u(1), uSat: u(1.12), uGrain: u(.040), uBloom: u(.085), uVig: u(.55), px: u(new THREE.Vector2()), uFlashC: u(new THREE.Vector3()), uSide: u(new THREE.Vector4()), uLid: u(0), uDbl: u(0), uTear: u(0), uTun: u(0), uDes: u(0), uSharp: u(0), uAir: u(1), toneMappingExposure: u(1) });
    this.big = new Pass(ENLARGE, { t: u(null), sz: u(new THREE.Vector2()) }); this.crisp = new Pass(CRISP, { t: u(null), sz: u(new THREE.Vector2()), k: u(.85) });
    this.prev = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.fr = 0; this.hasPrev = false;
  }
  /** w, h: how many dots the scene is drawn with. W, H: how many the screen has */
  resize(w, h, W = w, H = h) {
    this.w = w; this.h = h; this.W = W; this.H = H; for (const k of ['scene', 'lensRT', 'v1', 'v2', 'flat', 'wide']) this[k]?.dispose(); this.bl?.forEach(b => b.dispose()); this.bu?.forEach(b => b.dispose());
    this.scene = rt(w, h, { depthBuffer: true, samples: this.q.msaa }); this.scene.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.lensRT = rt(w, h); const d = this.q.smoke > 1 ? 3 : 4; this.v1 = rt(w / d, h / d); this.v2 = rt(w / d, h / d);
    const b8 = { type: THREE.UnsignedByteType }; this.flat = this.wide = null; if (W > w || H > h) { this.flat = rt(w, h, b8); this.wide = rt(W, H, b8); }
    this.bl = []; this.bu = []; for (let i = 1; i <= 6; i++) { this.bl.push(rt(w >> i, h >> i)); if (i < 6) this.bu.push(rt(w >> i, h >> i)); } G.uRes.value.set(w, h);
  }
  /** builds every step that any quality level may need, so that changing level in a fight costs nothing. Call it while loading */
  ready(film) {
    const r = this.r, w = [], on = (t, ...ps) => { r.setRenderTarget(t); for (const p of ps) w.push(r.compileAsync(p.mesh, p.cam)); };
    on(this.v1, this.vol, this.volB, this.down, this.up, this.comp, this.big, ...film ? [this.lens] : []); on(null, this.comp, this.crisp); r.setRenderTarget(null); return Promise.all(w);
  }
  render(scene, cam, o) {
    const r = this.r, st = G.uStage.value, A = this.arena; r.setRenderTarget(this.scene); r.clear(); r.render(scene, cam); this.fr = (this.fr + 1) % 64; cam.updateMatrixWorld(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const inv = this.inv ??= new THREE.Matrix4(); inv.copy(this.vp).invert(); if (!this.hasPrev || o.cut) { this.prev.copy(this.vp); this.hasPrev = true; }
    if (this.q.smoke && st > 5.5) { const p = this.vol, k0 = A.key.shadow, k1 = A.fill.shadow; p.u.tD.value = this.scene.depthTexture; p.u.uInv.value.copy(inv); p.u.uCam.value.copy(cam.position); p.u.tS0.value = k0.map?.texture ?? null; p.u.tS1.value = k1.map?.texture ?? null; p.u.uM0.value.copy(k0.matrix); p.u.uM1.value.copy(k1.matrix); p.u.uFr.value = this.fr; p.u.uSteps.value = this.q.smoke > 1 ? 20 : 14; p.u.uK.value = (o.smoke ?? 1) * .40; p.render(r, this.v1); this.volB.u.t.value = this.v1.texture; this.volB.u.tD.value = this.scene.depthTexture; this.volB.u.uNF.value.set(cam.near, cam.far); this.volB.u.px.value.set(1 / this.v1.width, 1 / this.v1.height); this.volB.render(r, this.v2); }
    const film = !!o.film; let src = this.scene; if (film && this.q.lens && st > 6.5) { const p = this.lens, x = p.u; x.t.value = this.scene.texture; x.tD.value = this.scene.depthTexture; x.uInv.value.copy(inv); x.uPrev.value.copy(this.prev); x.px.value.set(1 / this.w, 1 / this.h); x.uFocus.value = o.focus; x.uAp.value = o.aperture * this.h / 1080; x.uMax.value = 13 * this.h / 1080; x.uN.value = cam.near; x.uF.value = cam.far; x.uFr.value = this.fr; o.gloves?.forEach((g, i) => { x.uG.value[i].copy(g.p); x.uGv.value[i].copy(g.v); }); p.render(r, this.lensRT); src = this.lensRT; }
    if (this.q.bloom && st > 6.5) { let s = src; this.bl.forEach((b, i) => { this.down.u.t.value = s.texture; this.down.u.px.value.set(.5 / b.width, .5 / b.height).multiplyScalar(i ? 1 : 1); this.down.u.uFirst.value = i ? 0 : 1; this.down.render(r, b); s = b; }); for (let i = 4; i >= 0; i--) { this.up.u.t.value = s.texture; this.up.u.t2.value = this.bl[i].texture; this.up.u.px.value.set(1 / s.width, 1 / s.height); this.up.render(r, this.bu[i]); s = this.bu[i]; } this.comp.u.tB.value = s.texture; }
    const c = this.comp.u; c.t.value = src.texture; c.tV.value = this.v2.texture; c.tD.value = this.scene.depthTexture; c.vSz.value.set(this.v2.width, this.v2.height); c.uNF.value.set(cam.near, cam.far); c.uAir.value = this.q.smoke ? 1 : 0; c.uHurt.value = o.hurt || 0; c.uCA.value = film ? o.ca || 0 : 0; c.uGrain.value = film ? .040 : .014; c.uSharp.value = film || st < 6.5 ? 0 : this.flat ? .35 : .85;   // what is enlarged is sharpened again afterwards
    c.uFade.value = o.fade ?? 1; c.uExp.value = EXPO * (o.exposure ?? 1); c.uSat.value = o.sat ?? 1.12; c.uBloom.value = this.q.bloom ? .085 : 0; c.uFlashC.value.setScalar(o.flash || 0); const z = o.eyes || {}; c.uSide.value.set(z.sl || 0, z.sr || 0, z.bl || 0, z.br || 0); c.uLid.value = z.lid || 0; c.uDbl.value = film ? z.dbl || 0 : 0; c.uTear.value = film ? z.tear || 0 : 0; c.uTun.value = z.tun || 0; c.uDes.value = z.des || 0; c.px.value.set(1 / this.w, 1 / this.h); this.comp.render(r, this.flat);
    if (this.flat) { this.big.u.t.value = this.flat.texture; this.big.u.sz.value.set(this.w, this.h); this.big.render(r, this.wide); this.crisp.u.t.value = this.wide.texture; this.crisp.u.sz.value.set(this.W, this.H); this.crisp.render(r, null); } this.prev.copy(this.vp);
  }
}
/** planar reflection of the fighters in the canvas. It is only ever seen blurred, so it is drawn small and with the plainest shadows */
export class Mirror {
  resize(n) { if (n && n !== this.size) { this.size = n; this.rt.setSize(n, n); } }
  constructor(size) { this.rt = rt(size, size, { depthBuffer: true, samples: 0 }); this.size = size; this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(1); G.uMirror.value = this.rt.texture; }
  render(r, scene, cam) {
    const c = this.cam, p = cam.position, d = new THREE.Vector3(); cam.getWorldDirection(d); c.position.set(p.x, -p.y, p.z); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); c.up.set(up.x, -up.y, up.z); c.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    G.uMirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const bg = scene.background; scene.background = null; const taps = G.uTaps.value; G.uTaps.value = 6; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); G.uTaps.value = taps; scene.background = bg; r.shadowMap.autoUpdate = sh; }
}
