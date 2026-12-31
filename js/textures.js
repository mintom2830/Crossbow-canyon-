// All surface textures and the sky are painted on the GPU at start-up: no image files.
import * as THREE from 'three';
import { U, fsMaterial, fsPass, makeRT } from './core.js';

// Texture-array layers. Colours are painted light so vertex colours can tint them.
export const L = {
  PLASTER: 0, BRICK: 1, STONE: 2, MARBLE: 3, ROOF: 4, SHUTTER: 5, WOOD: 6, GLASS: 7, GRILLE: 8, DOOR: 9,
  LEAF: 10, STRIPE: 11, CLOTH: 12, PAVE: 13, FLAT: 14, RELIEF: 15, SHOP: 16, BARGE: 17, DECK: 18,
  CARBON: 19, LEATHER: 20, METAL: 21, TEAK: 22, RUBBER: 23, WATER: 24, // water stays last: its bake triggers the mipmaps
};
const COUNT = 25;

export const NOISE_GLSL = /* glsl */`
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p, vec2 per){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=mod(i,per), b=mod(i+1.,per);
  return mix(mix(hash(a),hash(vec2(b.x,a.y)),f.x),mix(hash(vec2(a.x,b.y)),hash(b),f.x),f.y); }
float vn(vec2 p, float per){ return vn(p,vec2(per)); }
float fbm(vec2 uv, vec2 per, int oct){ float s=0.,a=.5; vec2 p=uv*per; for(int i=0;i<oct;i++){ s+=a*vn(p,per); p*=2.; per*=2.; a*=.5; } return s; }
float fbm(vec2 uv, float per, int oct){ return fbm(uv,vec2(per),oct); }
vec3 vor(vec2 p, float per){ vec2 i=floor(p), f=fract(p); float d1=9.,d2=9.; float id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,per); vec2 o=hash2(c+7.); float d=length(g+o-f); if(d<d1){d2=d1;d1=d;id=hash(c+3.);}else if(d<d2)d2=d; }
  return vec3(d1,d2,id); }
float box(vec2 p, vec2 c, vec2 h, float s){ vec2 d=abs(p-c)-h; return 1.-smoothstep(0.,s,max(d.x,d.y)); }
float line(float x, float w){ return 1.-smoothstep(w*.5,w,abs(x)); }
`;

