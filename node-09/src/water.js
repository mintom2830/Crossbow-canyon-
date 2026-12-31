// Canal surface and the waterfalls spilling from the ring wall.
import { THREE, W } from './core.js';
import { G, LIGHT, Q } from './render.js';

export function makeWater(scene, falls) {
  const c0 = W.canalZ - W.canalHalf, c1 = W.canalZ + W.canalHalf;
  const mat = new THREE.ShaderMaterial({
    defines: { WAVES: Q.sq > 1 ? 11 : 7 }, uniforms: { ...G, uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) } },
    vertexShader: 'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `varying vec3 vP; uniform vec4 uRip[6]; ${LIGHT}
    float h1(float n){ return fract(sin(n*91.7)*4375.5); }
    float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 q=vec4(dot(i,vec2(1.,57.)))+vec4(0.,1.,57.,58.); q=fract(sin(q)*4375.5); return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y); }
    // slope of eleven crossing wave trains, each pushed along by the last; short ones fade out before they alias
    vec2 waves(vec2 p,float t,float px){ vec2 d=vec2(0.); float a=1.,f=1.05,sp=.85,an=.6; for(int i=0;i<WAVES;i++){ vec2 D=vec2(sin(an),cos(an)); float x=dot(D,p)*f+t*sp, w=exp(sin(x)-1.)*cos(x)*a*(1.-smoothstep(.6,2.2,px*f)); d+=D*w*f; p-=D*w*.10; an+=2.399; f*=1.31; sp*=1.12; a*=.76; } return d; }
    void main(){ vec2 u=vP.xz; float t=uTime, gust=vn(u*.13+vec2(t*.11,t*.05)); vec2 fw=fwidth(u); vec2 s=waves(u,t,max(fw.x,fw.y))*(.020+.045*gust);
      for(int i=0;i<6;i++){ vec2 d=u-uRip[i].xy; float l=length(d), g=t-uRip[i].z; if(g<2.5){ float w=sin((l-g*4.)*5.)*exp(-pow(l-g*4.,2.)*.8)*exp(-g*1.4); s+=d/max(l,.1)*w*.7*uRip[i].w; } }
      vec3 n=normalize(vec3(s.x,1.,s.y)), V=normalize(uCam-vP), R=reflect(-V,n); R.y=abs(R.y); float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.);
      float wz=R.z>0.?${c1.toFixed(1)}:${c0.toFixed(1)}; float tt=(wz+sign(R.z)*3.5-vP.z)/(abs(R.z)<1e-3?1e-3:R.z); vec3 hp=vP+R*tt; float cell=floor(hp.x/8.1+(R.z>0.?0.:.4)); float top=9.+5.*h1(cell+(R.z>0.?0.:50.)); vec3 paint=mix(vec3(.80,.62,.36),vec3(.62,.24,.17),step(.6,h1(cell*3.1))); float win=step(.62,fract(hp.x/2.9))*step(.45,fract(hp.y/3.15)); vec3 bc=mix(paint,vec3(.04),win*.85*exp(-length(uCam-vP)*.03)); if(hp.y<.2) bc=vec3(.42,.38,.31); bc*=giE(vec3(hp.x,clamp(hp.y,.5,20.),vP.z),vec3(0.,0.,-sign(R.z)))+(R.z>0.?vec3(.9,.8,.62):vec3(0.)); vec3 sk=skyCol(R,2.); vec3 refl=mix(bc,sk,smoothstep(-.6,.6,hp.y-top));
      float sh=shadow(vP+n*.02,vec3(0.,1.,0.)); vec3 E=giE(vP,vec3(0.,1.,0.)); vec3 deep=mix(vec3(.012,.052,.046),vec3(.034,.105,.082),clamp(.5+s.x*3.+s.y*3.,0.,1.)); float edge=min(vP.z-${c0.toFixed(1)},${c1.toFixed(1)}-vP.z); deep=mix(deep*1.3+vec3(.030,.034,.018),deep,smoothstep(0.,1.4,edge));
      vec3 col=deep*(E+uSunC*.36*sh)*(1.-fr)+refl*fr; vec3 H=normalize(V+uSun); col+=uSunC*sh*pow(max(dot(n,H),0.),420.)*9.; float foam=smoothstep(.55,.8,vn(u*7.+s*9.+t*.25)*.6+vn(u*19.-t*.3)*.4)*smoothstep(.30,.0,edge); col=mix(col,vec3(.8,.86,.84)*(E+uSunC*sh*.5),foam*.35); gl_FragColor=vec4(fog(col,vP),1.+fr*(1.-foam)); }`,
  });
  const g = new THREE.PlaneGeometry(170, W.canalHalf * 2); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.set(0, W.waterY, W.canalZ); m.frustumCulled = false; scene.add(m);
  // falls: a sheet that arcs off the lip, animated by scrolling streak noise
  const fm = new THREE.ShaderMaterial({
    uniforms: { ...G }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vP; uniform float uTime; void main(){ vUv=uv; vec3 p=position; p.x+=sin(uTime*3.+p.y*.8)*.05*(1.-uv.y)+sin(uTime*7.+p.y*2.3)*.03*(1.-uv.y); vP=(modelMatrix*vec4(p,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform highp sampler2DArray tAlb; ${LIGHT} void main(){ float d=1.-vUv.y, v=vUv.y*3.2*(.55+.45*vUv.y)+uTime*.95; float a=texture(tAlb,vec3(vUv.x*.55,v*.10,0.)).a,b=texture(tAlb,vec3(vUv.x*1.9+.3,v*.17,14.)).a,c=texture(tAlb,vec3(vUv.x*3.7,v*.36,0.)).a; float s=a*.55+b*.35+c*.45; float e=smoothstep(0.,.16,vUv.x)*smoothstep(1.,.84,vUv.x); float al=smoothstep(.30+.18*d,.78,s*e+.12*(1.-d))*(.94-.25*d); vec3 col=vec3(.80,.88,.90)*(giE(vP,vec3(0.,.6,0.))*1.05+uSunC*.55*shadow(vP,uSun)); gl_FragColor=vec4(fog(col*(.75+.45*s),vP),al); }`,
  });
  for (const f of falls) {
    const base = Math.abs(f.z - W.canalZ) < 7 ? W.waterY : 0.6, H = f.y - base; for (const [off, w] of [[0, f.w], [0.22, f.w * 0.7]]) {
      const pg = new THREE.PlaneGeometry(w, H, 4, 18), P = pg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), d = Math.max(0, (H / 2 - y) / H); P.setXYZ(i, P.getX(i) * (1 + d * 0.35), y + base + H / 2, 0.7 + off + Math.sqrt(d) * 0.75); }
      pg.computeBoundingSphere(); const q = new THREE.Mesh(pg, fm); q.position.set(f.x, 0, f.z); q.rotation.y = f.yaw; q.renderOrder = 5; scene.add(q);
    }
  }
  return { ripple(x, z, k = 1) { const u = mat.uniforms.uRip.value; u.unshift(u.pop()); u[0].set(x, z, G.uTime.value, k); } };
}
