// Venice, one 64 m reach at a time: facades, promenades, bridges and washing lines.
import * as THREE from 'three';
import { U, LIT, LIGHT_GLSL, rng, hex, lerp, clamp, noise1 } from './core.js';
import { L } from './textures.js';
import { Geo, F, ANIM } from './geo.js';
import { CHUNK } from './track.js';
import * as P from './props.js';
import { building, backBuilding, garden, bridge, archHead, VENICE, QUAY_Y, QUAY_D } from './facade.js';

export { QUAY_Y, QUAY_D };
const C = P.C;

// ---------------------------------------------------------------- materials
const VS = /* glsl */`
in vec4 misc; in vec4 color;
out vec3 vW; out vec3 vN; out vec2 vUv; out vec4 vCol; flat out vec4 vM; out float vDepth;
uniform float uTime; uniform float uRise; uniform vec2 uGear; uniform vec4 uDent[5]; out float vDmg;
void main(){
  vec3 p=position; vec3 n=normal; float w=misc.z/255., ph=misc.w/255.*6.2832;
  int an=int(misc.y+.5), mv=an/16; an-=mv*16; vDmg=0.;
  if(mv>0){ // running machinery: uv holds the hub. 1 spins with the shaft, 2 swings with the helm, 3 does both
    float cx=fract(uv.x)*8.-4., cy=floor(uv.x)/128.-2., cz=uv.y; if(mv!=2){ float a=uGear.x+cx*7.; vec2 q=p.xy-vec2(cx,cy); p.xy=vec2(cx,cy)+mat2(cos(a),sin(a),-sin(a),cos(a))*q; n.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*n.xy; }
    if(mv>1){ float a=uGear.y; vec2 q=p.xz-vec2(cx,cz); mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); p.xz=vec2(cx,cz)+m*q; n.xz=m*n.xz; p.y+=sin(uTime*170.+cx*9.)*.0035; } }
  for(int i=0;i<5;i++) if(uDent[i].w>0.){ vec3 d=(p-uDent[i].xyz)*vec3(1.,1.15,.62); float k=exp(-dot(d,d)*4.2)*uDent[i].w; vec3 q=floor(p*5.); float cr=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5); p.x-=sign(uDent[i].x)*k*(.16+.12*cr); p.y-=k*(cr-.4)*.10; n=normalize(n+(vec3(cr,fract(cr*7.),fract(cr*13.))-.5)*k*1.3); vDmg+=k; }
  if(an==1){ float g=sin(uTime*2.1+ph+p.y*.7)+.5*sin(uTime*4.7+ph*2.+p.y*1.7); p+=n*g*.22*w; p.y+=abs(g)*.05*w; n=normalize(n+vec3(0.,.25*g*w,0.)); }
  else if(an==2){ p+=vec3(sin(uTime*1.7+ph+p.x),.3*sin(uTime*2.3+ph),cos(uTime*1.3+ph+p.z))*.06*w; }
  else if(an==3){ float j=sin(uTime*7.+ph); p.y+=max(0.,j)*.13; p+=n*0.+vec3(sin(uTime*9.+ph)*.16,0.,0.)*w; }
  float a_=color.a;
  if(an==7){ float k=fract(uTime*2.3+misc.w/255.); a_=k<.5?step(.5,fract(k*8.)):0.; }
  p.y*=uRise;
  vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vN=mat3(modelMatrix)*n; vUv=mv>0?vec2(.5):uv; vCol=vec4(color.rgb,a_); vM=vec4(misc.x,float(an),w,misc.w/255.);
  vec4 v=viewMatrix*q; vDepth=-v.z; gl_Position=projectionMatrix*v;
}`;
export const FS = /* glsl */`
precision highp float; precision highp sampler2DArray;
in vec3 vW; in vec3 vN; in vec2 vUv; in vec4 vCol; flat in vec4 vM; in float vDepth, vDmg;
out vec4 o;
uniform sampler2DArray uAlb, uNrm; uniform vec3 uTint; uniform float uMask, uWet, uChar;
${LIGHT_GLSL}
float hsh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+1.),f.x),f.y); }
// shelves of bottles, boxes and bread
vec3 shelf(vec2 w, float seed){ vec3 c; vec2 g=vec2(w.x*8.+seed*9.,w.y*3.1); vec2 id=floor(g), f=fract(g); float b=hsh(id+seed*50.), b2=hsh(vec2(floor(g.x/5.),id.y)+seed*9.); vec3 ware=vec3(.40,.34,.26)*(.55+.9*b)+.13*cos(6.28*(b2+vec3(0.,.33,.62))); float body_=smoothstep(.0,.04,.5-abs(f.x-.5)-.06-.10*b)*step(f.y,.42+.40*b); c=mix(vec3(.11,.075,.05)*(1.-.5*f.y),ware*(.7+.5*(1.-abs(f.x-.42)*2.)),body_); c=mix(c,vec3(.24,.16,.10),step(.93,f.y)); return c; }
// a bar: panelling below, a mirror and bottles above, a row of small lamps
vec3 bar(vec2 w, float seed){ vec3 c=mix(vec3(.17,.075,.04)*(.8+.3*step(.08,fract(w.x*3.4))),vec3(.33,.15,.10),step(.72,w.y)); vec2 g=vec2(w.x*13.,(w.y-.92)*3.2); float b=hsh(floor(g)+seed*40.); if(g.y>0.&&g.y<2.) { vec2 f=fract(g); c=mix(vec3(.10,.07,.05),mix(vec3(.10,.22,.10),vec3(.48,.28,.10),b),step(abs(f.x-.5),.24)*step(f.y,.45+.4*b)); } float l=length(vec2(fract(w.x*1.5+seed)-.5,(w.y-1.62)*1.5)); return c+vec3(1.,.72,.38)*(1.6*smoothstep(.085,.05,l)+.22*exp(-l*5.)); }
// clothes on a rail under pictures
vec3 wear(vec2 w, float seed){ vec3 c=vec3(.52,.49,.43)*(.9+.1*w.y); float x=w.x*11.+seed*30., b=hsh(vec2(floor(x),3.)+seed*20.), f=abs(fract(x)-.5); vec3 k=mix(vec3(.10,.14,.24),vec3(.55,.20,.15),step(.5,b)); k=mix(k,vec3(.62,.57,.48),step(.74,fract(b*7.3))); c=mix(c,k*(.72+.5*(.5-f)),step(f,.30+.17*smoothstep(1.02,.5,w.y))*step(w.y,1.04)*step(.30+.24*b,w.y)); c=mix(c,vec3(.09,.08,.075),step(abs(w.y-1.07),.012)); vec2 p=vec2(fract(w.x*1.1+seed)-.5,w.y-1.42); return mix(c,vec3(.20,.24,.27)+.16*b,step(abs(p.x),.17)*step(abs(p.y),.13)); }
#ifndef LOW
// A furnished room behind every pane, found by following the eye through the glass.
// d is the view ray in window widths, window heights and metres per metre travelled.
vec3 room(vec2 uv, vec3 d, float seed, float lamp, float shop, vec3 day){
  d.z=max(d.z,.02); float D=mix(2.6,4.6,seed); vec3 lo=vec3(-.45-seed*.9,shop>.5?.0:-.42,0.), hi=vec3(1.35+fract(seed*7.)*.9,shop>.5?1.12:1.28,D);
  vec3 p=vec3(uv,0.), t=max((lo-p)/d,(hi-p)/d); float k=min(t.x,min(t.y,t.z)); vec3 q=p+d*k; float s1=fract(seed*13.7), s2=fract(seed*37.1);
  vec3 wall=mix(vec3(.62,.55,.44),mix(vec3(.40,.46,.44),vec3(.58,.34,.26),s2),step(.45,s1)), c; float fall=1./(1.+q.z*q.z*.30);
  float sk=fract(seed*19.3); if(shop>.5) wall=sk<.42?wall:sk<.72?vec3(.30,.13,.085):vec3(.50,.47,.41);
  if(k==t.z){ c=wall; vec2 w=vec2(q.x*1.1,q.y*1.75);
    if(shop>.5) c=sk<.42?shelf(w,seed):sk<.72?bar(w,seed):wear(w,seed);
    else { vec2 a=abs(w-vec2(.35+s1*.6,1.15)); vec2 fr=vec2(.20+.16*s2,.17+.1*s1); float m=step(a.x,fr.x)*step(a.y,fr.y), in_=step(a.x,fr.x-.03)*step(a.y,fr.y-.03); c=mix(c,vec3(.34,.24,.12),m); c=mix(c,mix(vec3(.30,.36,.38),vec3(.55,.42,.26),ns(w*9.+seed*40.)),in_); float fur=step(w.y,.55+.25*step(.5,s2))*step(abs(w.x-s2*1.3),.42); c=mix(c,vec3(.16,.10,.065)*(.8+.4*step(.03,abs(fract(w.y*4.)-.5))),fur); } }
  else if(k==t.y){ c=d.y>0.?vec3(.60,.56,.50)*(.72+.28*smoothstep(.12,.2,abs(fract(q.z*1.6)-.5))):vec3(.30,.19,.11)*(.8+.35*hsh(vec2(floor(q.x*9.),floor(q.z*2.+hsh(vec2(floor(q.x*9.),1.))*3.)))); }
  else { c=wall*.82; if(shop>.5){ float y=q.y*1.75; vec2 w=vec2(q.z*.9,y); c=sk<.42?(y<1.62?shelf(w,seed+.37)*.9:mix(c,vec3(.16,.11,.07),.55)):sk<.72?mix(vec3(.12,.06,.035),wall,step(.75,y))*(.9+.1*step(.06,fract(w.x*2.6))):wear(w,seed+.21)*.9; } else c*=.86+.14*smoothstep(.0,.12,q.y-lo.y); }
  vec3 L=day*(.03+.62*fall*fall); float lm=shop>.5?1.:step(.80-uNight*.45,lamp); L+=vec3(1.,.62,.30)*lm*(mix(.32,.60,shop)+uNight*3.0)*(1.-.35*smoothstep(0.,D,q.z));
  return c*L;
}
#endif
void main(){
  int layer=int(vM.x+.5), an=int(vM.y+.5);
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  vec3 tint=vCol.rgb*uTint; float ao=vCol.a;
  vec4 t=texture(uAlb,vec3(vUv,vM.x));
  bool leaf=layer==${L.LEAF}||layer==${L.FLOWER}; if(leaf&&t.a<.42) discard; if(leaf) t.a=1.;
  vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; float rough=.8;
#ifndef LOW
  vec4 nm=texture(uNrm,vec3(vUv,vM.x));
#endif
  vec3 alb=t.rgb*mix(vec3(1.),tint,t.a);
  if(layer==${L.PLASTER} && an==0 && vM.z>.01){
    // Old lime render: a second, cracked coat in places, then grey undercoat, then bare brick,
    // worst near the water. vM.w tells one house from the next.
    vec2 S=vec2(vM.w*61.,vM.w*23.); vec2 u=vUv+S; float big=ns(u*.55), mid=ns(u*2.3), fin=ns(u*7.1)*.6+ns(u*19.)*.4; float m=big*.30+mid*.42+fin*.28;
    float th=vM.z*(.44+.34*smoothstep(5.5,.8,vW.y)); float peel=1.-smoothstep(th-.012,th+.012,m), coat=1.-smoothstep(th+.03,th+.055,m), rim=smoothstep(th+.10,th+.055,m)*(1.-coat);
    float crk=smoothstep(.50,.62,ns(u*.8+9.)*.7+mid*.3)*(1.-coat); vec4 pl=texture(uAlb,vec3(vUv*1.3+S,${L.PEEL}.)); alb=mix(alb,pl.rgb*mix(vec3(1.),tint,pl.a),crk*step(.001,vM.z));
    vec3 dm=texture(uAlb,vec3(vUv*.62+S.yx,${L.DAMP}.)).rgb, bk=texture(uAlb,vec3(vUv*1.35+S,${L.BRICK2}.)).rgb; float dl=dot(dm,vec3(.33));
    alb*=mix(1.,.50+dl*1.05,.62*uGrime); // soot and rain, metres across
    alb*=1.+.10*rim; alb=mix(alb,dm*vec3(1.22,1.14,1.02),coat); alb=mix(alb,bk,peel);
#ifndef LOW
    nm=mix(nm,texture(uNrm,vec3(vUv*1.3+S,${L.PEEL}.)),crk); nm=mix(nm,texture(uNrm,vec3(vUv*.62+S.yx,${L.DAMP}.)),coat); nm=mix(nm,texture(uNrm,vec3(vUv*1.35+S,${L.BRICK2}.)),peel); ao*=1.-.30*smoothstep(.0,.03,abs(m-th-.045))*0.-.25*smoothstep(.022,.0,abs(m-th))-.18*smoothstep(.018,.0,abs(m-th-.042));
#endif
    float run=ns(vec2(u.x*11.,u.y*.5))*.6+ns(vec2(u.x*27.,u.y*.9))*.4; alb*=1.-.34*uGrime*smoothstep(.52,.85,run)*(1.-peel*.6); // streaks under the sills
    float rise=smoothstep(1.,-1.,(vW.y-1.6-1.9*big-.7*mid)/.9); alb=mix(alb,alb*vec3(.60,.58,.53),rise*.75*uGrime); alb=mix(alb,vec3(.78,.76,.70)*(.6+.5*dl),rise*(1.-rise)*1.3*fin*step(0.,1.-peel)); // rising damp with a salty edge
  } else if(layer==${L.MARBLE}||layer==${L.STONE}||layer==${L.SEASTONE}){ float g=ns(vW.xz*.7+vW.y*.9)*.5+ns(vec2((vW.x+vW.z)*5.,vW.y*.8))*.5; alb*=mix(1.,.62+.62*g,uWet*.7); }
  else if((layer==${L.BRICK}||layer==${L.BRICK2})&&uWet>.5) alb*=.72+.5*ns(vUv*.9+3.);
  vec3 N0=N;
#ifndef LOW
  vec3 dp1=dFdx(vW),dp2=dFdy(vW); vec2 du1=dFdx(vUv),du2=dFdy(vUv);
  vec3 dp2p=cross(dp2,N),dp1p=cross(N,dp1); vec3 T=dp2p*du1.x+dp1p*du2.x,B=dp2p*du1.y+dp1p*du2.y; float det=dot(dp1,dp2p);
  float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec2 nn=(nm.xy*2.-1.)*1.25;
  if(!leaf) N=normalize(N+T*im*nn.x+B*im*nn.y); ao*=nm.z; rough=nm.w;
  float sh=shadowAt(vW,N0);
#else
  float sh=shadowFar(vW,N0);
#endif
  // tide line: slimy green then bleached stone
  if(uWet>.5){
    float wl=vW.y+(ns(vW.xz*1.3+vW.y)-.5)*.5; float wet=smoothstep(.95,.35,wl), alg=smoothstep(.62,.12,wl);
    alb=mix(alb,alb*vec3(.52,.50,.44),wet); alb=mix(alb,vec3(.12,.145,.085)*(.6+.8*ns(vW.xz*9.+vW.y*7.)),alg*.86); rough=mix(rough,.25,wet);
  }
  alb=lin(alb); alb=mix(alb,vec3(.018,.016,.015)*(.6+ns(vUv*9.)),uChar);
  if(an==4){ if(layer==${L.CLOTH}){ float nv=max(0.,dot(N,V)); alb*=(.50+.72*nv*nv)*(.88+.16*smoothstep(.25,.6,abs(fract(vW.y*17.)-.5)*2.)); } o=vec4(mix(alb,alb*vec3(1.,.70,.40),uNight*.8)*(.55+uNight*.9+vM.z*(9.+uNight*16.)),vDepth); return; }
  if(an==5){ alb*=1./(1.+max(0.,dot(alb,vec3(.30,.55,.15))-.22)*(1.1+uNight*2.6)); float fl=vM.w>.92?.35+.65*step(.3,fract(sin(floor(uTime*11.)*12.99)*43758.5)):1.; o=vec4(haze(alb*(.35+uNight*.75+vM.z*(1.5+uNight*9.))*fl,vW),vDepth); return; } // neon: its own colour, day or night; a few tubes are on their way out
  if(an==8){ // falling water: ropes of foam sliding down a glassy sheet
    vec2 q=vec2(vUv.x*.9,vUv.y*.22+uTime*.62); float a=texture(uAlb,vec3(q,${L.WATER}.)).r, b=texture(uAlb,vec3(q*vec2(2.3,1.4)+vec2(.3,uTime*.35),${L.WATER}.)).g, st=ns(vec2(vUv.x*14.,vUv.y*.5+uTime*3.1)); float w=smoothstep(.16,.75,a*.7+b*.5+st*.45)*vCol.a; if(w<.10) discard;
    float s8=shadowFar(vW,N); vec3 c8=vec3(.80,.88,.90)*(SUNC*(.35+.4*max(0.,dot(N,uSunDir)))*s8+ambient(vec3(0.,1.,0.))*.75+pointLights(vW,N))*mix(.45,1.,w); o=vec4(min(haze(c8,vW),vec3(40.)),vDepth); return; }
  if(an==7){ o=vec4(alb*(.25+vCol.a*(6.+vM.z*20.)),uMask>.5?-vDepth:vDepth); return; }
  float nl=max(0.,dot(N,uSunDir)); if(leaf||layer==${L.CLOTH}||layer==${L.STRIPE}) nl=mix(nl,.55+.25*dot(N,uSunDir),leaf?.6:.45);
  if(vDmg>.06){ vec2 e=vec2(dot(vW,vec3(.6,.1,.8)),vW.y); float q=ns(e*vec2(9.,34.))*.5+ns(e*vec2(23.,90.))*.5, bare=smoothstep(.92-vDmg*.60,1.0-vDmg*.60,q); alb=mix(alb,mix(vec3(.42,.41,.38),vec3(.045,.04,.036),smoothstep(.42,.7,ns(e*14.+4.))),bare); alb*=1.-.4*smoothstep(.35,1.2,vDmg); if(bare>.5&&an==6) an=0; }
  float thin=1.-smoothstep(.25,.9,fwidth(vN.y)); // no snow on wires thinner than a pixel, it would only sparkle
  if(uSnow>0.&&uWet>.5&&layer!=${L.GLASS}){ float tr=layer==${L.PAVE}?.35+.65*smoothstep(.35,.62,ns(vW.xz*.9)):1.; float sn=smoothstep(.42,.80,N.y+(ns(vW.xz*2.3+vW.y)-.5)*.55)*smoothstep(.7,1.05,vW.y)*tr; sn=max(sn*thin*smoothstep(.0,.35,abs(vN.y)),leaf?.55*smoothstep(-.1,.6,N.y):0.); alb=mix(alb,vec3(.84,.88,.95)*(.9+.2*ns(vW.xz*7.)),sn*uSnow); rough=mix(rough,.75,sn); }
  float slick=0.; if(uRain>0.&&uWet>.5&&layer!=${L.GLASS}&&layer!=${L.SHOP}&&!leaf){ float up=smoothstep(.55,.95,N0.y); alb*=mix(1.,mix(.80,.50,up),uRain); slick=up*uRain*smoothstep(.30,.62,ns(vW.xz*.55)*.7+ns(vW.xz*2.1)*.3); rough=mix(rough,mix(.42,.07,slick),uRain); N=normalize(mix(N,N0,slick*.9)); }
  vec3 sun=SUNC*nl*sh, amb=ambient(N);
  if(uWet>.5 && vW.y<7.){ // sunlight thrown up by the ripples, crawling over walls and arches
    vec2 q=vec2(dot(vW.xz,vec2(N0.z,-N0.x)),vW.y+dot(vW.xz,N0.xz))*.16+N0.y*vW.xz*.16; float a=texture(uAlb,vec3(q+vec2(uTime*.035,-uTime*.021),${L.WATER}.)).r, b=texture(uAlb,vec3(q*1.37+vec2(-uTime*.028,uTime*.025)+.4,${L.WATER}.)).r; amb+=SUNC*pow(a*b,1.2)*(layer==${L.CLOTH}||layer==${L.STRIPE}?.16:.42)*exp(-max(vW.y-.4,0.)*.38)*(.65-.45*N0.y)*(1.-sh*.6);
  }
  vec3 c=alb*(sun+(amb*ao+pointLights(vW,N)));
  bool glass=(layer==${L.GLASS}||layer==${L.SHOP}) && an==0;
#ifndef LOW
  vec3 R=reflect(-V,N); float fr=pow(1.-max(0.,dot(N,V)),5.);
  if(glass){
    float g=1.-t.a; if(g>.02){
      vec3 vd=-V; vec3 d=vec3(dot(vd,T)/det,dot(vd,B)/det,abs(dot(vd,N0))); float shop=layer==${L.SHOP}?1.:0.; vec3 day=ambient(N0)*.8+SUNC*max(0.,dot(N0,uSunDir))*sh*.35;
      vec3 rm=dist<150.?room(vUv,d,vM.w,vM.z,shop,day):day*.05; float s=vM.w;
      if(shop<.5){ // linen drawn to one side or both
        vec2 q=vUv+d.xy/max(d.z,.1)*.07; float w1=.10+.38*fract(s*5.3), w2=.10+.38*fract(s*9.1); float fold=.5+.5*sin(q.x*62.+3.*sin(q.y*5.+s*9.)+s*30.); float cu=max(smoothstep(w1+.02*fold,w1-.02,q.x),smoothstep(1.-w2-.02*fold,1.-w2+.02,q.x)); cu*=step(.28,fract(s*3.3)); vec3 lin_=mix(vec3(.70,.66,.58),vec3(.62,.50,.42),step(.8,fract(s*21.))); rm=mix(rm,lin_*(day*(.42+.40*fold)+vec3(1.,.62,.3)*uNight*.5*step(.55,vM.z)),cu*.96); }
      vec3 Nw=normalize(N0+T*im*(ns(vUv*2.+s*40.)-.5)*.10+B*im*(ns(vUv*2.+s*70.)-.5)*.10); vec3 Rw=reflect(-V,Nw); float f=.05+.95*pow(1.-max(0.,dot(Nw,V)),5.); vec3 gl=rm*(1.-f)*.9+envDir(normalize(Rw+vec3(0.,.10,0.)),1.)*f+SUNC*sh*pow(max(0.,dot(Rw,uSunDir)),900.)*14.; c=mix(c,gl,g); }
  }
  else if(an==6){ // varnish, gelcoat (weight = coat) or chrome (weight above .9)
    float ex=vM.w, sg=max(0.,dot(R,uSunDir)); // ex: metal flake in paint, or brushed roughness in bare metal
    if(vM.z>.97){ vec3 e=env(R,.3+ex*5.); c=alb*(mix(vec3(dot(e,vec3(.3,.5,.2))),e,.42)*1.10+SUNC*sh*(pow(sg,mix(420.,14.,sqrt(ex)))*mix(7.,.5,ex)))*ao+alb*pointLights(vW,N)*.35; }
    else {
      if(ex>.01){ vec2 q=vUv*260.; vec2 id=floor(q); float s1=hsh(id), s2=hsh(id+17.3), k=smoothstep(9.,2.5,dist)*ex; vec3 fn=normalize(N+(vec3(s1,s2,hsh(id+5.1))-.5)*.9); c+=alb*SUNC*sh*pow(max(0.,dot(fn,normalize(V+uSunDir))),34.)*k*1.3+alb*pow(1.-max(0.,dot(N,V)),1.5)*ex*.22; }
      float f=vM.z*(.045+.955*fr); vec3 e=env(R,rough>.5&&layer!=${L.FLAT}?2.2:.6); c=c*(1.-f*.6)+mix(vec3(dot(e,vec3(.3,.5,.2))),e,.75)*f*mix(1.,ao,.6)+SUNC*sh*(pow(sg,900.)*9.+pow(sg,90.)*.35)*vM.z*vM.z; } }
  else c+=ambient(R)*(.02+.30*fr*(1.-rough))*ao*(1.-rough);
  if(slick>.02) c+=env(reflect(-V,N),1.6)*slick*(.04+.75*pow(1.-max(0.,dot(N,V)),4.)); // puddles
  if(!glass){ // GGX sun highlight
    vec3 H=normalize(V+uSunDir); float a=max(rough*rough,.02), a2=a*a, nh=max(0.,dot(N,H)), nv=max(.05,dot(N,V)), D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)), k=a*.5, G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.); c+=SUNC*sh*nl*min(D*G*.04,4.); }
#else
  if(glass){ float f=.06+.70*pow(1.-max(0.,dot(N0,V)),4.); vec3 in_=layer==${L.SHOP}?(fract(vM.w*19.3)<.42?shelf(vec2(vUv.x*.9,vUv.y*1.75),vM.w):fract(vM.w*19.3)<.72?bar(vec2(vUv.x*.9,vUv.y*1.75),vM.w):wear(vec2(vUv.x*.9,vUv.y*1.75),vM.w))*(ambient(N0)*.30+vec3(1.,.62,.30)*(.38+uNight*2.6)):ambient(N0)*.09+vec3(1.,.60,.28)*uNight*1.1*step(.80-uNight*.45,vM.z);
    c=mix(c,in_*(1.-f)+envDir(reflect(-V,N0),2.)*f,1.-t.a); }
#endif
  o=vec4(min(haze(c,vW),vec3(40.)),uMask>0.5?-vDepth:vDepth);
}`;
export const FS_DEPTH = /* glsl */`precision highp float; precision highp sampler2DArray; in vec2 vUv; flat in vec4 vM; uniform sampler2DArray uAlb; out vec4 o;
void main(){ int l=int(vM.x+.5); if((l==${L.LEAF}||l==${L.FLOWER})&&texture(uAlb,vec3(vUv,vM.x)).a<.42) discard; o=vec4(1.); }`;