const LAYERS = {
  [L.PLASTER]: `
    float big=fbm(uv,4.,5), fine=fbm(uv,48.,3), st=fbm(uv,vec2(16.,3.),4);
    vec3 v=vor(uv*7.,7.); float crack=(1.-smoothstep(0.,.035,v.y-v.x))*smoothstep(.60,.70,fbm(uv+.37,4.,3));
    float patchy=smoothstep(.50,.56,fbm(uv+.61,3.,5));
    h=fine*.35+big*.5-crack*.5-patchy*.12;
    a=vec3(.80)+.30*(big-.5)+.16*(fine-.5); a*=1.-.22*smoothstep(.5,.75,st); a*=1.-.35*crack; a*=mix(1.,.88,patchy);
    a=mix(a,a*vec3(1.05,1.,.92),big); r=.88; k=.5;`,
  [L.BRICK]: `
    vec2 g=uv*vec2(8.,24.); float row=floor(g.y); g.x+=.5*mod(row,2.)+.06*(hash(vec2(row,3.))-.5); vec2 id=vec2(mod(floor(g.x),8.),row); vec2 f=fract(g);
    float n=fbm(uv,32.,3); vec2 e=min(f,1.-f)*vec2(1.,.36)*vec2(1.,1.); float m=smoothstep(.030,.085,min(e.x,e.y)+(n-.45)*.07);
    float q=hash(id), q2=hash(id+9.);
    vec3 b=mix(vec3(.72,.36,.25),vec3(.86,.54,.38),q); b=mix(b,vec3(.55,.27,.21),step(.82,q2)); b=mix(b,vec3(.84,.66,.48),step(.93,q)); b*=.78+.45*n;
    a=mix(vec3(.74,.67,.58)*(.75+.4*n),b,m); h=m*(.8+.35*q2)+n*.35; ao=mix(.62,1.,m); r=.9; k=1.1;
    float salt=smoothstep(.55,.75,fbm(uv+.2,5.,4)); a=mix(a,vec3(.86,.80,.73),salt*.38);`,
  [L.STONE]: `
    vec2 g=uv*vec2(4.,8.); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=vec2(mod(floor(g.x),4.),row); vec2 f=fract(g);
    vec2 e=min(f,1.-f)*vec2(1.,.5); float n=fbm(uv,24.,4), big=fbm(uv,4.,4); float m=smoothstep(.012,.045,min(e.x,e.y)+(n-.5)*.02);
    a=vec3(.86,.83,.77)*(.82+.2*hash(id))*(.8+.36*n); a*=.86+.3*big; a=mix(vec3(.42,.38,.33),a,m); h=m+n*.35; ao=mix(.55,1.,m); r=.8; k=1.;
    a*=1.-.2*smoothstep(.55,.8,fbm(uv,vec2(20.,4.),3));`,
  [L.MARBLE]: `
    float n=fbm(uv,20.,4), big=fbm(uv,3.,5); a=vec3(.93,.90,.84)*(.80+.3*n)*(.86+.24*big); a*=1.-.28*smoothstep(.52,.78,fbm(uv+.3,vec2(16.,4.),4)); h=n*.6; r=.72; k=.35;`,
  [L.ROOF]: `
    vec2 g=uv*vec2(12.,8.); vec2 id=mod(floor(g),vec2(12.,8.)); vec2 f=fract(g); float n=fbm(uv,32.,3);
    float barrel=sqrt(max(0.,1.-pow(abs(f.x-.5)*2.,2.))); float step_=1.-f.y; float q=hash(id);
    h=barrel*1.5+step_*.7+n*.2; a=mix(vec3(.73,.36,.23),vec3(.88,.56,.38),q); a=mix(a,vec3(.58,.40,.30),step(.86,hash(id+4.))); a*=(.55+.5*barrel)*(.72+.34*smoothstep(0.,.25,f.y))*(.75+.5*n);
    float moss=smoothstep(.56,.72,fbm(uv+.4,6.,4)); a=mix(a,vec3(.42,.40,.27),moss*.45); ao=.45+.55*barrel; r=.88; k=1.3;`,
  [L.SHUTTER]: `
    float n=fbm(uv,vec2(40.,8.),3); float fr=max(step(uv.x,.12)+step(.88,uv.x), step(uv.y,.07)+step(.93,uv.y)+step(abs(uv.y-.5),.035)); fr=min(fr,1.);
    float s=fract(uv.y*26.); h=mix(s*.8,1.15,fr)+n*.12; a=vec3(.88)*(.72+.42*n); a*=mix(.52+.55*s,1.,fr); a*=1.-.25*smoothstep(.6,.8,fbm(uv,14.,3)); ao=mix(.6+.4*s,1.,fr); r=.6; k=1.;`,
  [L.WOOD]: `
    float c=uv.x*6.; float id=floor(c); float f=fract(c); float g=fbm(uv+vec2(id*.13,id*.31),vec2(48.,5.),4); float n=fbm(uv,12.,3);
    float gap=smoothstep(.0,.05,min(f,1.-f)); a=mix(vec3(.60,.49,.38),vec3(.80,.70,.58),g)*(.75+.35*hash(vec2(id,1.))); a*=mix(.3,1.,gap)*(.8+.35*n); h=gap+g*.5; ao=mix(.5,1.,gap); r=.85; k=.9;`,
  [L.GLASS]: `
    // glazed window: dark room, pale curtains, white glazing bars
    vec2 p=uv; float cu=smoothstep(.34,.30,abs(p.x-.5)); float fold=.5+.5*sin(p.x*70.+3.*sin(p.y*4.));
    vec3 room=mix(vec3(.10,.10,.12),vec3(.20,.18,.17),p.y); vec3 cur=vec3(.62,.60,.55)*(.55+.45*fold)*(.65+.35*p.y); a=mix(cur,room,cu);
    float bar=max(line(p.x-.5,.028),max(line(p.y-.36,.016),line(p.y-.68,.016))); bar=max(bar,max(step(p.x,.05)+step(.95,p.x),step(p.y,.035)+step(.965,p.y))); bar=min(bar,1.);
    a=mix(a,vec3(.80,.77,.70),bar); h=bar; r=mix(.06,.6,bar); ao=1.; k=.8;`,
  [L.GRILLE]: `
    float b=max(line(fract(uv.x*4.)-.5,.10),line(fract(uv.y*5.)-.5,.075)); a=mix(vec3(.07,.065,.07),vec3(.26,.23,.21),b); h=b; r=.7; ao=mix(.6,1.,b); k=.8;`,
  [L.DOOR]: `
    float n=fbm(uv,vec2(40.,6.),4); vec2 g=vec2(uv.x*2.,uv.y*3.); vec2 f=abs(fract(g)-.5); float pn=smoothstep(.40,.34,max(f.x,f.y)); float in2=smoothstep(.30,.26,max(f.x,f.y));
    h=1.-pn*.6+in2*.45+n*.15; a=vec3(.80)*(.6+.55*n)*(1.-.3*pn+.22*in2); a*=1.-.7*line(uv.x-.5,.012); ao=1.-.3*pn+.2*in2; r=.6; k=1.;`,
  [L.LEAF]: `
    vec3 v=vor(uv*14.,14.), w=vor(uv*23.+.4,23.); float m=1.-v.x; h=m*1.4+(1.-w.x)*.5; a=mix(vec3(.55),vec3(1.),v.z)*(.45+.75*m); ao=clamp(.35+m*.9,0.,1.); r=.75; k=1.5;`,
  [L.STRIPE]: `
    float s=smoothstep(.48,.52,abs(fract(uv.x*4.)-.5)*2.); float n=fbm(uv,64.,2); a=vec3(.98,.96,.92)*(.86+.22*n); al=s; h=n*.4; r=.92; k=.3;`,
  [L.CLOTH]: `
    float n=fbm(uv,96.,2); float fold=fbm(uv,vec2(10.,2.),3); a=vec3(.95)*(.8+.25*n)*(.72+.5*fold); h=fold*2.+n*.2; r=.95; k=1.3;`,
  [L.PAVE]: `
    vec2 g=uv*vec2(4.,6.); float row=floor(g.y); g.x+=.37*mod(row,3.); vec2 id=vec2(mod(floor(g.x),4.),row); vec2 f=fract(g); vec2 e=min(f,1.-f); float n=fbm(uv,28.,4);
    float m=smoothstep(.01,.05,min(e.x,e.y)); a=mix(vec3(.36,.33,.30),mix(vec3(.70,.66,.60),vec3(.84,.80,.73),hash(id))*(.78+.4*n),m); h=m+n*.3; ao=mix(.6,1.,m); r=.7; k=.9;`,
  [L.FLAT]: `a=vec3(.97)*(.96+.08*vn(uv*64.,64.)); h=0.; r=.5; k=0.;`,
  [L.RELIEF]: `
    // carved stone: medallion ringed by acanthus scrolls
    vec2 p=uv*2.-1.; float d=length(p); float an=atan(p.y,p.x); float n=fbm(uv,24.,3);
    float ring=line(d-.62,.10)+line(d-.42,.05); float pet=smoothstep(.1,.9,.5+.5*cos(an*12.))*smoothstep(.95,.7,d)*smoothstep(.62,.72,d);
    float face=smoothstep(.36,.0,d)*(1.+.3*cos(an*5.)); vec3 v=vor(uv*9.,9.); float sc=smoothstep(.72,1.05,d)*(1.-v.x);
    h=(ring+pet*.9+face*1.6+sc*1.2)*1.2+n*.2; a=vec3(.88,.85,.78)*(.45+.45*clamp(h*.7,0.,1.)+.22*n); ao=clamp(.45+h*.5,0.,1.); r=.8; k=2.4;`,
  [L.SHOP]: `
    // warm shop window with shelves of goods
    vec2 g=uv*vec2(9.,5.); vec2 id=floor(g); vec2 f=fract(g); float sh=step(.86,f.y); float it=box(f,vec2(.5,.36),vec2(.22+.2*hash(id),.2+.18*hash(id+2.)),.06);
    vec3 c=.5+.5*cos(6.28*(hash(id+5.)+vec3(0.,.33,.62))); c=mix(vec3(dot(c,vec3(.33))),c,.38); vec3 in_=mix(vec3(.10,.065,.04),vec3(.30,.20,.11),uv.y*uv.y); a=mix(in_,c*vec3(.42,.34,.24),it*.6); a=mix(a,vec3(.13,.08,.05),sh);
    float fr=min(step(uv.x,.035)+step(.965,uv.x)+step(abs(uv.x-.5),.018)+step(uv.y,.12)+step(.95,uv.y),1.); a=mix(a,vec3(.20,.24,.20),fr); h=fr; r=mix(.12,.5,fr); k=.5;`,
  [L.BARGE]: `
    float c=uv.y*5.; float f=fract(c); float gap=smoothstep(0.,.07,min(f,1.-f)); float n=fbm(uv,vec2(12.,40.),4), wear=smoothstep(.55,.66,fbm(uv+.15,7.,5));
    a=vec3(.90)*(.7+.42*n); a=mix(a,vec3(.60,.52,.44),wear*.55); a*=mix(.45,1.,gap); h=gap-wear*.2+n*.2; ao=mix(.55,1.,gap); r=.55; k=.7;`,
  [L.DECK]: `
    // varnished mahogany with cream caulking
    float c=uv.x*10.; float id=floor(c); float f=fract(c); float g=fbm(uv+vec2(id*.17,id*.29),vec2(64.,6.),4), g2=fbm(uv+vec2(id*.31,id*.43),vec2(40.,2.),4);
    a=mix(vec3(.42,.17,.07),vec3(.74,.38,.17),g*.65+g2*.45); a*=.80+.42*hash(vec2(id,2.)); float ca=line(f-.5,.075); a=mix(a,vec3(.86,.72,.52),ca*.8); h=ca*.25+g*.1; r=mix(.16,.5,ca); k=.35;`,
  [L.CARBON]: `
    // 2x2 twill: each tow is a tiny half-cylinder running along or across
    vec2 c=uv*32.; vec2 id=floor(c), f=fract(c); float w=step(2.,mod(id.x+id.y,4.)); float x=mix(f.x,f.y,w); float cy=sqrt(max(0.,1.-pow(x*2.-1.,2.))); float along=mix(f.y,f.x,w);
    float fib=vn(mix(uv*vec2(256.,32.),uv*vec2(32.,256.),w),mix(vec2(256.,32.),vec2(32.,256.),w));
    a=mix(vec3(.155,.165,.18),vec3(.27,.28,.30),w)*(.62+.38*cy)*(.84+.32*fib); h=cy*.8+.1*fib; ao=.7+.3*cy; r=.30; k=.30;`,
  [L.LEATHER]: `
    // quilted hide: pillowed diamonds, stitching along the seams, fine grain
    vec2 p=vec2(uv.x+uv.y,uv.x-uv.y)*4.; vec2 f=abs(fract(p)-.5); float e=.5-max(f.x,f.y); float pil=1.-pow(1.-min(1.,e*2.4),2.4); vec3 v=vor(uv*46.,46.); float grain=smoothstep(.0,.5,v.x);
    float s=max(step(f.y,f.x)*step(.44,f.x)*step(f.x,.47)*step(.35,fract(p.y*7.)),step(f.x,f.y)*step(.44,f.y)*step(f.y,.47)*step(.35,fract(p.x*7.)));
    float wear=fbm(uv,5.,4); a=vec3(.93)*(.80+.20*pil)*(.90+.18*wear)*(1.-.10*grain); a=mix(a,vec3(1.),s*.5); a*=mix(.62,1.,smoothstep(0.,.035,e)); h=pil*3.2-grain*.10+s*.25; ao=mix(.5,1.,smoothstep(0.,.10,e)); r=.46+.12*grain; k=.75;`,
  [L.METAL]: `
    // painted plate: lapped panels, rows of rivets, chips, rust weeping from the seams
    vec2 q=uv*vec2(2.,2.); q.x+=.5*mod(floor(q.y),2.); vec2 id=mod(floor(q),2.), f=fract(q); vec2 e=min(f,1.-f); float seam=min(e.x,e.y);
    vec2 rv=vec2(fract(f.x*16.)-.5,(min(f.y,1.-f.y)-.045)*16.), rh=vec2((min(f.x,1.-f.x)-.045)*16.,fract(f.y*16.)-.5); float rd=min(length(rv),length(rh)); float riv=smoothstep(.30,.12,rd);
    float n=fbm(uv,18.,5), big=fbm(uv,3.,5), st=fbm(uv,vec2(46.,3.),4); float weep=smoothstep(.50,.78,st)*smoothstep(.55,.05,f.y)*.65; float chip=smoothstep(.665,.70,fbm(uv+.21,11.,6)+.10*smoothstep(.05,.0,seam));
    a=vec3(.93)*(.82+.16*n)*(.86+.24*big); a=mix(a,vec3(.56,.33,.19)*(.7+.5*n),min(1.,weep*.62+chip*.85)); a*=mix(.50,1.,smoothstep(.0,.012,seam)); h=smoothstep(0.,.014,seam)*.55+riv*1.5+n*.10-chip*.18+(id.x+id.y)*.12*smoothstep(0.,.02,seam); ao=mix(.55,1.,smoothstep(0.,.03,seam))*(1.-.35*smoothstep(.5,.3,rd)*(1.-riv)); r=mix(.42,.85,min(1.,chip+weep)); k=.55;`,
  [L.TEAK]: `
    // scrubbed teak laid in narrow planks with black caulking and staggered butts
    float c=uv.x*12.; float id=floor(c), f=fract(c); float y=uv.y*2.+hash(vec2(id,4.)); float b=floor(y); float g=fbm(uv+vec2(id*.17,b*.23),vec2(96.,8.),4), g2=fbm(uv+vec2(id*.37,b*.41),vec2(30.,3.),4);
    a=mix(vec3(.58,.42,.26),vec3(.82,.66,.45),g*.55+g2*.5); a*=.82+.34*hash(vec2(id,mod(b,2.)+7.)); float ca=max(line(f-.5+.5*sign(.5-f),.0),0.); float gap=smoothstep(.0,.085,min(f,1.-f)); float bt=smoothstep(.0,.006,min(fract(y),1.-fract(y))); gap=min(gap,bt); a=mix(vec3(.075,.07,.065),a,gap); h=gap*.55+g*.22; ao=mix(.7,1.,gap); r=.70; k=.55;`,
  [L.RUBBER]: `
    // grooved non-slip foam
    float d=fract((uv.x+uv.y)*12.); float gr=smoothstep(.0,.10,min(d,1.-d)); float n=fbm(uv,90.,2); a=vec3(.92)*(.86+.2*n)*mix(.55,1.,gr); h=gr*.9+n*.15; ao=mix(.6,1.,gr); r=.82; k=.6;`,
  [L.WATER]: `
    // tileable choppy water: rgb = lace-like foam pattern, normals from summed ridges
    vec2 w=vec2(fbm(uv,5.,4),fbm(uv+.43,5.,4))-.5; vec2 q=uv+w*.12;
    float s1=1.-abs(2.*fbm(q,6.,5)-1.), s2=1.-abs(2.*fbm(q*1.+.37,11.,4)-1.); h=(s1*s1*3.2+s2*s2*1.3)*1.4;
    vec3 v=vor((uv+w*.10)*9.,9.), v2=vor((uv+w*.05)*21.,21.); float lace=1.-smoothstep(.02,.34,v.y-v.x), l2=1.-smoothstep(.02,.40,v2.y-v2.x);
    a=vec3(max(lace,l2*.75), l2*.7+.5*fbm(uv,40.,3), fbm(uv,18.,5)); r=.05; k=1.;`,
};

