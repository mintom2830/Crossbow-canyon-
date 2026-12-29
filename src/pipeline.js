// Picture pipeline: HDR scene, soft bloom, filmic curve, gentle grade and vignette, then a sharp fit to the screen.
import * as T from 'three';
import { U } from './mats.js';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function makePipeline(renderer, q) {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(); tri.frustumCulled = false; sc.add(tri);
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
  const main = rt({ depthBuffer: true, samples: q.msaa }), lv = Array.from({ length: 5 }, () => rt());
  const mk = (f, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  const down = mk(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.95,2.1,l); } return c; } void main(){ vec3 c=s(vec2(0.))*4.; c+=s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)); gl_FragColor=vec4(c/8.,1.); }`, { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
  const upm = mk(`varying vec2 v; uniform sampler2D t; uniform vec2 px; vec3 s(vec2 o){ return texture2D(t,v+o*px).rgb; } void main(){ vec3 c=(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*2.+s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)); gl_FragColor=vec4(c/12.,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } }); upm.blending = T.AdditiveBlending; upm.transparent = true;
  const out = mk(`varying vec2 v; uniform sampler2D t,b; uniform float uTime,vig,kick,fade; uniform vec3 tintc; uniform vec4 wash;
    vec3 curve(vec3 x){ x*=.92; vec3 a=x*(2.51*x+.03), c=x*(2.43*x+.59)+.14; return clamp(a/c,0.,1.); }
    void main(){ vec2 d=v-.5; float r=dot(d,d); vec3 c; if(kick>.002){ vec2 o=d*r*kick; c=vec3(texture2D(t,v-o).r,texture2D(t,v).g,texture2D(t,v+o).b); } else c=texture2D(t,v).rgb; c+=texture2D(b,v).rgb*.2; c*=1.-vig*smoothstep(.12,.62,r); 
      vec3 k=curve(c*.78); float l=dot(k,vec3(.2126,.7152,.0722)); k=mix(vec3(l),k,1.06); k=mix(k,k*k*(3.-2.*k),.16); k+=tintc*r*.5; if(wash.a>0.) k=mix(k,k*(wash.rgb*1.1+.35)+wash.rgb*(.05+r*.22),wash.a); k=mix(k,vec3(1.),fade); k=pow(max(k,0.),vec3(1./2.2)); float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); gl_FragColor=vec4(k+(n-.5)/255.,1.); }`, { t: { value: null }, b: { value: null }, uTime: U.uTime, vig: { value: 0.42 }, kick: { value: 0 }, fade: { value: 0 }, tintc: { value: new T.Color(0, 0, 0) }, wash: { value: new T.Vector4(1, 1, 1, 0) } });
  // Fits the finished picture to the canvas. Smaller picture: edge-following upscale (after AMD FSR 1) plus a little sharpening. Same size: contrast-adaptive sharpening only.
  const ldr = rt({ type: T.UnsignedByteType }), fit = mk(`varying vec2 v; uniform sampler2D t; uniform vec2 rs; uniform float up;
    vec3 F(ivec2 p){ return texelFetch(t,clamp(p,ivec2(0),ivec2(rs)-1),0).rgb; } float L(vec3 c){ return c.g+.5*(c.r+c.b); }
    void E(inout vec2 d, inout float l, float w, float a, float b, float c, float e, float g){ float x=e-b, y=g-a; d+=vec2(x,y)*w; float q=clamp(abs(x)/max(max(abs(e-c),abs(c-b)),1e-4),0.,1.); l+=q*q*w; q=clamp(abs(y)/max(max(abs(g-c),abs(c-a)),1e-4),0.,1.); l+=q*q*w; }
    void A(inout vec3 s, inout float ws, vec2 o, vec2 d, vec2 l2, float lob, float clp, vec3 c){ vec2 q=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*l2; float r=min(dot(q,q),clp), b=.4*r-1., a=lob*r-1.; b*=b; a*=a; b=1.5625*b-.5625; float w=b*a; s+=c*w; ws+=w; }
    void main(){ vec3 r; if(up>.5){ vec2 pp=v*rs-.5, fp=floor(pp); pp-=fp; ivec2 p=ivec2(fp);
        vec3 b=F(p+ivec2(0,-1)),c=F(p+ivec2(1,-1)),e=F(p+ivec2(-1,0)),f=F(p),g=F(p+ivec2(1,0)),h=F(p+ivec2(2,0)),i=F(p+ivec2(-1,1)),j=F(p+ivec2(0,1)),k=F(p+ivec2(1,1)),l=F(p+ivec2(2,1)),n=F(p+ivec2(0,2)),o=F(p+ivec2(1,2));
        float bL=L(b),cL=L(c),eL=L(e),fL=L(f),gL=L(g),hL=L(h),iL=L(i),jL=L(j),kL=L(k),lL=L(l),nL=L(n),oL=L(o); vec2 d=vec2(0.); float len=0.;
        E(d,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL); E(d,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL); E(d,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL); E(d,len,pp.x*pp.y,gL,jL,kL,lL,oL);
        float dr=dot(d,d); d=dr<3e-5?vec2(1.,0.):d*inversesqrt(dr); len=len*.5; len*=len; float st=1./max(abs(d.x),abs(d.y)); vec2 l2=vec2(1.+(st-1.)*len,1.-.5*len); float lob=.5-.29*len, clp=1./lob;
        vec3 mn=min(min(f,g),min(j,k)), mx=max(max(f,g),max(j,k)), s=vec3(0.); float w=0.;
        A(s,w,vec2(0.,-1.)-pp,d,l2,lob,clp,b); A(s,w,vec2(1.,-1.)-pp,d,l2,lob,clp,c); A(s,w,vec2(-1.,1.)-pp,d,l2,lob,clp,i); A(s,w,vec2(0.,1.)-pp,d,l2,lob,clp,j); A(s,w,-pp,d,l2,lob,clp,f); A(s,w,vec2(-1.,0.)-pp,d,l2,lob,clp,e);
        A(s,w,vec2(1.,1.)-pp,d,l2,lob,clp,k); A(s,w,vec2(2.,1.)-pp,d,l2,lob,clp,l); A(s,w,vec2(2.,0.)-pp,d,l2,lob,clp,h); A(s,w,vec2(1.,0.)-pp,d,l2,lob,clp,g); A(s,w,vec2(1.,2.)-pp,d,l2,lob,clp,o); A(s,w,vec2(0.,2.)-pp,d,l2,lob,clp,n);
        r=clamp(s/w,mn,mx); vec2 q=1./rs; vec3 m=(texture2D(t,v+vec2(q.x,0.)).rgb+texture2D(t,v-vec2(q.x,0.)).rgb+texture2D(t,v+vec2(0.,q.y)).rgb+texture2D(t,v-vec2(0.,q.y)).rgb)*.25; r=clamp(r+(r-m)*.45,mn-.035,mx+.035);
      } else { ivec2 p=ivec2(gl_FragCoord.xy); vec3 a=F(p+ivec2(0,1)),b=F(p-ivec2(1,0)),c=F(p),d=F(p+ivec2(1,0)),e=F(p-ivec2(0,1)), mn=min(c,min(min(a,b),min(d,e))), mx=max(c,max(max(a,b),max(d,e))), w=-sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))/6.6; r=(c+(a+b+d+e)*w)/(1.+4.*w); }
      gl_FragColor=vec4(clamp(r,0.,1.),1.); }`, { t: { value: null }, rs: { value: new T.Vector2() }, up: { value: 0 } });
  const pass = (m, to) => { tri.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
  let w = 0, h = 0; const P = { out: out.uniforms, main, bloom: q.bloom,
    /** W, H: the 3D picture; CW, CH: the canvas */
    size(W, H, CW = W, CH = H) { w = W; h = H; main.setSize(W, H); ldr.setSize(W, H); fit.uniforms.rs.value.set(W, H); fit.uniforms.up.value = CW > W || CH > H ? 1 : 0; let a = W, b = H; for (const l of lv) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); l.setSize(a, b); } },
    render(scene, camera) {
      renderer.setRenderTarget(main); renderer.render(scene, camera); const n = P.bloom, ac = renderer.autoClear;
      if (n) { let s = main; for (let i = 0; i < n; i++) { down.uniforms.t.value = s.texture; down.uniforms.px.value.set(1 / s.width, 1 / s.height); down.uniforms.first.value = i ? 0 : 1; pass(down, lv[i]); s = lv[i]; } renderer.autoClear = false; for (let i = n - 1; i > 0; i--) { upm.uniforms.t.value = lv[i].texture; upm.uniforms.px.value.set(1 / lv[i].width, 1 / lv[i].height); pass(upm, lv[i - 1]); } renderer.autoClear = ac; }
      out.uniforms.t.value = main.texture; out.uniforms.b.value = n ? lv[0].texture : null; pass(out, ldr); fit.uniforms.t.value = ldr.texture; pass(fit, null);
    } };
  return P;
}
/** a small light studio for reflections */
export function studioEnv(renderer) {
  const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 v=normalize(p); vec3 c=mix(vec3(.42,.5,.36),vec3(.62,.8,1.),smoothstep(-.1,.5,v.y)); c+=vec3(6.,5.4,4.4)*smoothstep(.93,.97,dot(v,normalize(vec3(-.62,.66,-.3)))); c+=vec3(1.2)*smoothstep(.85,.95,dot(v,normalize(vec3(.7,.5,.6)))); gl_FragColor=vec4(c,1.); }' });
  s.add(new T.Mesh(g, m)); const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
}
