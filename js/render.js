// Frame pipeline: sun shadows (2 cascades), planar reflection, HDR scene with depth in
// alpha, bloom, then per-pixel motion blur + grade in one final pass.
import * as THREE from 'three';
import { U, SUN, fsMaterial, fsPass, makeRT, clamp } from './core.js';

const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);

export class Pipeline {
  constructor(renderer, scene, q) {
    this.r = renderer; this.scene = scene; this.q = q;
    this.sh = [this.shadowRT(q.shadow), this.shadowRT(q.shadowFar)];
    U.uSh0.value = this.sh[0].depthTexture; U.uSh1.value = this.sh[1].depthTexture;
    this.shCam = [0, 1].map(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400));
    this.farAt = new THREE.Vector3(1e9, 0, 0); this.farAge = 9;
    this.mirror = new THREE.PerspectiveCamera();
    // a small live cube map around the player, one face a frame, for paint, chrome and glass
    this.cube = new THREE.CubeCamera(.6, 900, new THREE.WebGLCubeRenderTarget(q.env || 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
    this.cube.coordinateSystem = renderer.coordinateSystem; this.cube.updateCoordinateSystem(); this.face = 0; this.beat = 0;
    this.prevVP = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.hasPrev = false;
    this.blurU = {
      tS: { value: null }, tB: { value: null }, uInvP: { value: new THREE.Matrix4() }, uCamM: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uAmt: { value: 1 }, uAsp: { value: 1 },
      uTime: U.uTime, uFlash: { value: 0 }, uDes: { value: 0 }, uHurt: { value: 0 }, uFocus: { value: 0 },
      tO: { value: null }, uPx: { value: new THREE.Vector2() }, uCrisp: { value: .8 }, uAoK: { value: 0 }, uGrade: { value: new THREE.Vector4(.66, .96, .04, .07) }, uCast: { value: new THREE.Vector3(1, 1, 1) },
    };
    this.final = fsMaterial(/* glsl */`
      uniform sampler2D tS, tB, tO; uniform vec4 uGrade; uniform vec3 uCast; uniform vec2 uPx; uniform float uAoK, uCrisp; uniform mat4 uInvP, uCamM, uPrev; uniform float uAmt, uAsp, uTime, uFlash, uDes, uHurt, uFocus;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      // filmic shoulder on the luminance, with only part of the per-channel bleaching: keeps plaster from turning neon
      vec3 film(vec3 x){ float l=max(dot(x,vec3(.2126,.7152,.0722)),1e-4); vec3 a=aces(x); float t=aces(vec3(l)).r; vec3 b=x*(t/l); b=min(b,vec3(1.)+(b-1.)*.0); return mix(a,b,.35); }
      float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 sq(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
      // The scene is painted smaller than the screen. Enlarging it alone would look soft, so each pixel is pushed away from its
      // neighbours: a lot where the picture is flat, little where an edge is already strong, and never past what surrounds it.
      vec3 crisp(vec3 c){ vec3 e=sq(c), a=sq(texture(tS,vUv+vec2(uPx.x,0.)).rgb), b=sq(texture(tS,vUv-vec2(uPx.x,0.)).rgb), d=sq(texture(tS,vUv+vec2(0.,uPx.y)).rgb), f=sq(texture(tS,vUv-vec2(0.,uPx.y)).rgb);
        vec3 mn=min(e,min(min(a,b),min(d,f))), mx=max(e,max(max(a,b),max(d,f))); vec3 k=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.)); float w=-max(k.g,(k.r+k.b)*.5)*uCrisp*.2;
        vec3 q=(e+(a+b+d+f)*w)/(1.+4.*w); vec3 pad=(mx-mn)*.10; q=clamp(q,max(mn-pad,0.),min(mx+pad,.985)); return q/(1.-max(q.r,max(q.g,q.b))); }
      void main(){
        vec4 c0=texture(tS,vUv); vec3 col=uCrisp>0.?crisp(c0.rgb):c0.rgb;
        if(c0.a>0. && uAmt>0.){
          float z=min(c0.a,900.); vec4 v=uInvP*vec4(vUv*2.-1.,1.,1.); vec3 vp=v.xyz/v.w; vp*=z/-vp.z; vec4 w=uCamM*vec4(vp,1.); vec4 q=uPrev*w; vec2 pu=q.xy/max(q.w,1e-3)*.5+.5;
          vec2 rim=(vUv-vec2(.5,.45))*vec2(uAsp*.62,1.); vec2 vel=(vUv-pu)*uAmt*smoothstep(.10,.75,length(rim)); float l=length(vel*vec2(uAsp,1.)); float mx=.050; if(l>mx) vel*=mx/l;
          if(l>.0024){ float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec3 s=c0.rgb; float n=1.;
            for(int i=0;i<BL;i++){ float t=(float(i)+.5+j)/float(BL)-.5; vec4 k=texture(tS,vUv+vel*t); float ok=step(0.,k.a); s+=k.rgb*ok; n+=ok; } col=s/n; }
        }
        if(uAoK>0.&&c0.a<880.){ float oc=texture(tO,vUv).r; col*=mix(1.,oc,uAoK*smoothstep(260.,60.,abs(c0.a))); }
        col+=texture(tB,vUv).rgb*uGrade.w;
        vec2 p=(vUv-.5)*vec2(uAsp,1.); float vg=1.-dot(p,p)*.34; col*=vg*uCast;
        col=film(col*uGrade.x);
        float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,uGrade.y-uDes*.75); col=mix(col,col*col*(3.-2.*col),uGrade.z);
        col=pow(max(col,0.),vec3(1./2.2)); col+=uFlash*vec3(1.,.93,.82); col=mix(col,col*vec3(1.1,.45,.4),uHurt*smoothstep(.25,.9,length(vUv-.5)*1.5));
        col+=(hs(gl_FragCoord.xy+fract(uTime)*91.)-.5)/160.; o=vec4(col,1.);
      }`, this.blurU, { BL: q.blur });
    const du = { t: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } };
    this.down = fsMaterial(/* glsl */`uniform sampler2D t; uniform vec2 uPx; uniform float uFirst;
      vec3 s(vec2 d){ vec3 c=texture(t,vUv+d*uPx).rgb; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.1,3.2,l); c=min(c,vec3(24.)); } return c; }
      void main(){ o=vec4((s(vec2(0.))*4.+s(vec2(1.))+s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))/8.,1.); }`, du);
    this.up = fsMaterial(/* glsl */`uniform sampler2D t; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ c+=texture(t,vUv+vec2(x,y)*uPx).rgb*float((2-abs(x))*(2-abs(y))); } o=vec4(c/16.,1.); }`, { t: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true; this.aoSetup();
  }
  // Corners, eaves and people's feet collect shadow: measured from the depth in the picture itself.
  aoSetup() {
    const u = this.aoU = { t: { value: null }, uInvP: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() } };
    this.aoM = fsMaterial(/* glsl */`uniform sampler2D t; uniform mat4 uInvP, uP;
      float zd(vec2 u){ return min(abs(textureLod(t,u,0.).a),900.); } vec3 vp(vec2 u, float z){ vec4 v=uInvP*vec4(u*2.-1.,1.,1.); vec3 r=v.xyz/v.w; return r*(z/-r.z); }
      void main(){ vec2 px=1./vec2(textureSize(t,0)); float z=zd(vUv); if(z>220.){ o=vec4(1.); return; } vec3 p=vp(vUv,z);
        vec3 a=vp(vUv+vec2(px.x,0.),zd(vUv+vec2(px.x,0.)))-p, b=p-vp(vUv-vec2(px.x,0.),zd(vUv-vec2(px.x,0.))), c=vp(vUv+vec2(0.,px.y),zd(vUv+vec2(0.,px.y)))-p, d=p-vp(vUv-vec2(0.,px.y),zd(vUv-vec2(0.,px.y)));
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float R=clamp(.45+z*.022,.5,2.2); float rad=min(R*uP[1][1]*.5/z,.22); float asp=px.y/px.x;
        float j=fract(52.9829189*fract(dot(floor(mod(gl_FragCoord.xy,4.)),vec2(.06711056,.00583715))+.37*floor(mod(gl_FragCoord.x,4.)))); float s=0.;
        for(int i=0;i<AON;i++){ float f=(float(i)+.5+j*.5)/float(AON), g=(float(i)*2.39996+j*6.2832); vec2 u=vUv+vec2(cos(g)/asp,sin(g))*rad*f; vec3 q=vp(u,zd(u))-p; float l=length(q); s+=max(0.,dot(n,q)/max(l,1e-3)-.10-.002*z)*smoothstep(R*1.6,R*.35,l); }
        o=vec4(pow(clamp(1.-s*2.1/float(AON),0.,1.),1.35)); }`, u, { AON: this.q.ao || 8 });
    this.aoB = fsMaterial('uniform sampler2D t; void main(){ vec2 px=1./vec2(textureSize(t,0)); float s=0.; for(int x=0;x<4;x++)for(int y=0;y<4;y++) s+=texture(t,vUv+(vec2(x,y)-1.5)*px).r; o=vec4(s/16.); }', { t: { value: null } });
  }
  // graphics settings can change while the game runs
  shadowSize(a, b) { if (this.sh[0].width === a && this.sh[1].width === b) return; for (const s of this.sh) { s.depthTexture?.dispose(); s.dispose(); } this.q.shadow = a; this.q.shadowFar = b; this.sh = [this.shadowRT(a), this.shadowRT(b)]; U.uSh0.value = this.sh[0].depthTexture; U.uSh1.value = this.sh[1].depthTexture; this.farAge = 9; this.farAt.set(1e9, 0, 0); }
  shadowRT(n) {
    const rt = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; rt.depthTexture = d;
    return rt;
  }
  resize(w, h) {
    this.w = w; this.h = h;
    for (const t of [this.main, this.refl, this.ao0, this.ao1, ...(this.mips || [])]) t?.dispose();
    const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1); [this.ao0, this.ao1] = [0, 1].map(() => makeRT(hw, hh, { type: THREE.UnsignedByteType }));
    this.main = makeRT(w, h, { depthBuffer: true, samples: this.q.msaa }); this.blurU.uPx.value.set(1 / w, 1 / h);
    const k = this.q.refl; this.refl = makeRT(Math.max(64, Math.round(w * k)), Math.max(64, Math.round(h * k)), { depthBuffer: true });
    this.mips = []; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(makeRT(a, b)); }
    this.hasPrev = false;
  }
  swap(kind) { this.scene.traverse(o => { const m = o.userData.mats; if (m) o.material = m[kind]; }); }
  // City blocks beyond `a` metres lose their tiny triangles, beyond `b` all but the large ones, beyond `c` everything but walls and roofs.
  detail(at, a, b, c = 1e9) { for (const o of this.scene.children) { const n = o.geometry?.userData.lod; if (n) { const d = Math.hypot(o.position.x - at.x, o.position.z - at.z) - 34; o.geometry.setDrawRange(0, n[d > c ? 3 : d > b ? 2 : d > a ? 1 : 0]); } } }
  show(water, fx) { this.scene.traverse(o => { if (o.userData.water) o.visible = water; else if (o.userData.fx) o.visible = fx; else if (o.userData.sky) o.visible = fx || !water && fx === null; }); }
  shadows(focus, dt, dirty) {
    const r = this.r, cr = this.crowd, lite = this.q.lite || 0; this.swap('depth'); this.show(false, false);
    const doCam = (i, c, ext, n) => {
      const cam = this.shCam[i], up = new THREE.Vector3(0, 1, 0); cam.left = cam.bottom = -ext; cam.right = cam.top = ext; cam.near = 1; cam.far = 260; cam.updateProjectionMatrix();
      cam.position.copy(c).addScaledVector(U.uSunDir.value, 130); cam.up.copy(up); cam.lookAt(c); cam.updateMatrixWorld();
      // snap to whole texels so edges never crawl
      const t = 2 * ext / n, m = cam.matrixWorldInverse, o = new THREE.Vector3().applyMatrix4(m), rx = (Math.round(o.x / t) * t - o.x), ry = (Math.round(o.y / t) * t - o.y);
      cam.position.add(new THREE.Vector3(-rx, -ry, 0).applyQuaternion(cam.quaternion)); cam.updateMatrixWorld();
      cr?.show(i ? 'none' : 'all'); (i ? U.uShM1 : U.uShM0).value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      this.detail(c, -99, i || lite > 1 ? -99 : 999, i ? -99 : 1e9); r.setRenderTarget(this.sh[i]); r.clear(); r.render(this.scene, cam);
    };
    doCam(0, focus.near, 34, this.q.shadow);
    this.farAge += dt;
    if (dirty || this.farAt.distanceTo(focus.far) > 14 || this.farAge > 1.2) { this.farAt.copy(focus.far); this.farAge = 0; doCam(1, focus.far, 175, this.q.shadowFar); }
  }
  // Draws the next side of the cube map. The world must already wear its cheap materials.
  mirrorBall(at, hide) {
    // Two cubes take turns: one is read by every shiny surface while the other is being painted.
    const { cube, r } = this, rt = this.balls || (this.balls = [cube.renderTarget, cube.renderTarget.clone()]), to = rt[this.turn = this.turn || 0], was = hide.visible; hide.visible = false; this.show(false, null);
    if (this.face === 0) cube.position.copy(at); cube.updateMatrixWorld(true);
    to.texture.generateMipmaps = this.face === 5; r.setRenderTarget(to, this.face); r.clear(); r.render(this.scene, cube.children[this.face]);
    hide.visible = was; if (++this.face > 5) { this.face = 0; this.turn ^= 1; U.uEnv.value = to.texture; U.uEnvOn.value = 1; }
  }
  render(cam, water, opts) {
    const r = this.r, sc = this.scene; r.autoClear = false;
    cam.updateMatrixWorld();
    this.shadows(opts.focus, opts.dt, opts.dirty);
    // mirror world
    const mc = this.mirror, fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    mc.position.copy(cam.position); mc.position.y *= -1; fwd.y *= -1; up.y *= -1; mc.up.copy(up); mc.lookAt(mc.position.clone().add(fwd));
    mc.projectionMatrix.copy(cam.projectionMatrix); mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mc.updateMatrixWorld();
    const wu = water.u; wu.uReflM.value.copy(bias).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    const fine = this.q.fine || 0, lite = this.q.lite || 0; this.detail(cam.position, -99, fine > 1 ? 20 : -99, fine > 2 ? 200 : fine > 1 ? 90 : fine && !lite ? 34 : 6); // the canal's ripples hide the rest
    if (cam.position.y > 0.05) { this.swap('low'); this.show(false, true); this.crowd?.show('all'); r.setRenderTarget(this.refl); r.clear(); r.render(sc, mc); }
    else this.swap('low');
    this.crowd?.show('none'); if (opts.ball && this.beat++ % (this.q.envEvery || 1) === 0) this.mirrorBall(opts.ball, opts.hide);
    wu.uRefl.value = this.refl.texture; wu.uCam.value.copy(cam.position);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); wu.uYaw.value = Math.atan2(f.x, -f.z);
    // beauty
    this.detail(cam.position, [[10, 26, 60, 110], [6, 14, 34, 70], [0, 6, 16, 40], [-20, -10, 6, 20]][lite][fine], [[58, 92, 150, 240], [44, 66, 110, 170], [32, 44, 74, 120], [20, 30, 50, 80]][lite][fine], [240, 320, 1e9, 1e9][fine] - lite * 50);
    this.swap(this.q.plain ? 'low' : 'main'); this.show(true, true); this.crowd?.show('main'); r.setRenderTarget(this.main); r.clear(); r.render(sc, cam);
    this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
    if (this.q.ao && !this.q.noAo) { const u = this.aoU; u.t.value = this.main.texture; u.uInvP.value.copy(cam.projectionMatrixInverse); u.uP.value.copy(cam.projectionMatrix); fsPass(r, this.aoM, this.ao0); this.aoB.uniforms.t.value = this.ao0.texture; fsPass(r, this.aoB, this.ao1); }
    this.blurU.uAoK.value = this.q.ao && !this.q.noAo ? .85 : 0; this.blurU.tO.value = this.ao1.texture;
    // bloom
    let src = this.main; const d = this.down.uniforms, u = this.up.uniforms;
    this.mips.forEach((m, i) => { d.t.value = src.texture; d.uPx.value.set(1 / src.width, 1 / src.height); d.uFirst.value = i ? 0 : 1; fsPass(r, this.down, m); src = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { u.t.value = this.mips[i].texture; u.uPx.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); fsPass(r, this.up, this.mips[i - 1]); }
    // final
    const b = this.blurU; this.vp.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    b.tS.value = this.main.texture; b.tB.value = this.mips[0].texture; b.uInvP.value.copy(cam.projectionMatrixInverse); b.uCamM.value.copy(cam.matrixWorld);
    b.uPrev.value.copy(this.hasPrev && !opts.cut ? this.prevVP : this.vp); b.uAsp.value = this.w / this.h;
    b.uAmt.value = opts.blur * clamp((1 / 38) / Math.max(opts.dt, 1 / 240), .2, 4);
    this.prevVP.copy(this.vp); this.hasPrev = true;
    fsPass(r, this.final, null);
  }
}