const bakeFS = body => /* glsl */`
uniform float uN; uniform int uMode;
${NOISE_GLSL}
void layer(vec2 uv, out vec3 a, out float h, out float r, out float ao, out float k, out float al){ a=vec3(1.); h=0.; r=.8; ao=1.; k=1.; al=1.; ${body} }
void main(){
  vec3 a; float h,r,ao,k,al; layer(vUv,a,h,r,ao,k,al);
  if(uMode==0){ o=vec4(max(a,0.), al); return; }
  vec3 b; float hx,hy,r2,ao2,k2; float e=1.5/uN;
  layer(vUv+vec2(e,0.),b,hx,r2,ao2,k2,al); layer(vUv+vec2(0.,e),b,hy,r2,ao2,k2,al);
  vec2 g=vec2(hx-h,hy-h)/e*k*.016;
  vec3 n=normalize(vec3(-g,1.));
  o=vec4(n.xy*.5+.5, ao, r);
}`;

export function bakeSurfaces(renderer, size) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const make = () => {
    const rt = new THREE.WebGLArrayRenderTarget(size, size, COUNT, {
      depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, anisotropy: Math.min(6, maxAniso),
    });
    rt.texture.mipmapsAutoUpdate = false;
    return rt;
  };
  const alb = make(), nrm = make();
  for (let i = 0; i < COUNT; i++) {
    const m = fsMaterial(bakeFS(LAYERS[i]), { uN: { value: size }, uMode: { value: 0 } });
    if (i === COUNT - 1) alb.texture.mipmapsAutoUpdate = nrm.texture.mipmapsAutoUpdate = true;
    fsPass(renderer, m, alb, i);
    m.uniforms.uMode.value = 1;
    fsPass(renderer, m, nrm, i);
    m.dispose();
  }
  U.uAlb.value = alb.texture;
  U.uNrm.value = nrm.texture;
}

