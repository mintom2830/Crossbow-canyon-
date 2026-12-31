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
    };
    this.final = fsMaterial(/* glsl */`
      uniform sampler2D tS, tB; uniform mat4 uInvP, uCamM, uPrev; uniform float uAmt, uAsp, uTime, uFlash, uDes, uHurt, uFocus;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        vec4 c0=texture(tS,vUv); vec3 col=c0.rgb;
        if(c0.a>0. && uAmt>0.){
          float z=min(c0.a,900.); vec4 v=uInvP*vec4(vUv*2.-1.,1.,1.); vec3 vp=v.xyz/v.w; vp*=z/-vp.z; vec4 w=uCamM*vec4(vp,1.); vec4 q=uPrev*w; vec2 pu=q.xy/max(q.w,1e-3)*.5+.5;
          vec2 vel=(vUv-pu)*uAmt; float l=length(vel*vec2(uAsp,1.)); float mx=.085; if(l>mx) vel*=mx/l;
          if(l>.0012){ float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec3 s=c0.rgb; float n=1.;
            for(int i=0;i<BL;i++){ float t=(float(i)+.5+j)/float(BL)-.5; vec4 k=texture(tS,vUv+vel*t); float ok=step(0.,k.a); s+=k.rgb*ok; n+=ok; } col=s/n; }
        }
        col+=texture(tB,vUv).rgb*.11;
        vec2 p=(vUv-.5)*vec2(uAsp,1.); float vg=1.-dot(p,p)*.62; col*=vg;
        col=aces(col*.66);
        float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,1.04-uDes*.75); col=mix(col,col*col*(3.-2.*col),.34);
        col=pow(max(col,0.),vec3(1./2.2)); col+=uFlash*vec3(1.,.93,.82); col=mix(col,col*vec3(1.1,.45,.4),uHurt*smoothstep(.25,.9,length(vUv-.5)*1.5));
        col+=(hs(gl_FragCoord.xy+fract(uTime)*91.)-.5)/160.; o=vec4(col,1.);
      }`, this.blurU, { BL: q.blur });
    const du = { t: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } };
    this.down = fsMaterial(/* glsl */`uniform sampler2D t; uniform vec2 uPx; uniform float uFirst;
      vec3 s(vec2 d){ vec3 c=texture(t,vUv+d*uPx).rgb; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.1,3.2,l); c=min(c,vec3(24.)); } return c; }
      void main(){ o=vec4((s(vec2(0.))*4.+s(vec2(1.))+s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))/8.,1.); }`, du);
    this.up = fsMaterial(/* glsl */`uniform sampler2D t; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ c+=texture(t,vUv+vec2(x,y)*uPx).rgb*float((2-abs(x))*(2-abs(y))); } o=vec4(c/16.,1.); }`, { t: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
  }
  shadowRT(n) {
    const rt = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; rt.depthTexture = d;
    return rt;
  }
  resize(w, h) {
    this.w = w; this.h = h;
    for (const t of [this.main, this.refl, ...(this.mips || [])]) t?.dispose();
    this.main = makeRT(w, h, { depthBuffer: true, samples: this.q.msaa });
    const k = this.q.refl; this.refl = makeRT(Math.max(64, Math.round(w * k)), Math.max(64, Math.round(h * k)), { depthBuffer: true });
    this.mips = []; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(makeRT(a, b)); }
    this.hasPrev = false;
  }
  swap(kind) { this.scene.traverse(o => { const m = o.userData.mats; if (m) o.material = m[kind]; }); }
  show(water, fx) { this.scene.traverse(o => { if (o.userData.water) o.visible = water; else if (o.userData.fx) o.visible = fx; else if (o.userData.sky) o.visible = fx || !water && fx === null; }); }
  shadows(focus, dt, dirty) {
    const r = this.r; this.swap('depth'); this.show(false, false);
    const doCam = (i, c, ext, n) => {
      const cam = this.shCam[i], up = new THREE.Vector3(0, 1, 0); cam.left = cam.bottom = -ext; cam.right = cam.top = ext; cam.near = 1; cam.far = 260; cam.updateProjectionMatrix();
      cam.position.copy(c).addScaledVector(SUN, 130); cam.up.copy(up); cam.lookAt(c); cam.updateMatrixWorld();
      // snap to whole texels so edges never crawl
      const t = 2 * ext / n, m = cam.matrixWorldInverse, o = new THREE.Vector3().applyMatrix4(m), rx = (Math.round(o.x / t) * t - o.x), ry = (Math.round(o.y / t) * t - o.y);
      cam.position.add(new THREE.Vector3(-rx, -ry, 0).applyQuaternion(cam.quaternion)); cam.updateMatrixWorld();
      (i ? U.uShM1 : U.uShM0).value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      r.setRenderTarget(this.sh[i]); r.clear(); r.render(this.scene, cam);
    };
    doCam(0, focus.near, 38, this.q.shadow);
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
    if (cam.position.y > 0.05) { this.swap('low'); this.show(false, true); r.setRenderTarget(this.refl); r.clear(); r.render(sc, mc); }
    else this.swap('low');
    if (opts.ball && this.beat++ % (this.q.envEvery || 1) === 0) this.mirrorBall(opts.ball, opts.hide);
    wu.uRefl.value = this.refl.texture; wu.uCam.value.copy(cam.position);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); wu.uYaw.value = Math.atan2(f.x, -f.z);
    // beauty
    this.swap('main'); this.show(true, true); r.setRenderTarget(this.main); r.clear(); r.render(sc, cam);
    this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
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
    glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: { uSky: U.uSky, uSunDir: U.uSunDir },
    vertexShader: 'out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=p.xyww; }',
    fragmentShader: /* glsl */`precision highp float; in vec3 vD; out vec4 o; uniform sampler2D uSky; uniform vec3 uSunDir;
      void main(){ vec3 d=normalize(vD); float el=asin(clamp(d.y,-1.,1.))/1.5707963; vec2 uv=vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt(clamp(el,0.,1.)));
        vec3 c=textureLod(uSky,uv,0.).rgb; c=c*c*1.75; c*=1.34; if(d.y<0.) c=mix(c,vec3(.30,.42,.44),smoothstep(0.,-.05,d.y));
        c+=vec3(9.,7.5,5.5)*smoothstep(.9994,.9998,dot(d,uSunDir)); o=vec4(c,900.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 5; m.userData.sky = true; scene.add(m);
  return m;
}
