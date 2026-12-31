// Renderer: one physically based material for the whole world, sun shadows (a sharp cached
// map for the town plus a live one for moving things), HDR target, then occlusion and contact
// shadows, screen-space reflections, sunlit haze, bloom, eye adaptation, motion blur and grade.
import { THREE, W, clamp } from './core.js';

export const NB = 18; // bones per character
export const G = { // uniforms shared by every material
  tAlb: { value: null }, tNrm: { value: null }, tSky: { value: null }, tPaint: { value: null },
  tG0: { value: null }, tG1: { value: null }, tG2: { value: null }, uGMin: { value: new THREE.Vector3() }, uGInv: { value: new THREE.Vector3() },
  uSun: { value: W.sun.clone() }, uSunC: { value: new THREE.Vector3(3.45, 3.22, 2.86) },
  uShS: { value: new THREE.Matrix4() }, uShD: { value: new THREE.Matrix4() }, tShS: { value: null }, tShD: { value: null }, uShT: { value: new THREE.Vector4() },
  uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uLod: { value: new THREE.Vector2(0, 9) }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uFlashC: { value: new THREE.Vector3(1, 0.6, 0.25) },
};

// SQ is how much work a surface gets: 0 low, 1 medium, 2 high, 3 ultra
export const LIGHT = /* glsl */`
#ifndef SQ
#define SQ 1
#endif
uniform sampler2D tSky; uniform highp sampler3D tG0,tG1,tG2; uniform vec3 uGMin,uGInv,uSun,uSunC,uCam; uniform mat4 uShS,uShD; uniform highp sampler2DShadow tShS,tShD; uniform vec4 uShT; uniform vec4 uFlash; uniform vec3 uFlashC; uniform float uTime;
vec2 skyUv(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5, 1.-min(acos(clamp(d.y,-1.,1.))*.31830989/.53,.999)); }
vec3 skyCol(vec3 d,float lod){ vec3 c=textureLod(tSky,skyUv(d),lod).rgb; c=c*c*(.3*c+.7); float l=dot(c,vec3(.3,.59,.11)); return c*(1.05+1.9*l*l); }
vec3 giE(vec3 p,vec3 n){ vec3 q=((p+n*1.5)-uGMin)*uGInv; q=q.xzy; vec4 k=vec4(1.,n); return max(vec3(dot(texture(tG0,q),k),dot(texture(tG1,q),k),dot(texture(tG2,q),k)),vec3(.012)); }
float shTap(sampler2DShadow t,vec3 c,float s){
#if SQ>2
  float r=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) r+=texture(t,vec3(c.xy+vec2(x,y)*s*1.25,c.z)); return r/9.;
#elif SQ>0
  return (texture(t,vec3(c.xy+vec2(-.75,-.4)*s,c.z))+texture(t,vec3(c.xy+vec2(.4,-.75)*s,c.z))+texture(t,vec3(c.xy+vec2(.75,.4)*s,c.z))+texture(t,vec3(c.xy+vec2(-.4,.75)*s,c.z)))*.25;
#else
  return (texture(t,vec3(c.xy+vec2(-.5)*s,c.z))+texture(t,vec3(c.xy+vec2(.5)*s,c.z)))*.5;
#endif
}
float shadow(vec3 p,vec3 n){ float k=1.-max(0.,dot(n,uSun)); vec3 c=(uShS*vec4(p+n*(uShT.z*(.7+1.6*k)),1.)).xyz; float s=1.;
  if(all(greaterThan(c.xy,vec2(0.)))&&all(lessThan(c.xy,vec2(1.)))) s=shTap(tShS,c,uShT.x);
#ifndef VIEW
  vec3 d=(uShD*vec4(p+n*(uShT.w*(.7+1.2*k)),1.)).xyz; vec2 b=min(d.xy,1.-d.xy); if(min(b.x,b.y)>.0&&d.z<1.) s=min(s,mix(1.,
#if SQ>1
    shTap(tShD,d,uShT.y)
#else
    texture(tShD,d)
#endif
    ,smoothstep(0.,.05,min(b.x,b.y))));
#endif
  return s; }
// aerial perspective: distance washes towards the colour of the horizon in that direction
vec3 fog(vec3 c,vec3 p){ vec3 v=p-uCam; float d=length(v); v/=max(d,1e-3); float h=exp(-max(0.,(p.y+uCam.y)*.5)*.014); float f=1.-exp(-d*.00062*h-pow(d*.00115,2.)); float s=pow(max(dot(v,uSun),0.),6.); return mix(c,mix(vec3(.50,.62,.80),vec3(.95,.92,.86),s*.6),f); }
vec3 flash(vec3 p,vec3 n){ vec3 d=uFlash.xyz-p; float l=dot(d,d); return uFlashC*uFlash.w*(max(dot(n,d)/sqrt(l+1e-3),0.)*.8+.2)/(1.+l); }
// GGX sun, bounced light from the volume, sky reflection with a cheap occlusion estimate
vec3 shade(vec3 p,vec3 gn,vec3 n,vec3 alb,float rough,float metal,float ao,float sh){
  vec3 V=normalize(uCam-p), H=normalize(V+uSun); float nl=max(dot(n,uSun),0.), nv=max(dot(n,V),.02), nh=max(dot(n,H),0.), vh=max(dot(V,H),0.);
  float a=max(rough*rough,.004), a2=a*a; vec3 F0=mix(vec3(.04),alb,metal), dif=alb*(1.-metal);
  float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)), Vis=.5/mix(2.*nl*nv,nl+nv,a); vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
  vec3 E=giE(p,mix(gn,n,.8)); vec3 mb=max(vec3(ao),((ao*(alb*2.04-.33)+(alb*-4.80+.64))*ao+(alb*2.76+.69))*ao);
  vec3 col=(dif+F*min(D*Vis,30.)*3.1416)*uSunC*nl*sh + dif*E*mb + dif*flash(p,n);
  vec3 R=reflect(-V,n); float hz=clamp(1.+dot(R,gn)*1.4,0.,1.); 
#if SQ>1
  float occ=clamp(dot(giE(p+gn*.5,normalize(gn+R)),vec3(.33))*1.7,0.,1.)*ao*hz*hz;
#else
  float occ=clamp(dot(E,vec3(.33))*1.7,0.,1.)*ao*hz*hz;
#endif
   vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04); vec4 r=rough*c0+c1; float a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a4+r.zw;
  vec3 env=R.y>-.05?skyCol(R,rough*8.):vec3(.24,.23,.21); env=mix(vec3(.27,.255,.23),env,smoothstep(-.25,.15,R.y)); col+=env*(F0*ab.x+ab.y)*occ; return col; }
`;