// Hemisphere sky: deep blue, wispy cirrus, sunlit cumulus. Stored as sqrt(colour).
export function bakeSky(renderer, w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true,
  });
  const m = fsMaterial(/* glsl */`
    uniform vec3 uSunDir;
    ${NOISE_GLSL}
    float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec2 a=i.xy+i.z*vec2(37.,17.);
      float x=mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y); a+=vec2(37.,17.);
      float y=mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y); return mix(x,y,f.z); }
    float f3(vec3 p,int o_){ float s=0.,a=.5; for(int i=0;i<o_;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
    // cumulus density on the direction sphere: flat-ish bases, billowing tops
    float dens(vec3 d, int o_){
      float el=asin(d.y); vec3 q=vec3(d.x,d.y*1.9,d.z)*2.35; float base=f3(q*1.05+vec3(4.3,0.,1.7),3);
      float bil=f3(q*3.1+vec3(1.,2.,8.),o_); float cover=mix(.572,.74,smoothstep(.10,.95,el)); cover+=.10*smoothstep(.13,.02,el);
      return base*.72+bil*.44-cover; }
    void main(){
      float az=(vUv.x-.5)*6.2831853, el=vUv.y*vUv.y*1.5707963; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
      float up=d.y; float sd=max(0.,dot(d,uSunDir));
      vec3 c=mix(vec3(.27,.51,.88),vec3(.060,.215,.58),pow(clamp(up*1.4,0.,1.),.5)); c=mix(vec3(.50,.70,.93),c,smoothstep(-.02,.13,up));
      c+=vec3(.9,.65,.35)*pow(sd,18.)*.35+vec3(1.,.9,.7)*pow(sd,300.)*2.;
      // cirrus streaks
      vec2 cq=d.xz/(d.y+.16); cq=mat2(.8,.6,-.6,.8)*cq; float ci=f3(vec3(cq.x*.55,cq.y*3.2,2.)+f3(vec3(cq*1.2,5.),3)*1.1,5); ci=smoothstep(.50,.86,ci)*smoothstep(.10,.35,up);
      c=mix(c,vec3(.93,.96,1.),ci*.62);
      float dn=dens(d,7); float al=smoothstep(.0,.075,dn);
      if(al>0.){
        vec3 toS=normalize(uSunDir-d*dot(uSunDir,d)); float occ=0.; for(int i=1;i<=5;i++){ occ+=max(0.,dens(normalize(d+toS*float(i)*.032),5)); }
        float lit=exp(-occ*2.7); float thick=smoothstep(0.,.34,dn); float silver=pow(sd,3.)*.5*(1.-thick);
        vec3 shade=mix(vec3(.55,.64,.78),vec3(.42,.49,.62),thick); vec3 cc=mix(shade,vec3(1.18,1.13,1.05),lit)+silver;
        cc=mix(cc,vec3(.72,.82,.93),.45*smoothstep(.20,.0,up)); c=mix(c,cc,al);
      }
      o=vec4(sqrt(clamp(c/1.75,0.,1.)),1.);
    }`, { uSunDir: U.uSunDir });
  fsPass(renderer, m, rt);
  m.dispose();
  U.uSky.value = rt.texture;
}