const base = LIT;
// Every solid mesh gets three materials: beauty, cheap reflection and shadow depth.
export function solidMaterials(extra = {}) {
  const u = { ...base, uRise: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uMask: { value: 0 }, uWet: { value: 0 }, uChar: { value: 0 }, uGear: { value: new THREE.Vector2() }, uDent: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, ...extra };
  const mk = (fs, defines) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms: u, defines, side: THREE.DoubleSide });
  return { main: mk(FS, {}), low: mk(FS, { LOW: 1 }), depth: mk(FS_DEPTH, {}), u };
}
export function solidMesh(geometry, mats = solidMaterials()) {
  const m = new THREE.Mesh(geometry, mats.main);
  m.userData.mats = mats; m.userData.solid = true; m.userData.crew = geometry.userData.crew;
  return m;
}

// ---------------------------------------------------------------- one reach of canal
const G = new Geo(160000);
const p0 = {}, p1 = {};
export function* chunkBuilder(track, i, town = VENICE) {
  const plan = track.plan(i), r = rng(track.seed * 53 + i * 977), g = G.reset(), s0 = plan.s0;
  const O = track.at(s0 + CHUNK / 2, 0), ox = O.x, oz = O.z;
  const facade = (a, b, side, off) => { // frame for a facade spanning s in [a,b]
    const da = side * (track.base(a) + off), db = side * (track.base(b) + off);
    track.at(side > 0 ? b : a, side > 0 ? db : da, p0); track.at(side > 0 ? a : b, side > 0 ? da : db, p1);
    const dx = p1.x - p0.x, dz = p1.z - p0.z, w = Math.hypot(dx, dz), x = dx / w, z = dz / w;
    g.stack.length = 0; g.basis(p0.x - ox, 0, p0.z - oz, x, 0, z, 0, 1, 0, -z, 0, x); return w;
  };
  // People are only noted down here; the crowd brings them to life.
  const folk = [], stand = (x, y, z, kind, yaw = 0, extra) => { const m = g.m, c = Math.cos(yaw), q = Math.sin(yaw), fx = m[0] * q + m[6] * c, fz = m[2] * q + m[8] * c; folk.push({ kind, x: ox + m[0] * x + m[3] * y + m[6] * z + m[9], y: m[1] * x + m[4] * y + m[7] * z + m[10], z: oz + m[2] * x + m[5] * y + m[8] * z + m[11], yaw: Math.atan2(fx, fz), ...extra }); };
  let lastTint = -1;
  for (const side of [-1, 1]) {
    const quay = side < 0 ? plan.quayL : plan.quayR, off = quay ? QUAY_D : 0;
    // front row
    let widths = [], sum = 0; while (sum < CHUNK - 4) { const w = r.range(...(town.wide || [6.4, 13])); widths.push(w); sum += w; }
    const k = CHUNK / sum; let s = s0;
    for (const w0 of widths) {
      const a = s, b = s + w0 * k; s = b; const W = facade(a, b, side, off);
      const nearBridge = plan.bridge && Math.abs((a + b) / 2 - plan.sb) < w0 * .5 + 3;
      if (!quay && !nearBridge && r.chance(town.gardens ?? .08)) (town.garden || garden)(g, r, W);
      else if (town.house) town.house(g, r, W, { quay, town, folk: stand });
      else {
        let c = r.int(0, town.walls.length - 1); if (c === lastTint) c = (c + 5) % town.walls.length; lastTint = c;
        const hgt = plan.bridge === 'sighs' && nearBridge && !town.span ? 16.5 : r.range(...(town.tall || [13.2, 18.6])) - (r.chance(.16) ? 3 : 0) + (quay ? .8 : 0);
        building(g, r, W, hgt, { quay, tint: town.walls[c], brick: r.chance(town.brick), town, folk: stand });
      }
      yield;
    }
    // rooftops behind
    s = s0; if (!town.house || town.rear) while (s < s0 + CHUNK - 3) { const w = r.range(9, 15); const W = facade(s, Math.min(s + w, s0 + CHUNK), side, off + 12); if (r.chance(town.rear ? 1 : .85)) (town.rear || backBuilding)(g, r, W, r.range(...(town.back || [16, 22])), 0, town); s += w; yield; }
    if (town.peaks) { g.stack.length = 0; g.basis(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1); town.peaks(g, track, s0, side, off, ox, oz); yield; }
    if (quay) {
      // paving, coping and promenade life
      const n = 12, hwAt = q => side * track.base(q);
      g.stack.length = 0; g.basis(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
      const pt = (q, d, y) => { track.at(q, hwAt(q) + side * d, p0); return [p0.x - ox, y, p0.z - oz]; };
      for (let j = 0; j < n; j++) {
        const a = s0 + CHUNK * j / n, b = s0 + CHUNK * (j + 1) / n, f = side > 0, y = QUAY_Y, u = a * .3, v = b * .3;
        const q = (A, B, D, E, ...uv) => f ? g.quad(A, B, D, E, ...uv) : g.quad(B, A, E, D, ...uv);
        g.tint(town.paving ? town.edge : C.white).mat(town.paving ?? L.PAVE); q(pt(a, .5, y), pt(a, QUAY_D + .6, y), pt(b, QUAY_D + .6, y), pt(b, .5, y), 0, u, 1.7, v);
        g.tint(town.edge || C.stone).mat(town.paving ?? L.MARBLE); q(pt(a, -.08, y + .03), pt(a, .5, y + .03), pt(b, .5, y + .03), pt(b, -.08, y + .03), 0, u, .2, v);
        q(pt(b, -.08, y - .22), pt(a, -.08, y - .22), pt(a, -.08, y + .03), pt(b, -.08, y + .03), v, 0, u, .1);
        g.tint(C.stone, .85).mat(L.STONE); q(pt(b, 0, -1.5), pt(a, 0, -1.5), pt(a, 0, y - .2), pt(b, 0, y - .2), v, -.5, u, .3);
      }
      const put = (sv, d) => { track.at(sv, side * (track.base(sv) + d), p0); const zx = -side * Math.cos(p0.th), zz = -side * Math.sin(p0.th); g.stack.length = 0; g.basis(p0.x - ox, 0, p0.z - oz, zz, 0, -zx, 0, 1, 0, zx, 0, zz); };
      const clear = q => !plan.bridge || Math.abs(q - plan.sb) > 4.5;
      const y = QUAY_Y; let q = s0 + r.range(1.5, 3);
      while (q < s0 + CHUNK - 2) { // reaches of café terrace, then breathing space
        if (r.chance(town.cafe ?? .74)) {
          const end = Math.min(s0 + CHUNK - 1.5, q + r.range(12, 24)), uc = r.pick(town.umb || C.umb), shade = r.chance(.8), hedge = r.chance(.5); let first = true;
          for (; q < end; q += 3.3) { if (!clear(q)) continue; put(q, 2.55); if (shade) P.umbrella(g, r, 0, y, 0, uc, 1.5); P.table(g, r, r.range(-.2, .2), y, r.range(-.15, .15), stand); if (r.chance(.3)) stand(r.range(-.4, .4), y, -1.5, 'waiter', r.range(-.6, .6)); yield; if (hedge || first) { put(q - 1.6, 2.4); P.planter(g, r, 0, y, .4, .24); } first = false; } q += r.range(1, 3); }
        else { const end = q + r.range(6, 13); for (; q < end && q < s0 + CHUNK - 2; q += r.range(2.4, 4.4)) { if (!clear(q)) continue; const k = r(); if (k < .2) { put(q, 2.4); (town.tree || P.tree)(g, r, 0, y, 0, town.tree ? r.range(6, 8.5) : r.range(3.8, 5)); g.tint(C.stone).mat(L.MARBLE).cyl(0, 0, y, y + .4, .7, .7, 10, true); } else if (k < .4) { put(q, .95); P.planter(g, r, -.6, y, 0); P.planter(g, r, .6, y, 0, .28); } else if (k < .6) { put(q, 1.3); crates(g, r, y); if (r.chance(.6)) stand(1.1, y, -.4, 'porter', r.range(-1, 1)); } else if (k < .75) { put(q, .85); bench(g, y); for (const x of [-.45, .4]) if (r.chance(.65)) stand(x, y, .02, 'sit', 0); } else { put(q, r.range(.75, 1.2)); const n = r.int(1, 3); if (n === 2) { stand(-.42, y, 0, 'chatA', .9); stand(.42, y, 0, 'chatB', -.9); } else for (let j = 0; j < n; j++) stand((j - (n - 1) / 2) * .75, y, r.range(-.15, .15), r.pick(['watch', 'watch', 'photo', 'fish', 'paint', 'music']), r.range(-.4, .4)); } } }
      }
      for (let k = s0 + r.range(4, 10); k < s0 + CHUNK; k += r.range(13, 19)) if (clear(k)) { put(k, .75); (town.lamp || P.lamp)(g, 0, y, 0, r); }
      if (town.extra) for (let k = s0 + r.range(2, 5); k < s0 + CHUNK - 2; k += r.range(1.6, 7)) if (clear(k)) { put(k, .52); town.extra(g, r, y); }
      for (let k = r.int(4, 7); k > 0; k--) folk.push({ kind: 'walk', s: r.range(s0, s0 + CHUNK), side, d: r.pick([r.range(.75, 1.15), r.range(4.05, 4.5)]), y, dir: r.chance(.5) ? 1 : -1, clear });
      for (let q = s0 + 2; q < s0 + CHUNK; q += 8) { put(q, .3); g.tint(C.iron).mat(L.FLAT).cyl(0, 0, QUAY_Y, QUAY_Y + .4, .13, .17, 7, true); }
      yield;
    }
    // mooring poles hug the wall
    g.stack.length = 0; g.basis(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
    for (let q = s0 + r.range(1, 5); q < s0 + CHUNK; q += r.range(3.6, 11)) { if (plan.bridge && Math.abs(q - plan.sb) < 7) continue; track.at(q, side * (track.base(q) - r.range(.3, .75)), p0); const st = r.chance(town.stripes ?? .36), h = r.range(2.2, 3.7); P.pole(g, r, p0.x - ox, p0.z - oz, h, st); if (r.chance(.45)) { track.at(q + .8, side * (track.base(q) - .3), p0); P.pole(g, r, p0.x - ox, p0.z - oz, h + r.range(-.5, .4), st); } }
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
    P.hang(g, r, pts, kind, .8, town.flag); g.m = keep;
  };
  const over = town.over?.[plan.over] || plan.over;
  if (over === 'bunting') for (let q = s0 + 6; q < s0 + CHUNK - 4; q += r.range(9, 14)) { const y = r.range(8, 9.6); across(q, y, y + r.range(-.6, .6), 'bunting'); }
  if (over === 'laundry') for (let q = s0 + 7; q < s0 + CHUNK - 5; q += r.range(13, 22)) { if (plan.bridge && Math.abs(q - plan.sb) < 9) continue; const y = r.range(8.6, 10.4); across(q, y, y + r.range(-.5, .5), 'laundry'); }
  if (over === 'lights' || over === 'lanterns') for (let q = s0 + 5; q < s0 + CHUNK - 3; q += r.range(9, 13)) { if (plan.bridge && Math.abs(q - plan.sb) < 8) continue; const y = town.house ? r.range(5.6, 6.6) : r.range(7.6, 8.8); across(q, y, y, over); }
  yield;
  if (plan.bridge) {
    track.at(plan.sb, 0, p0); const cs = Math.cos(p0.th), sn = Math.sin(p0.th);
    g.stack.length = 0; g.basis(p0.x - ox, 0, p0.z - oz, cs, 0, sn, 0, 1, 0, -sn, 0, cs);
    const kind = town.span?.[plan.bridge] || plan.bridge, X = track.base(plan.sb) + .35; if (typeof kind === 'function') kind(g, r, X, stand); else bridge(g, r, kind, X, stand);
  }
  yield;
  const geo = g.build(); yield; yield* bySize(geo);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 9, 0), town.peaks ? 125 : 62);
  return { geo, ox, oz, folk };
}