export function makeSky(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(880, 40, 20), new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: { uSky: U.uSky, uSunDir: U.uSunDir, uTime: U.uTime, uSkyK: U.uSkyK, uSunC: U.uSunC, uHazeC: U.uHazeC, uSkyA: U.uSkyA, uSkyB: U.uSkyB, uAurora: U.uAurora, uStorm: U.uStorm, uNight: U.uNight },
    vertexShader: 'out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=p.xyww; }',
    // The photograph drifts with the wind: two copies slide along and fade into each other, so clouds travel without ever tearing.
    fragmentShader: /* glsl */`precision highp float; in vec3 vD; out vec4 o; uniform sampler2D uSky; uniform vec3 uSunDir, uSunC; uniform vec4 uHazeC, uSkyB; uniform vec3 uSkyA; uniform float uTime, uSkyK, uAurora, uStorm, uNight;
      vec3 sk(vec3 d, float s){ vec3 q=normalize(vec3(d.x+s*d.y,d.y,d.z+s*.45*d.y)); float el=asin(clamp(q.y,-1.,1.))/1.5707963; vec2 g=vec2(atan(q.x,-q.z)/6.2831853+.5,sqrt(clamp(el,0.,1.))); return textureLod(uSky,g,0.).rgb; }
      void main(){ vec3 d=normalize(vD); float t=uTime/70., a=fract(t), b=fract(t+.5); vec3 c=mix(sk(d,(a-.5)*.30),sk(d,(b-.5)*.30),abs(a*2.-1.)); c=c*c*1.75; float hi=max(c.r,max(c.g,c.b)), wh=min(c.r,min(c.g,c.b))/max(hi,1e-3); vec3 cl=mix(uSkyB.rgb,uSkyA,pow(clamp(d.y,0.,1.),.52)); c=mix(c,mix(cl,c*1.12,smoothstep(.58,.92,wh)*.85),uSkyB.w); if(uStorm>0.){ float l=dot(c,vec3(.3,.59,.11)); c=mix(c,mix(vec3(.44,.50,.58),vec3(.030,.036,.050),uNight)*(.62+.85*l/(l+.6)),uStorm); } c*=uSkyK;
        if(uAurora>0.&&d.y>.02){ // northern lights: rays standing on folded curtains, green at the hem and violet above
          vec3 au=vec3(0.); vec2 g=d.xz/(d.y+.16); for(int i=0;i<3;i++){ float f=float(i), y0=1.35+f*1.15; vec2 p=g*vec2(.55,1.)+vec2(uTime*.012*(1.+f),f*3.1); float fold=.55*sin(p.x*1.7+uTime*.05+f*2.)+.30*sin(p.x*3.9-uTime*.08+f)+.12*sin(p.x*9.+uTime*.13);
            float q=abs(g.y)-y0-fold, hem=smoothstep(-.10,.02,q)*exp(-max(q,0.)*(1.5-.25*f)); float ray=.55+.45*sin(p.x*23.+2.*sin(p.x*7.+uTime*.2)+uTime*.35)*sin(p.x*11.-uTime*.11); au+=mix(vec3(.07,.95,.42),vec3(.42,.16,.85),smoothstep(.15,1.5,q+f*.2))*hem*ray*(.55-.10*f)*(.6+.4*sin(p.x*.8+uTime*.07+f*1.7)); }
          c+=au*uAurora*smoothstep(.02,.20,d.y); }
        c=mix(c,uHazeC.rgb*1.05,smoothstep(.16,.0,d.y)*.55); float s=max(0.,dot(d,uSunDir)); c+=uSunC*(pow(s,1800.)*3.+pow(s,60.)*.05+pow(s,8.)*.012); o=vec4(c,900.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 5; m.userData.sky = true; scene.add(m);
  return m;
}