const VERT = /* glsl */`
attribute vec4 tint, mat;
#ifdef SKIN
attribute vec3 skin; uniform mat4 uB[NB];
#endif
#ifdef USE_INSTANCING
attribute vec4 iMat;
#endif
varying vec3 vP,vN; varying vec2 vUv; varying vec4 vT; flat varying vec4 vM; uniform float uTime; uniform vec3 uCam; uniform vec2 uLod;
void main(){ vec3 p=position, n=normal; vT=vec4(tint.rgb*tint.rgb,tint.a); vM=mat; vUv=uv;
#ifdef SKIN
  mat4 b=uB[int(skin.x)]*skin.z+uB[int(skin.y)]*(1.-skin.z); p=(b*vec4(p,1.)).xyz; n=mat3(b)*n;
#endif
#ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz; mat3 im=mat3(instanceMatrix); n=im*(n/max(vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),1e-6)); vT.rgb*=instanceColor; vM=vec4(iMat.x,iMat.y,iMat.z,iMat.w);
#endif
  vec4 w=modelMatrix*vec4(p,1.); n=normalize(mat3(modelMatrix)*n);
#if defined(STATIC) && !defined(DEPTH)
  // cables never get thinner than a pixel, so they stay lines instead of breaking into dots
  if(mat.w>198.5&&mat.w<199.5){ w.xyz+=n*max(0.,length(w.xyz-uCam)*.52*exp2(uLod.x-uLod.y)-.012); vM.w=0.; }
#endif
#ifdef STATIC
  // cloth and foliage lean and flutter with gusts that travel across the town
  if(mat.w>199.5){ float s=(mat.w-200.)/55.; vec3 q=w.xyz; float a=uTime*1.9+q.x*.55+q.z*.45, g=.55+.45*sin(uTime*.37+q.x*.06-q.z*.05)+.2*sin(uTime*.91+q.z*.11); w.xyz+=vec3(sin(a)+.5*sin(a*2.3+q.y*2.)+.8*g,.25*sin(a*1.7),cos(a*.9+q.y)+.4*sin(a*2.9)-.5*g)*s*.16*g; if(mat.x>7.5&&mat.x<8.5){ vec3 h=vec3(n.x,0.,n.z); float ph=q.y*5.2+dot(q.xz,vec2(h.z,-h.x))*4.3*sign(h.x+h.z*.37+1e-4)+uTime*5.6, r=s*g*.055; w.xyz+=h*sign(h.x+h.z*.37+1e-4)*sin(ph)*r; n=normalize(n-vec3(0.,1.,0.)*cos(ph)*r*4.6*sign(h.x+h.z*.37+1e-4)); } vM.w=0.; }
#endif
  vP=w.xyz; vN=n; gl_Position=projectionMatrix*viewMatrix*w; }
`;
const FRAG = /* glsl */`
#if defined(STATIC) && !defined(MODEL)
#define WORLD
#endif
uniform highp sampler2DArray tAlb,tNrm; uniform sampler2D tPaint; uniform vec2 uLod; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vT; flat varying vec4 vM;
#ifdef MODEL
uniform highp sampler2DArray tMA,tMN;
#endif
${LIGHT}
#ifdef CHAR
uniform vec4 uHit; uniform vec3 uRim,uDye,uMark;
#endif
// how deep each scanned relief is, in metres
float relief(float l){ return l<.5?0.:l<1.5?.050:l<2.5?.055:l<3.5?.010:l<4.5?.030:l<5.5?.016:l<6.5?.006:l<10.5?0.:l<11.5?.05:l<13.5?0.:l<14.5?.05:l<15.5?0.:l<16.5?.045:l<17.5?.010:l<18.5?.014:l<19.5?.016:0.; }
void main(){ float ly=vM.x; vec3 N=normalize(vN);
#ifndef LEAF
  if(!gl_FrontFacing) N=-N;
#endif
  vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(vUv),uy=dFdy(vUv); vec3 px=cross(dy,N),py=cross(N,dx); float det=dot(dx,px); vec3 T=px*ux.x+py*uy.x, Bt=px*ux.y+py*uy.y;
  vec3 V=uCam-vP; float dist=length(V); V/=dist; vec2 uv=vUv; float psh=1.;
  float dk=abs(det)<1e-12?0.:1./det; vec3 gu=T*dk, gv=Bt*dk;
#ifdef WORLD
  float lu=.5*log2(max(max(dot(ux,ux),dot(uy,uy)),1e-12))+uLod.y;
#endif
#if defined(WORLD) && POM>0 && !defined(LEAF)
  float pd=relief(ly)*smoothstep(PFAR,PFAR*.45,dist);
  if(pd>.0008&&dk!=0.){ float nv=max(dot(V,N),.16); vec2 dv=-vec2(dot(V,gu),dot(V,gv))/nv*pd; float n=mix(float(POM),5.,clamp(dot(V,N),0.,1.)), lh=max(lu-.6,0.), st=1./n, z=1., h=textureLod(tAlb,vec3(uv,ly),lh).a, ph=h, pz=1.; vec2 d=dv*st;
    for(int i=0;i<POM;i++){ if(h>=z) break; ph=h; pz=z; z-=st; uv+=d; h=textureLod(tAlb,vec3(uv,ly),lh).a; }
    float a=h>=z&&pz>z?(h-z)/max((h-z)+(pz-ph),1e-4):0.; uv-=d*a; float h0=mix(h,ph,a);
    float sl=dot(uSun,N); if(sl>.05){ vec2 sv=vec2(dot(uSun,gu),dot(uSun,gv))/max(sl,.2)*pd; float o=0.; for(int i=1;i<=3;i++){ float t=float(i)*.17; o=max(o,(textureLod(tAlb,vec3(uv+sv*t,ly),lh).a-h0-t)*(1.-t)); } psh=1.-clamp(o*7.,0.,1.)*smoothstep(PFAR,PFAR*.45,dist); } }
#endif
#ifdef MODEL
  vec4 A=texture(tMA,vec3(uv,ly)), B=texture(tMN,vec3(uv,ly)); float metal=B.w, ao=1., rough=clamp(B.z*mix(.35,1.65,vM.y/255.),.05,1.);
#else
  #if POM>0
  vec4 A=textureGrad(tAlb,vec3(uv,ly),ux,uy), B=textureGrad(tNrm,vec3(uv,ly),ux,uy);
  #else
  vec4 A=texture(tAlb,vec3(uv,ly)), B=texture(tNrm,vec3(uv,ly));
  #endif
  float metal=vM.z/255., ao=B.w, rough=clamp(B.z*mix(.35,1.65,vM.y/255.),.04,1.);
#endif
  vec3 tx=A.rgb*A.rgb, alb=tx*vT.rgb; 
#if defined(CHAR) && defined(MODEL) && !defined(VIEW)
  alb=mix(alb,ly<.5?tx*uDye*2.2:uMark*max(tx.r,.12),A.a); // dyed cloth, painted markings
#endif
  float im=inversesqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-20)); vec3 sT=T*im*sign(det), sB=Bt*im*sign(det); vec2 nm=B.xy*2.-1.; float refl=0.;
#ifdef LEAF
  float al=A.a*(1.+.35*clamp(log2(max(dot(ux,ux),dot(uy,uy))*1048576.)*.5,0.,6.)); al=(al-.45)/max(fwidth(al),.0001)+.5; if(al<ACUT) discard;
  vec3 n=normalize(N+(sT*nm.x+sB*nm.y)*.9); float sh=shadow(vP+uSun*.05,uSun); vec3 E=giE(vP,N); float nl=dot(n,uSun), wr=clamp(nl*.75+.25,0.,1.); float tr=max(-nl*.6+.35,0.)*.55+pow(max(dot(-V,uSun),0.),4.)*.55; vec3 H=normalize(V+uSun);
  float cav=.55+.45*vT.a; vec3 c=alb*(uSunC*sh*(wr*.82+tr*vec3(1.1,1.15,.45))+E*cav*1.05)+uSunC*sh*pow(max(dot(n,H),0.),28.)*.045*max(nl,0.)+skyCol(reflect(-V,n),5.)*.025*cav;
  gl_FragColor=vec4(fog(c,vP),clamp(al,0.,1.)); }
#else
#ifdef WORLD
  float wall=1.-smoothstep(.35,.6,abs(N.y)), wet=vP.y<-.05?9.:0.; float ld=uLod.x+log2(dist+.01); float big=textureLod(tAlb,vec3(vP.xz*.019+vP.y*.012,17.),ld-5.7).a, mid=.5; if(dist<48.) mid=mix(textureLod(tAlb,vec3(vP.xz*.11+vP.y*.09+.3,17.),ld-3.2).a,.5,smoothstep(30.,48.,dist));
  float hc=dot(vP.xz,normalize(vec2(-N.z,N.x)+1e-4)); float st=wall>.01?textureLod(tAlb,vec3(hc*.052,vP.y*.016+hc*.002,0.),ld-4.3).g:1.; vec3 rel=vec3(0.);
  if(ly<.5){ // limewash: sun-bleached patches, then flaking down to the render, brick or rubble behind it
    float lt=dot(vT.rgb,vec3(.3,.59,.11)); float w=mod(vM.w,100.)*.01; if(w>.005){ alb=mix(alb,tx*mix(vec3(lt),vT.rgb,.45)*1.12,smoothstep(.45,.95,big*.6+mid*.4)*.42); alb*=.80+.36*mid;
      vec2 q=vUv*1.3333; float ul=vM.w>=100.?18.:17.; float lq=max(lu-.1,0.); vec4 Au=textureLod(tAlb,vec3(q,ul),lq); float m=textureLod(tAlb,vec3(vUv*.43+vec2(.13,.57),17.),lu-1.4).a*.58+textureLod(tAlb,vec3(vUv*1.9+.4,17.),lu+.7).a*.20+Au.a*.22; float lim=.20+w*.58+.16*(1.-smoothstep(.2,2.2,vP.y))-.10*smoothstep(0.,.25,abs(big-.55)); float e=max(fwidth(m),.006), k=smoothstep(lim+e,lim-e,m), rim=smoothstep(lim+.055,lim,m)*(1.-k);
      alb=mix(alb*(1.-rim*.18)+rim*.05,Au.rgb*Au.rgb*mix(vec3(1.),vT.rgb*1.5,.22),k); if(k>.01){ vec4 Bu=textureLod(tNrm,vec3(q,ul),lq); nm=mix(nm,Bu.xy*2.-1.,k); rough=mix(rough,Bu.z,k); ao*=mix(1.,Bu.w,k); } float edge=smoothstep(lim-.05,lim-.005,m)*k; ao*=1.-edge*.45; rel=(px*dFdx(k)+py*dFdy(k))*dk*.007; } vM_glow=0.; }
  else if(ly>18.5&&ly<19.5||ly>2.5&&ly<4.5){ alb*=mix(.72,1.22,big*.65+mid*.35); alb=mix(alb,alb*vec3(.60,.56,.50),smoothstep(.62,.42,mid)*.45); // trodden paving: dust, stains, darker damp joints
    float du=smoothstep(.55,.8,big)*(1.-A.a*.6); alb=mix(alb,vec3(.30,.265,.21),du*.35); rough=min(1.,rough*mix(.9,1.1,mid)); }
  if(ly<1.5&&ly>.5||ly>15.5&&ly<16.5||ly>4.5&&ly<5.5||ly<.5){ alb*=mix(1.,.62+.72*big,.6); alb*=1.-wall*smoothstep(.93,.78,st)*.26; float foot=wall*(1.-smoothstep(0.,1.1+big*1.9,vP.y+wet)); alb=mix(alb,alb*vec3(.55,.50,.42),foot*.62); alb=mix(alb,alb*vec3(.62,.72,.45),wall*smoothstep(.66,.86,mid)*(1.-smoothstep(.0,3.5,vP.y+wet))*.5); }
  if(vP.y<-.1) alb*=mix(vec3(1.),vec3(.42,.50,.38),smoothstep(-.6,-2.1,vP.y));
  if(ly>18.5&&ly<19.5&&max(abs(vP.x),abs(vP.z))<9.2){ vec4 P=texture(tPaint,vP.xz*vec2(1.,-1.)/18.4+.5); float wr=textureLod(tAlb,vec3(vP.xz*.31,17.),ld-1.7).a*.55+textureLod(tAlb,vec3(vP.xz*1.3,17.),ld+.4).a*.45; float pa=P.a*smoothstep(.10,.34,A.a)*smoothstep(.27,.47,wr); alb=mix(alb,P.rgb*P.rgb*(.62+.55*tx/.33),pa*.93); rough=mix(rough,.62,pa*.6); }
  alb*=1.-vT.a*.85; ao*=1.-vT.a*.5;
#endif
  vec3 n=normalize(sT*nm.x+sB*nm.y+N*sqrt(max(.04,1.-dot(nm,nm)))
#ifdef WORLD
    +rel
#endif
  );
  { vec3 fw=fwidth(n); rough=sqrt(min(1.,rough*rough+min(dot(fw,fw)*.22,.16))); }
#ifdef WORLD
  if(ly>12.5&&ly<13.5){ // window: old glass in front of a furnished room, solved by tracing the room box
    vec2 sz=1./max(vec2(length(gu),length(gv)),vec2(.05)); vec3 id=sqrt(vT.rgb); vec3 o=vec3(vUv*sz,0.), d=vec3(dot(-V,normalize(gu)),dot(-V,normalize(gv)),max(dot(V,N),.02)); d.xy+=vec2(1e-4); vec3 lo=vec3(-.5-1.4*id.r,-.92,0.), hi=vec3(sz.x+.5+1.4*(1.-id.r),sz.y+.7,2.6+1.6*id.g); vec3 t3=(mix(lo,hi,step(0.,d))-o)/d; float t=min(min(t3.x,t3.y),t3.z); vec3 h=o+d*t, q=(h-lo)/(hi-lo); vec3 rc;
    if(t==t3.z) rc=pow(texture(tAlb,vec3(id.b>.5?1.-q.x:q.x,q.y,13.)).rgb,vec3(2.)); else if(t==t3.y) rc=d.y>0.?vec3(.45,.43,.39):pow(texture(tAlb,vec3(h.xz*.6,6.)).rgb,vec3(2.))*.55; else rc=pow(texture(tAlb,vec3(h.zy*.3,0.)).rgb,vec3(2.))*mix(vec3(.42,.36,.27),vec3(.30,.36,.34),id.b)*.8;
    vec3 Ein=giE(vP+N*.4,N); rc*=Ein*(.55*exp(-h.z*.55)+.05)+vec3(1.,.62,.30)*step(.80,id.g)*.32*exp(-abs(h.z-1.6)*.6)*step(.5,id.b);
    float cz=.10, cx=o.x+d.x*cz/d.z, cy=(o.y+d.y*cz/d.z)/sz.y; float op=mix(.14,.62,id.b)*(.8+.4*smoothstep(1.,.2,cy)), e=min(cx/sz.x,1.-cx/sz.x)*2.; float cur=smoothstep(op+.02,op-.02,1.-(1.-e))*step(.28,id.g); float fold=.62+.38*sin(cx*52.+sin(cy*3.)*2.); vec3 cc=mix(vec3(.62,.58,.50),vec3(.36,.22,.16),step(.86,id.r))*fold; float ssh=shadow(vP+N*.02,N)*max(dot(N,uSun),0.); rc=mix(rc,cc*(Ein*.5+uSunC*ssh*.35),cur*.94);
    float shop=step(.5,vT.a); vec2 wv=texture(tNrm,vec3(vUv*sz*.35+id.xy,15.)).xy*2.-1.; vec3 gn=normalize(N+(sT*wv.x+sB*wv.y)*.10); float F=.06+.94*pow(1.-max(dot(gn,V),0.),5.); float dirt=smoothstep(.35,.0,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))*4.)*.25+mid*.05;
    vec3 c=rc*(1.-F)*(1.-dirt)+dirt*vec3(.30,.28,.25)*(Ein+uSunC*ssh*.6); c+=shade(vP,N,gn,vec3(0.),.06,0.,1.,ssh>0.?ssh/max(dot(N,uSun),.05):0.)*1.6; gl_FragColor=vec4(fog(c,vP),1.+clamp(F*1.5,0.,.8)); return; }
#endif
  float sh=dot(N,uSun)>0.?shadow(vP,N)*psh:0.; vec3 c=shade(vP,N,n,alb,rough,metal,ao,sh);
#ifdef STATIC
  c+=alb*vM_glow*vM_glow*.0009;
#else
  c+=alb*vM.w*vM.w*.0009;
#endif
#ifdef CHAR
  float fr=pow(1.-max(dot(n,V),0.),3.); c+=uRim*fr*.35+uHit.rgb*uHit.a;
#endif
  gl_FragColor=vec4(fog(c,vP),1.); }
#endif
`.replace('void main(){ float ly=vM.x;', 'void main(){ float ly=vM.x, vM_glow=vM.w;');
const DVERT = VERT.replace('varying vec3 vP,vN; varying vec2 vUv; varying vec4 vT; flat varying vec4 vM;', 'vec3 vP,vN; varying vec2 vUv; vec4 vT,vM; flat varying float vL;').replace('vP=w.xyz; vN=n;', 'vL=vM.x;');