// Orders a block's triangles from walls down to teaspoons, so a pass that can't show the small ones stops early.
// userData.lod holds how many indices to draw: everything, without the tiny, only the large, only walls and roofs. Leaves count as large, or trees would go bald.
// On the way it turns round every triangle wound against the way it says it faces; those would be lit from behind. Leaves and cloth have no wrong side.
function* bySize(geo) {
  const I = geo.index.array, P = geo.attributes.position.array, V = geo.attributes.normal.array, M = geo.attributes.misc.array, n = I.length, tag = new Uint8Array(n / 3), cnt = [0, 0, 0, 0], sq = (a, b) => { const x = P[a] - P[b], y = P[a + 1] - P[b + 1], z = P[a + 2] - P[b + 2]; return x * x + y * y + z * z; };
  for (let i = 0, t = 0; i < n; i += 3, t++) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, e = Math.max(sq(a, b), sq(b, c), sq(a, c)), l = M[I[i] * 4], leaf = l === L.LEAF, k = e > (leaf ? .5 : 1.69) ? 0 : leaf || e > .42 * .42 ? 1 : e > .15 * .15 ? 2 : 3; tag[t] = k; cnt[k] += 3;
    if (!leaf && l !== L.FLOWER && l !== L.CLOTH && l !== L.STRIPE) { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], A = I[i] * 4, B = I[i + 1] * 4, D = I[i + 2] * 4; if ((uy * vz - uz * vy) * (V[A] + V[B] + V[D]) + (uz * vx - ux * vz) * (V[A + 1] + V[B + 1] + V[D + 1]) + (ux * vy - uy * vx) * (V[A + 2] + V[B + 2] + V[D + 2]) < 0) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } }
    if (t % 24000 === 23999) yield; }
  yield;
  const out = new I.constructor(n), at0 = cnt[0] + cnt[1], at = [0, cnt[0], cnt[0] + cnt[1], cnt[0] + cnt[1] + cnt[2]];
  for (let i = 0, t = 0; i < n; i += 3, t++) { const k = tag[t], o = at[k]; out[o] = I[i]; out[o + 1] = I[i + 1]; out[o + 2] = I[i + 2]; at[k] = o + 3; }
  yield; geo.index.array = out; geo.userData.lod = [n, at0 + cnt[2], at0, cnt[0]];
}

