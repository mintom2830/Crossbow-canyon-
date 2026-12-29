// Picture pipeline: HDR scene, soft bloom, filmic curve, gentle grade and vignette.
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
  const out = mk(`varying vec2 v; uniform sampler2D t,b; uniform float uTime,vig,kick,fade; uniform vec3 tintc;
    vec3 curve(vec3 x){ x*=.92; vec3 a=x*(2.51*x+.03), c=x*(2.43*x+.59)+.14; return clamp(a/c,0.,1.); }
    void main(){ vec2 d=v-.5; float r=dot(d,d); vec3 c; if(kick>.002){ vec2 o=d*r*kick; c=vec3(texture2D(t,v-o).r,texture2D(t,v).g,texture2D(t,v+o).b); } else c=texture2D(t,v).rgb; c+=texture2D(b,v).rgb*.2; c*=1.-vig*smoothstep(.12,.62,r); 
      vec3 k=curve(c*.78); float l=dot(k,vec3(.2126,.7152,.0722)); k=mix(vec3(l),k,1.06); k=mix(k,k*k*(3.-2.*k),.16); k+=tintc*r*.5; k=mix(k,vec3(1.),fade); k=pow(max(k,0.),vec3(1./2.2)); float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); gl_FragColor=vec4(k+(n-.5)/255.,1.); }`, { t: { value: null }, b: { value: null }, uTime: U.uTime, vig: { value: 0.42 }, kick: { value: 0 }, fade: { value: 0 }, tintc: { value: new T.Color(0, 0, 0) } });
  const pass = (m, to) => { tri.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
  let w = 0, h = 0; const P = { out: out.uniforms, main, bloom: q.bloom,
    size(W, H) { w = W; h = H; main.setSize(W, H); let a = W, b = H; for (const l of lv) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); l.setSize(a, b); } },
    render(scene, camera) {
      renderer.setRenderTarget(main); renderer.render(scene, camera); const n = P.bloom, ac = renderer.autoClear;
      if (n) { let s = main; for (let i = 0; i < n; i++) { down.uniforms.t.value = s.texture; down.uniforms.px.value.set(1 / s.width, 1 / s.height); down.uniforms.first.value = i ? 0 : 1; pass(down, lv[i]); s = lv[i]; } renderer.autoClear = false; for (let i = n - 1; i > 0; i--) { upm.uniforms.t.value = lv[i].texture; upm.uniforms.px.value.set(1 / lv[i].width, 1 / lv[i].height); pass(upm, lv[i - 1]); } renderer.autoClear = ac; }
      out.uniforms.t.value = main.texture; out.uniforms.b.value = n ? lv[0].texture : null; pass(out, null);
    } };
  return P;
}
/** a small light studio for reflections */
export function studioEnv(renderer) {
  const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 v=normalize(p); vec3 c=mix(vec3(.42,.5,.36),vec3(.62,.8,1.),smoothstep(-.1,.5,v.y)); c+=vec3(6.,5.4,4.4)*smoothstep(.93,.97,dot(v,normalize(vec3(-.62,.66,-.3)))); c+=vec3(1.2)*smoothstep(.85,.95,dot(v,normalize(vec3(.7,.5,.6)))); gl_FragColor=vec4(c,1.); }' });
  s.add(new T.Mesh(g, m)); const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
}