export const Q = { sq: 2, pfar: 13, aniso: 6, out: 1200, hq: true, ssao: true, msaa: 4, sharp: 0.14, blur: true, shadow: 4096, tex: 1024, debris: 520, parts: 1400, pom: 12, ssr: true, vol: true, lod: 1 };

const MATS = [];
// rebuild every surface shader for less work, or smooth edges another way; only while loading, since it takes a moment
export function setLevel(sq, msaa) { Q.sq = Math.min(Q.sq, sq); if (!sq || sq < 2) Q.pom = 0; Q.msaa = msaa; for (const m of MATS) { m.defines.SQ = Q.sq; m.defines.POM = Q.pom; m.defines.ACUT = msaa ? '.01' : '.5'; if (m.defines.LEAF) m.alphaToCoverage = msaa > 0; m.needsUpdate = true; } }
export function worldMaterial(kind = 'STATIC', extra = {}, nb = NB) {
  const defines = { SQ: Q.sq, NB: nb, POM: Q.pom, PFAR: Q.pfar.toFixed(1), ACUT: Q.msaa ? '.01' : '.5' }; for (const k of kind.split(' ')) defines[k] = 1;
  const u = { ...G, ...extra }; if (defines.CHAR) { u.uHit ||= { value: new THREE.Vector4() }; u.uRim ||= { value: new THREE.Vector3() }; }
  if (defines.SKIN) u.uB ||= { value: Array.from({ length: nb }, () => new THREE.Matrix4()) };
  const m = new THREE.ShaderMaterial({ defines, uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: kind.includes('DOUBLE') || kind.includes('LEAF') ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: kind.includes('LEAF') && Q.msaa > 0 }); MATS.push(m); return m;
}
export function depthMaterial(kind = 'STATIC', uniforms = {}, nb = NB) {
  const defines = { NB: nb, DEPTH: 1 }; for (const k of kind.split(' ')) defines[k] = 1; const leaf = kind.includes('LEAF');
  return new THREE.ShaderMaterial({ defines, uniforms: { uTime: G.uTime, tAlb: G.tAlb, ...uniforms }, vertexShader: DVERT, fragmentShader: leaf ? 'uniform highp sampler2DArray tAlb; varying vec2 vUv; flat varying float vL; void main(){ if(texture(tAlb,vec3(vUv,vL)).a<.4) discard; gl_FragColor=vec4(1.); }' : 'varying vec2 vUv; flat varying float vL; void main(){ gl_FragColor=vec4(1.); }', colorWrite: false, side: THREE.DoubleSide });
}