function crates(g, r, y) {
  for (let k = r.int(2, 4), x = -.7; k > 0; k--, x += .5) { const n = r.int(1, 3); for (let j = 0; j < n; j++) { const Y = y + j * .27, a = r.range(-.06, .06); g.tint(r.pick([hex(0xcbb08a), hex(0xb89468), hex(0x5a7a52), hex(0x4a6a8a)])).mat(L.WOOD).box(x + a, Y, -.18, x + a + .42, Y + .25, .14, 1.2, 15 | 32); g.tint([.12, .09, .07]).mat(L.DAMP).box(x + a + .02, Y + .19, -.16, x + a + .40, Y + .20, .12, 1, 16); if (j === n - 1) { const c = r.pick([hex(0xd8552a), hex(0xd9a83a), hex(0x8a2a24), hex(0x6a8a3a), hex(0xc8c2b0)]); for (let q = 0; q < 12; q++) g.tint(c, r.range(.7, 1)).mat(L.FLAT).ball(x + a + .06 + (q % 4) * .10, Y + .24 + r() * .03, -.11 + Math.floor(q / 4) * .10, .052, .05, .052, 6, 4); } } }
}
function bench(g, y) { g.tint(hex(0xb0a48e)).mat(L.WOOD); for (let i = 0; i < 4; i++) g.box(-.9, y + .43, -.2 + i * .105, .9, y + .46, -.11 + i * .105, 1); for (let i = 0; i < 3; i++) g.box(-.9, y + .58 + i * .12, -.25, .9, y + .66 + i * .12, -.22, 1); g.tint(C.iron).mat(L.FLAT); for (const x of [-.75, .75]) g.box(x - .03, y, -.24, x + .03, y + .9, -.2, 1).box(x - .03, y, .16, x + .03, y + .43, .2, 1).box(x - .03, y + .40, -.22, x + .03, y + .43, .2, 1); }

function towerGeo(town) {
  if (town.tower) return [town.tower].flat().map(f => { const g = new Geo(3000); f(g); const q = g.build(); for (const _ of bySize(q)); return q; });
  const g = new Geo(3000), w = 3.2;
  g.tint(C.white).mat(L.BRICK).box(-w, 0, -w, w, 30, w, .25, 15);
  g.tint(C.warm); for (const x of [-1.6, 0, 1.6]) for (const [rx] of [[0], [1], [2], [3]]) { g.push().rot(1, rx * Math.PI / 2); g.tint(hex(0xc9805e), .8).mat(L.BRICK).box(x - .35, 4, w, x + .35, 28, w + .12, .25, 13); g.pop(); }
  g.tint(C.stone).mat(L.MARBLE).box(-w - .4, 30, -w - .4, w + .4, 31, w + .4, .3);
  for (let k = 0; k < 4; k++) { g.push().rot(1, k * Math.PI / 2); g.tint(hex(0x1a1613), .5).mat(L.FLAT).wall(-w + .4, 31, w - .4, 35, w - .5, .3); g.tint(C.stone).mat(L.MARBLE); for (const x of [-2.9, -1, 1, 2.9]) g.box(x - .25, 31, w - .5, x + .25, 34, w, .3, 15); for (const x of [-1.95, 0, 1.95]) archHead(g, x, 33.3, .7, w - .5, w, .25, .95, 7); g.pop(); }
  g.box(-w - .4, 35, -w - .4, w + .4, 36, w + .4, .3); g.tint(hex(0xd9805a)).mat(L.BRICK).box(-w + .3, 36, -w + .3, w - .3, 39, w - .3, .25, 15); g.tint(C.stone).mat(L.MARBLE).box(-w, 39, -w, w, 39.5, w, .3);
  g.tint(hex(0x8fd0b4)).mat(L.BARGE).push().move(0, 39.5, 0).rot(1, Math.PI / 4).lathe([[4.1, 0], [.06, 11]], 4, 3, .2).pop();
  g.tint(hex(0xf0c24a)).mat(L.FLAT).ball(0, 50.6, 0, .35, .7, .35, 6, 4);
  return [g.build()];
}