// ---------------------------------------------------------------- post
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const PV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, defines, depthTest: false, depthWrite: false });

export class Renderer {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false });
    r.autoClear = false; r.shadowMap.enabled = false; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.view = new THREE.Scene(); this.viewFx = new THREE.Scene(); this.fx = new THREE.Scene(); this.sStatic = new THREE.Scene(); this.sDyn = new THREE.Scene();
    for (const s of [this.scene, this.view, this.sStatic, this.sDyn]) s.matrixWorldAutoUpdate = true;
    // nearest first, so that what is hidden is never shaded; near: metres from the eye, set by whoever owns the mesh
    r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.object.near ?? 6) - (b.object.near ?? 6) || a.id - b.id);
    this.cam = new THREE.PerspectiveCamera(80, 1, 0.12, 1600); this.vcam = new THREE.PerspectiveCamera(58, 1, 0.012, 6);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.dirty = true; this.dirtyT = 0; this.dirtyR = null; this.tris = 0; this.w = this.h = 0; this.prevVP = new THREE.Matrix4(); this.grade = { hurt: 0, heal: 0, flash: 0, speed: 0, dead: 0, fade: 1, blur: 1 };
  }
  init() {
    const mk = n => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.magFilter = t.depthTexture.minFilter = THREE.LinearFilter; t.texture.generateMipmaps = false; return t; };
    this.shS = mk(Math.min(Q.shadow, this.r.capabilities.maxTextureSize)); this.shD = mk(Q.sq > 1 ? 2048 : 1024); G.tShS.value = this.shS.depthTexture; G.tShD.value = this.shD.depthTexture;
    this.scam = new THREE.OrthographicCamera(-92, 92, 78, -78, 1, 330); this.dR = 34; this.dcam = new THREE.OrthographicCamera(-this.dR, this.dR, this.dR, -this.dR, 1, 260);
    this.scam.position.copy(W.sun).multiplyScalar(165).add(new THREE.Vector3(0, 8, 0)); this.scam.lookAt(0, 8, 0); this.scam.updateMatrixWorld(); this.scam.updateProjectionMatrix();
    const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.4992, 0, 0, 0, 1); this.bias = bias;
    G.uShS.value.copy(bias).multiply(this.scam.projectionMatrix).multiply(this.scam.matrixWorldInverse);
    G.uShT.value.set(1 / this.shS.width, 1 / this.shD.width, 184 / this.shS.width, this.dR * 2 / this.shD.width);
    const depth = Q.ssao || Q.blur || Q.ssr || Q.vol; this.useDepth = depth;
    const slim = !Q.ssr && !!this.r.getContext().getExtension('EXT_color_buffer_float'), px4 = slim ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...px4, samples: Q.msaa, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (depth) this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const o = { type: THREE.HalfFloatType, depthBuffer: false }, om = { ...px4, depthBuffer: false }; this.ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.mips = Array.from({ length: Q.sq > 1 ? 6 : 5 }, () => new THREE.WebGLRenderTarget(4, 4, om)); this.ups = this.mips.slice(0, -1).map(() => new THREE.WebGLRenderTarget(4, 4, om));
    this.aoRT = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })); this.ssrRT = new THREE.WebGLRenderTarget(4, 4, o); this.volRT = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, o)); this.lumRT = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...o, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.lumI = 0; this.lumN = 0;
    const T = v => ({ value: v }), px = () => T(new THREE.Vector2());
    this.mDown = pass(`uniform sampler2D t; uniform vec2 p; uniform float k; vec3 s(vec2 o){ return min(texture2D(t,vUv+o*p).rgb,vec3(24.)); }
      void main(){ vec3 c=s(vec2(0))*.125+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125+(s(vec2(0,-2))+s(vec2(0,2))+s(vec2(-2,0))+s(vec2(2,0)))*.0625+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125;
      if(k>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-k)/max(l,1e-3); } gl_FragColor=vec4(c,1.); }`, { t: T(null), p: px(), k: T(0) });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 p; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*p).rgb; } void main(){ vec3 c=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))+4.*s(0.,0.))/16.; gl_FragColor=vec4(c*.82+texture2D(b,vUv).rgb,1.); }`, { t: T(null), b: T(null), p: px() });
    const IGN = 'float ign(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }';
    // r: ambient occlusion, g: short-range contact shadow traced towards the sun
    this.mAO = pass(`uniform highp sampler2D d; uniform mat4 ip,pm; uniform vec4 pr; uniform vec2 p; uniform vec3 sv; ${IGN} vec3 vp(vec2 u){ float z=texture2D(d,u).r; vec4 c=ip*vec4(vec3(u,z)*2.-1.,1.); return c.xyz/c.w; }
      void main(){ vec2 U=(floor(vUv/p+.25)+.5)*p; float z=texture2D(d,U).r; if(z>.99999||z<.02){ gl_FragColor=vec4(1.); return; } vec3 P=vp(U); vec3 a=vp(U+vec2(p.x,0.))-P,b=P-vp(U-vec2(p.x,0.)),c=vp(U+vec2(0.,p.y))-P,e=P-vp(U-vec2(0.,p.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float r=1.1, o=0., g=ign(), j=g*6.2832; vec2 sc=vec2(pr.x,pr.y)*r/max(-P.z,.3); sc=min(sc,vec2(.24));
      for(int i=0;i<AOS;i++){ float t=(float(i)+.5)/float(AOS), an=j+float(i)*2.39996; vec2 q=(floor((U+vec2(cos(an),sin(an))*sc*t*t)/p)+.5)*p; vec3 v=vp(q)-P; float l2=dot(v,v); o+=max(0.,dot(v,N)-.015-.0022*-P.z)/(l2+.025)*max(0.,1.-l2/(r*r)); }
      float cs=0.; if(dot(N,sv)>.02&&-P.z<30.){ float len=.32+.012*-P.z; vec3 q=P+N*(.012-.0018*P.z); for(int i=0;i<9;i++){ vec3 s=q+sv*len*(float(i)+g)/9.; vec4 k=pm*vec4(s,1.); vec2 u=k.xy/k.w*.5+.5; float dz=texture2D(d,u).r<.02?-1.:vp(u).z-s.z; if(dz>.012-.0010*P.z&&dz<.22+.01*-P.z){ cs=1.-float(i)/11.; break; } } cs*=smoothstep(30.,16.,-P.z); }
      gl_FragColor=vec4(clamp(1.-o*1.26/float(AOS),0.,1.),1.-cs,0.,1.); }`, { d: T(null), ip: T(new THREE.Matrix4()), pm: T(new THREE.Matrix4()), pr: T(new THREE.Vector4()), sv: T(new THREE.Vector3()), p: px() }, { AOS: Q.sq > 1 ? 12 : 8 });
    this.mAOb = pass(`uniform sampler2D t; uniform highp sampler2D d; uniform vec2 p; uniform vec2 nf; float lz(float z){ return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); } void main(){ float z=lz(texture2D(d,vUv).r),w=0.; vec2 s=vec2(0.); for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*p; float k=exp(-abs(lz(texture2D(d,u).r)-z)*3./(1.+z*.08)); s+=texture2D(t,u).rg*k; w+=k; } gl_FragColor=vec4(s/max(w,1e-3),0.,1.); }`, { t: T(null), d: T(null), p: px(), nf: T(new THREE.Vector2()) });
    // reflections in glass and water, traced through what is already on screen. The scene writes 1 + reflectance into alpha.
    this.mSSR = pass(`uniform sampler2D t; uniform highp sampler2D d; uniform mat4 ip,pm; uniform vec3 up; uniform vec2 p; uniform float time; ${IGN} vec3 vp(vec2 u){ float z=texture2D(d,u).r; vec4 c=ip*vec4(vec3(u,z)*2.-1.,1.); return c.xyz/c.w; }
      void main(){ float m=texture2D(t,vUv).a-1.; gl_FragColor=vec4(0.); if(m<.03||texture2D(d,vUv).r<.02) return; m=min(m,1.); vec2 U=(floor(vUv/p+.25)+.5)*p; vec3 P=vp(U); if(-P.z>90.) return; vec3 a=vp(U+vec2(p.x,0.))-P,b=P-vp(U-vec2(p.x,0.)),c=vp(U+vec2(0.,p.y))-P,e=P-vp(U-vec2(0.,p.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e)); if(dot(N,up)>.85){ N=normalize(up+.030*vec3(sin(P.x*3.1+time*1.7)+sin(P.z*5.3-time*2.1),0.,cos(P.z*2.7+time*1.3))); }
        vec3 R=reflect(normalize(P),N); if(R.z>.6) return; float s=.25+.012*-P.z, l=s*ign(), pl=0.; vec3 h=vec3(0.); float hit=0.;
        for(int i=0;i<26;i++){ vec3 q=P+R*l; vec4 k=pm*vec4(q,1.); vec2 u=k.xy/k.w*.5+.5; if(k.w<=0.||min(u.x,u.y)<0.||max(u.x,u.y)>1.) break; float z=texture2D(d,u).r; float dz=z<.02?-1.:vp(u).z-q.z; if(dz>0.&&dz<s*2.2+.3){ float lo=pl,hi=l; for(int j=0;j<5;j++){ float md=(lo+hi)*.5; vec3 w=P+R*md; vec4 kk=pm*vec4(w,1.); vec2 uu=kk.xy/kk.w*.5+.5; if(vp(uu).z-w.z>0.){ hi=md; u=uu; } else lo=md; } if(z>.99999) break; vec2 f=smoothstep(vec2(0.),vec2(.10),min(u,1.-u)); h=min(texture2D(t,u).rgb,vec3(6.)); hit=f.x*f.y; break; } pl=l; l+=s; s*=1.17; }
        gl_FragColor=vec4(h*hit*m,hit*m); }`, { t: T(null), d: T(null), ip: T(new THREE.Matrix4()), pm: T(new THREE.Matrix4()), up: T(new THREE.Vector3()), p: px(), time: T(0) });
    // sunlight caught by dust in the air: marches the view ray through the sun's shadow map
    this.mVol = pass(`uniform highp sampler2D d; uniform highp sampler2DShadow sh; uniform mat4 iv,sm; uniform vec3 cam,sun,sc; uniform float time; ${IGN}
      void main(){ float z=max(texture2D(d,vUv).r,.05); vec4 q=iv*vec4(vec3(vUv,z)*2.-1.,1.); vec3 e=q.xyz/q.w-cam; float L=length(e); e/=L; L=min(L,70.); float g=.76, mu=dot(e,sun), ph=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)+.045; float j=ign(), s=0.; const int n=VSTEP; for(int i=0;i<n;i++){ float u=(float(i)+j)/float(n); float l=L*u*u*(.6)+L*u*.4; vec3 w=cam+e*l; vec3 c=(sm*vec4(w,1.)).xyz; float v=texture(sh,c); s+=v*exp(-l*.012)*exp(-max(w.y,0.)*.035)*(L*(1.2*u+.4)/float(n)); }
        gl_FragColor=vec4(sc*s*ph*.0038,1.); }`, { d: T(null), sh: G.tShS, iv: T(new THREE.Matrix4()), sm: G.uShS, cam: G.uCam, sun: G.uSun, sc: G.uSunC, time: T(0) }, { VSTEP: Q.pom > 14 ? 20 : 12 });
    this.mVolB = pass(`uniform sampler2D t; uniform vec2 p; void main(){ vec3 c=vec3(0.); for(int y=-2;y<2;y++)for(int x=-2;x<2;x++) c+=texture2D(t,vUv+(vec2(x,y)+.5)*p).rgb; gl_FragColor=vec4(c/16.,1.); }`, { t: T(null), p: px() });
    // the eye adapting: log-average brightness, weighted to the middle, eased over time
    this.mLum = pass(`uniform sampler2D t,q; uniform float k; void main(){ float s=0.,w=0.; for(int y=0;y<9;y++)for(int x=0;x<13;x++){ vec2 u=(vec2(x,y)+.5)/vec2(13.,9.); vec2 c=u-vec2(.5,.52); float g=exp(-dot(c,c)*5.); vec3 v=min(texture2D(t,u).rgb,vec3(5.)); s+=log(dot(v,vec3(.3,.59,.11))+.015)*g; w+=g; } gl_FragColor=vec4(mix(texture2D(q,vec2(.5)).r,exp(s/w),k)); }`, { t: T(null), q: T(null), k: T(1) });
    this.mOut = pass(`uniform sampler2D t,bl,ao,sr,vo,lu; uniform highp sampler2D d; uniform mat4 rp; uniform vec4 g; uniform vec4 g2; uniform vec2 p; uniform float time;
      vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      float lm(vec3 c){ return sqrt(dot(min(c,vec3(4.)),vec3(.3,.59,.11))); }
      vec3 px(vec2 u){
      #ifdef FXAA
        vec3 m=texture2D(t,u).rgb; vec3 a=texture2D(t,u+vec2(-p.x,-p.y)).rgb,b=texture2D(t,u+vec2(p.x,-p.y)).rgb,c=texture2D(t,u+vec2(-p.x,p.y)).rgb,e=texture2D(t,u+p).rgb; float la=lm(a),lb=lm(b),lc=lm(c),le=lm(e),l=lm(m),mn=min(l,min(min(la,lb),min(lc,le))),mx=max(l,max(max(la,lb),max(lc,le))); if(mx-mn<max(.04,mx*.12)) return m;
        vec2 q=vec2(-((la+lb)-(lc+le)),(la+lc)-(lb+le)); float r=1./(min(abs(q.x),abs(q.y))+max((la+lb+lc+le)*.03,.008)); q=clamp(q*r,-6.,6.)*p; vec3 x=.5*(texture2D(t,u-q/6.).rgb+texture2D(t,u+q/6.).rgb), y=x*.5+.25*(texture2D(t,u-q*.5).rgb+texture2D(t,u+q*.5).rgb); float ly=lm(y); return ly<mn||ly>mx?x:y;
      #else
        return texture2D(t,u).rgb;
      #endif
      }
      void main(){ vec2 u=vUv, c=u-.5; vec3 col;
      #ifdef BLUR
        float z=g2.x>0.?texture2D(d,u).r:0.; vec2 v=vec2(0.); if(z>.02){ vec4 q=rp*vec4(vec3(u,z)*2.-1.,1.); v=(u-(q.xy/q.w*.5+.5))*g2.x; float l=length(v); v*=min(l,.03)/max(l,1e-5); }
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; if(dot(v,v)<1e-7) col=px(u); else { col=vec3(0.); float w=0.; for(int i=0;i<9;i++){ vec2 q=u+v*((float(i)+j)/8.-.5); float k=(i==4||texture2D(d,q).r>.02)?1.:0.; col+=texture2D(t,q).rgb*k; w+=k; } col/=w; }
      #else
        col=px(u);
      #endif
      #ifdef SSR
        vec4 rf=texture2D(sr,u); col=col*(1.-rf.a)+rf.rgb;
      #endif
      #ifdef AO
        vec2 oc=texture2D(ao,u).rg; float br=dot(col,vec3(.3,.59,.11)); col*=mix(oc.r,1.,smoothstep(.6,2.2,br)*.6)*mix(1.,.52,(1.-oc.g)*smoothstep(.10,.45,br));
      #endif
      #ifdef VOL
        col+=texture2D(vo,u).rgb;
      #endif
        col+=texture2D(bl,u).rgb*.045; float L=texture2D(lu,vec2(.5)).r, ex=clamp(pow(.30/max(L,.01),.55),.70,2.4); col*=ex*1.02;
        float vg=dot(c,c); col*=1.-vg*.42; col=aces(col);
        float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,1.05); col=pow(clamp(col,0.,1.),vec3(1./2.2)); col+=mix(vec3(-.004,-.001,.006),vec3(.006,.003,-.005),smoothstep(.2,.8,l));
        float e=smoothstep(.16,.62,length(c*vec2(1.,.86))); col=mix(col,vec3(.62,.03,.02)*(.4+l),e*g.x*.75); col=mix(col,vec3(.10,.72,.55)*(.5+l),e*g.y*.4); col+=g.z; col=mix(col,vec3(l)*vec3(.75,.8,.9),g2.y*.8);
        col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.004; gl_FragColor=vec4(col*g.w,1.); }`,
      { t: T(null), bl: T(null), ao: T(null), sr: T(null), vo: T(null), lu: T(null), d: T(null), rp: T(new THREE.Matrix4()), g: T(new THREE.Vector4(0, 0, 0, 1)), g2: T(new THREE.Vector4()), p: px(), time: T(0) }, { ...(Q.ssao ? { AO: 1 } : {}), ...(Q.blur ? { BLUR: 1 } : {}), ...(Q.ssr ? { SSR: 1 } : {}), ...(Q.vol ? { VOL: 1 } : {}), ...(Q.msaa ? {} : { FXAA: 1 }) });
    // last pass, at the full resolution of the screen: a cubic filter instead of a stretched picture, then
    // contrast-adaptive sharpening, which crispens soft edges and leaves hard ones alone, then film grain
    this.mFin = pass(`uniform sampler2D t; uniform vec2 s; uniform float k,time; uniform float up;
      vec3 cub(vec2 u){ vec2 q=u*s,c=floor(q-.5)+.5,f=q-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2; vec2 a=(c-1.)/s,b=(c+w2/w)/s,d=(c+2.)/s;
        vec4 r=vec4(texture2D(t,vec2(b.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture2D(t,vec2(a.x,b.y)).rgb,1.)*w0.x*w.y+vec4(texture2D(t,b).rgb,1.)*w.x*w.y+vec4(texture2D(t,vec2(d.x,b.y)).rgb,1.)*w3.x*w.y+vec4(texture2D(t,vec2(b.x,d.y)).rgb,1.)*w.x*w3.y; return r.rgb/r.a; }
      void main(){ vec2 p=1./s; vec3 e=texture2D(t,vUv).rgb,n=texture2D(t,vUv-vec2(0.,p.y)).rgb,o=texture2D(t,vUv+vec2(0.,p.y)).rgb,w=texture2D(t,vUv-vec2(p.x,0.)).rgb,q=texture2D(t,vUv+vec2(p.x,0.)).rgb;
        vec3 mn=min(e,min(min(n,o),min(w,q))),mx=max(e,max(max(n,o),max(w,q))); vec3 b=up>1.02?clamp(cub(vUv),mn,mx):e; vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.)); float a=dot(am,vec3(.3,.59,.11))*-k; vec3 c=clamp((b+(n+o+w+q)*a)/(1.+4.*a),0.,1.);
        float g=fract(sin(dot(gl_FragCoord.xy+time*61.7,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(g-.5)*.012,1.); }`, { t: T(null), s: px(), k: T(0.14), up: T(1), time: T(0) });
    const flat = v => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; }; this.none = { ao: flat([255, 255, 255, 255]), black: flat([0, 0, 0, 0]) };
    // sky dome
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...G, ivp: T(new THREE.Matrix4()) }, vertexShader: 'uniform mat4 ivp; varying vec3 vD; void main(){ gl_Position=vec4(position.xy,1.,1.); vec4 a=ivp*vec4(position.xy,1.,1.); vD=a.xyz/a.w; }', fragmentShader: `varying vec3 vD; ${LIGHT} void main(){ vec3 d=normalize(vD-uCam); vec3 c=skyCol(d,0.); float s=max(dot(d,uSun),0.); c+=vec3(1.,.94,.84)*(smoothstep(.99985,.99995,s)*22.+1.2*pow(s,700.)+.22*pow(s,60.)+.05*pow(s,8.)); gl_FragColor=vec4(c,1.); }`, depthWrite: false, depthFunc: THREE.LessEqualDepth }));
    sky.frustumCulled = false; sky.renderOrder = 50; this.sky = sky; this.scene.add(sky);
  }
  // dpr: screen pixels per page pixel for the finished picture; k: share of that the scene is drawn at
  resize(w, h, dpr, k = 1) {
    const ow = Math.max(2, Math.round(w * dpr)), oh = Math.max(2, Math.round(h * dpr)); if (ow !== this.ow || oh !== this.oh) { this.ow = ow; this.oh = oh; this.r.setPixelRatio(1); this.r.setSize(ow, oh, false); }
    w = Math.max(2, Math.round(ow * k)); h = Math.max(2, Math.round(oh * k)); if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    this.rt.setSize(w, h); this.ldr.setSize(w, h); let a = w, b = h;
    this.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); if (this.ups[i]) this.ups[i].setSize(a, b); }); if (Q.ssao) this.aoRT.forEach(t => t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1))); if (Q.ssr) this.ssrRT.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); if (Q.vol) this.volRT.forEach(t => t.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)));
  }
  _q(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  _shadow(rt, scene, cam) { this.r.setRenderTarget(rt); this.r.clear(false, true, false); this.r.render(scene, cam); }
  // something within r metres of p changed: its shadow has to be drawn again
  dirt(p, r) { const v = _v1.copy(p).applyMatrix4(this.scam.matrixWorldInverse), a = this.dirtyR ||= [1e9, 1e9, -1e9, -1e9]; a[0] = Math.min(a[0], v.x - r); a[1] = Math.min(a[1], v.y - r); a[2] = Math.max(a[2], v.x + r); a[3] = Math.max(a[3], v.y + r); }
  _patch() {
    const c = this.scam, rt = this.shS, n = rt.width, [L, R, B, T] = [-92, 92, -78, 78], q = this.dirtyR, fx = v => clamp(Math.floor((v - L) / (R - L) * n), 0, n), fy = v => clamp(Math.floor((v - B) / (T - B) * n), 0, n); this.dirtyR = null; const x0 = fx(q[0]), y0 = fy(q[1]), x1 = Math.min(n, fx(q[2]) + 1), y1 = Math.min(n, fy(q[3]) + 1); if (x1 <= x0 || y1 <= y0) return;
    c.left = L + (R - L) * x0 / n; c.right = L + (R - L) * x1 / n; c.bottom = B + (T - B) * y0 / n; c.top = B + (T - B) * y1 / n; c.updateProjectionMatrix(); rt.viewport.set(x0, y0, x1 - x0, y1 - y0); rt.scissor.set(x0, y0, x1 - x0, y1 - y0); rt.scissorTest = true; this._shadow(rt, this.sStatic, c);
    c.left = L; c.right = R; c.bottom = B; c.top = T; c.updateProjectionMatrix(); rt.viewport.set(0, 0, n, n); rt.scissor.set(0, 0, n, n); rt.scissorTest = false;
  }
  render(dt, focus) {
    const { r, cam, vcam } = this; r.info.reset(); cam.aspect = vcam.aspect = this.w / this.h; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); cam.updateMatrixWorld(); G.uCam.value.setFromMatrixPosition(cam.matrixWorld); G.uLod.value.set(Math.log2(Q.tex * 2 * Math.tan(cam.fov * Math.PI / 360) / this.h), Math.log2(Q.tex));
    this.arrange?.(); this.dirtyT -= dt; if (this.dirty) { this._shadow(this.shS, this.sStatic, this.scam); this.dirty = false; this.dirtyR = null; } else if (this.dirtyR && this.dirtyT <= 0) { this._patch(); this.dirtyT = 0.1; }
    // live shadow map follows the player, snapped to texels
    const c = this.dcam, f = _v2; cam.getWorldDirection(f); f.y *= 0.3; f.multiplyScalar(this.dR * 0.55).add(focus); const t = this.dR * 2 / this.shD.width; c.position.copy(W.sun).multiplyScalar(130).add(f); c.lookAt(f); c.updateMatrixWorld(); const l = _v3.copy(f).applyMatrix4(c.matrixWorldInverse), lx = Math.round(l.x / t) * t - l.x, ly = Math.round(l.y / t) * t - l.y, o = _v1.set(lx, ly, 0).transformDirection(c.matrixWorld).multiplyScalar(Math.hypot(lx, ly));
    c.position.add(o); c.updateMatrixWorld(); G.uShD.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this._shadow(this.shD, this.sDyn, c);
    const vp = _m1.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), ivp = _m2.copy(vp).invert(); this.sky.material.uniforms.ivp.value.copy(ivp);
    // first-person arms and weapon come first: squeezed into the nearest slice of depth so they never clip walls, and nothing behind them is shaded
    r.setRenderTarget(this.rt); r.clear(true, true, false); const gl = r.getContext(); gl.depthRange(0, 0.018); if (this.view.visible) r.render(this.view, vcam); gl.depthRange(0, 1); r.render(this.scene, cam); gl.colorMask(true, true, true, false); r.render(this.fx, cam);
    gl.depthRange(0, 0.018); if (this.view.visible) r.render(this.viewFx, vcam); gl.depthRange(0, 1); gl.colorMask(true, true, true, true);
    const d = this.rt.depthTexture, w1 = 1 / this.w, h1 = 1 / this.h;
    if (Q.ssao) { const u = this.mAO.uniforms; u.d.value = d; u.ip.value.copy(cam.projectionMatrixInverse); u.pr.value.set(cam.projectionMatrix.elements[0] * 0.5, cam.projectionMatrix.elements[5] * 0.5, 0, 0); u.p.value.set(w1, h1); u.pm.value.copy(cam.projectionMatrix); u.sv.value.copy(W.sun).transformDirection(cam.matrixWorldInverse); this._q(this.mAO, this.aoRT[0]); const v = this.mAOb.uniforms; v.t.value = this.aoRT[0].texture; v.d.value = d; v.p.value.set(2 * w1, 2 * h1); v.nf.value.set(cam.near, cam.far); this._q(this.mAOb, this.aoRT[1]); }
    if (Q.ssr) { const u = this.mSSR.uniforms; u.t.value = this.rt.texture; u.d.value = d; u.ip.value.copy(cam.projectionMatrixInverse); u.pm.value.copy(cam.projectionMatrix); u.up.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); u.p.value.set(w1, h1); u.time.value = G.uTime.value % 600; this._q(this.mSSR, this.ssrRT); }
    if (Q.vol) { const u = this.mVol.uniforms; u.d.value = d; u.iv.value.copy(ivp); this._q(this.mVol, this.volRT[0]); const v = this.mVolB.uniforms; v.t.value = this.volRT[0].texture; v.p.value.set(1 / this.volRT[0].width, 1 / this.volRT[0].height); this._q(this.mVolB, this.volRT[1]); }
    const cut = this.cut; { const u = this.mLum.uniforms, a = this.lumRT[this.lumI], b = this.lumRT[this.lumI ^= 1]; u.t.value = this.rt.texture; u.q.value = a.texture; u.k.value = this.lumN++ < 2 || this.cut ? 1 : 1 - Math.exp(-dt * 1.9); this.cut = false; this._q(this.mLum, b); }
    let src = this.rt; const D = this.mDown.uniforms; this.mips.forEach((m, i) => { D.t.value = src.texture; D.p.value.set(1 / src.width, 1 / src.height); D.k.value = i ? 0 : 1.15; this._q(this.mDown, m); src = m; });
    const U = this.mUp.uniforms; for (let i = this.ups.length - 1; i >= 0; i--) { U.t.value = src.texture; U.b.value = this.mips[i].texture; U.p.value.set(1 / src.width, 1 / src.height); this._q(this.mUp, this.ups[i]); src = this.ups[i]; }
    const u = this.mOut.uniforms, g = this.grade, no = this.none; u.t.value = this.rt.texture; u.bl.value = src.texture; u.ao.value = Q.ssao ? this.aoRT[1].texture : no.ao; u.sr.value = Q.ssr ? this.ssrRT.texture : no.black; u.vo.value = Q.vol ? this.volRT[1].texture : no.black; u.lu.value = this.lumRT[this.lumI].texture; u.d.value = d; u.rp.value.multiplyMatrices(this.prevVP, ivp); u.p.value.set(w1, h1); u.g.value.set(g.hurt, g.heal, g.flash, g.fade); u.g2.value.set(cut || !Q.blur ? 0 : g.blur * clamp(0.0085 / Math.max(dt, 1e-3), 0, 1), g.dead, 0, 0);
    this._q(this.mOut, this.ldr); const z = this.mFin.uniforms; z.t.value = this.ldr.texture; z.s.value.set(this.w, this.h); z.up.value = this.oh / this.h; z.k.value = Q.sharp * (this.oh / this.h > 1.02 ? 1.15 : 1); z.time.value = (G.uTime.value * 60) % 64; this._q(this.mFin, null); this.prevVP.copy(vp);
  }
  // smooth edges in the final picture instead of in the scene: much less memory traffic
  setLevel(sq, msaa) { setLevel(sq, msaa); if (this.rt.samples !== msaa) { this.rt.samples = msaa; this.rt.dispose(); } const D = this.mOut.defines; if (msaa) delete D.FXAA; else D.FXAA = 1; this.mOut.needsUpdate = true; }
  // drop the next most expensive effect while playing; no shader is rebuilt, so nothing stutters. False when nothing is left.
  lighten() { if (Q.vol || Q.ssr) { Q.vol = Q.ssr = false; return true; } if (Q.blur) { Q.blur = false; return true; } if (Q.ssao) { Q.ssao = false; return true; } if (Q.lod > 0.65) { Q.lod = 0.65; return true; } return false; }
}