export class City {
  constructor(track, scene, town = VENICE) {
    this.track = track; this.scene = scene; this.town = town; this.onChunk = null; this.onDrop = null; this.live = new Map(); this.job = null; this.towers = new Map(); this.towerGeo = towerGeo(town);
    this.ahead = 7; this.behind = 2; this.dirty = true;
  }
  settle(town) { if (town === this.town) return; this.town = town; for (const q of this.towerGeo) q.dispose(); this.towerGeo = towerGeo(town); }
  clear() { for (const [i, c] of this.live) { this.drop(c); this.onDrop?.(i); } this.live.clear(); for (const t of this.towers.values()) this.scene.remove(t); this.towers.clear(); this.job = null; }
  drop(m) { this.scene.remove(m); m.geometry.dispose(); const k = m.userData.mats; k.main.dispose(); k.low.dispose(); k.depth.dispose(); }
  finish(i, res, instant) {
    const m = solidMesh(res.geo); m.userData.mats.u.uWet.value = 1; m.position.set(res.ox, 0, res.oz); m.updateMatrixWorld(); m.matrixAutoUpdate = false;
    m.userData.mats.u.uRise.value = instant ? 1 : 0.02; this.live.set(i, m); this.scene.add(m); this.dirty = true; this.onChunk?.(i, res.folk);
  }
  buildNow(i) { const it = chunkBuilder(this.track, i, this.town); let s; while (!(s = it.next()).done); this.finish(i, s.value, true); }
  update(s, dt, budgetMs = 3) {
    const c = Math.floor(s / CHUNK), lo = c - this.behind, hi = c + this.ahead; if (!this.live.has(Math.min(hi, c + 4))) budgetMs *= 4; // falling behind: a dropped frame beats a hole in the city
    for (const [i, m] of this.live) { if (i < lo) { this.drop(m); this.live.delete(i); this.onDrop?.(i); } else { const u = m.userData.mats.u.uRise; if (u.value < 1) { u.value = Math.min(1, u.value + dt * .9); if (i - c < 5) this.dirty = true; } } }
    for (let i = c - 1; i <= c + 14; i++) if (i >= 0 && !this.towers.has(i) && this.track.plan(i).tower) {
      const p = this.track.plan(i), r = rng(i * 7 + 3), side = r.chance(.5) ? 1 : -1, w = this.track.at(p.s0 + 32, side * r.range(33, 40));
      const t = solidMesh(this.towerGeo[Math.floor(i / 8) % this.towerGeo.length]); t.userData.mats.u.uWet.value = +!!this.town.wetTowers; t.position.set(w.x, 0, w.z); t.rotation.y = -w.th; t.updateMatrixWorld(); this.scene.add(t); this.towers.set(i, t);
    }
    for (const [i, t] of this.towers) if (i < c - 2) { this.scene.remove(t); this.towers.delete(i); }
    const t0 = performance.now();
    do {
      if (!this.job) { let i = lo; while (i <= hi && (i < 0 || this.live.has(i))) i++; if (i > hi) return; this.job = { i, it: chunkBuilder(this.track, i, this.town) }; }
      const st = this.job.it.next();
      if (st.done) { this.finish(this.job.i, st.value, false); this.job = null; }
    } while (performance.now() - t0 < budgetMs);
  }
}
