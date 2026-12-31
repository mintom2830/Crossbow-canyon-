// Snow, rain, confetti, petals and leaves: a box of flakes that travels with the camera and wraps round its edges, drawn in one call.
import * as THREE from 'three';
import { U, LIT, LIGHT_GLSL } from './core.js';

const BITS = { confetti: [[.85, .05, .10], [.95, .62, .06], [.10, .35, .80], [.12, .60, .28], [.88, .86, .82]], petals: [[.96, .62, .72], [.98, .74, .80], [.92, .54, .66], [.98, .82, .86], [.95, .66, .76]], leaves: [[.30, .34, .08], [.48, .40, .08], [.22, .30, .07], [.50, .28, .08], [.36, .38, .12]] };

export class Weather {
  constructor(scene, n) {
    this.n = n; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array((n *= 2) * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.u = { ...LIT, uGain: { value: 1 }, uKind: { value: 0 }, uAt: { value: new THREE.Vector3() }, uGo: { value: new THREE.Vector3() }, uBits: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3()) }, uDrift: { value: new THREE.Vector3() } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `precision highp float; precision highp sampler2DShadow; in vec4 iR; out vec2 vQ; out vec3 vC; out float vA; uniform float uKind, uGain; uniform vec3 uBits[5]; uniform vec3 uAt, uGo, uDrift; ${LIGHT_GLSL}
        void main(){ vec3 S=vec3(44.,17.,44.); vec3 p=iR.xyz*S+uDrift; if(uKind>.5) p.x+=sin(uTime*(.7+iR.w)+iR.y*40.)*.5; if(uKind>.5) p.z+=cos(uTime*(.6+iR.x)+iR.x*40.)*.5; p=mod(p-uAt,S)-S*.5+uAt; p.y+=3.; vQ=position.xy;
          vec4 c=viewMatrix*vec4(p,1.); float d=-c.z; vec3 L=SUNC*.32+uAmbT*.62+pointLights(p,vec3(0.,1.,0.));
          if(uKind<.5){ vec2 v=(mat3(viewMatrix)*uGo).xy; float l=(length(v)*.011+.004)*uGain; vec2 ax=normalize(v+1e-4), q=position.xy*vec2(l,(.0028+d*.00035)*uGain); c.xy+=ax*q.x+vec2(-ax.y,ax.x)*q.y; vC=(L*1.1+vec3(.03))*vec3(.90,.97,1.05); vA=.34*uGain*smoothstep(1.2,3.5,d); }
          else if(uKind<1.5){ float s=mix(.010,.024,iR.w); vec2 v=(mat3(viewMatrix)*uGo).xy*.012; float l=length(v); vec2 ax=l>.001?v/l:vec2(1.,0.); vec2 q=position.xy*vec2(s+l,s); c.xy+=ax*q.x+vec2(-ax.y,ax.x)*q.y; vC=L*vec3(.95,.98,1.05); vA=.85*s/(s+l*.55); }
          else { float t=uTime*(2.+4.*iR.w)+iR.x*30.; vec3 a=vec3(cos(t),sin(t)*.6,sin(t*.7)), b=normalize(cross(a,vec3(iR.y-.5,1.,iR.z-.5))); c=viewMatrix*vec4(p+(a*position.x*.030+b*position.y*.022),1.); vec3 col=uBits[int(fract(iR.w*7.)*4.99)]; vC=col*(L*1.5+.05)*(.6+.8*abs(sin(t))); vA=1.; }
          vA*=smoothstep(.5,2.2,d)*smoothstep(23.,15.,d)*step(-.05,p.y); gl_Position=projectionMatrix*c; }`,
      fragmentShader: `precision highp float; in vec2 vQ; in vec3 vC; in float vA; uniform float uKind; out vec4 o; void main(){ float a=vA*(uKind<1.5?smoothstep(1.,.15,length(vQ)):1.); if(a<.01) discard; o=vec4(vC*a,a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 11; this.mesh.visible = false; this.last = new THREE.Vector3();
    this.holder = new THREE.Group(); this.holder.add(this.mesh); this.holder.visible = false; scene.add(this.holder); this.mesh.userData.fx = true;
  }
  heavy() { this.u.uGain.value = 1.55; this.mesh.geometry.instanceCount = this.kind === 'rain' ? this.n * 2 : Math.round(this.n * 1.3); }
  set(kind) { this.u.uGain.value = 1;
    this.kind = kind; this.u.uKind.value = kind === 'rain' ? 0 : kind === 'snow' ? 1 : 2; this.holder.visible = !!kind; this.mesh.geometry.instanceCount = Math.round(this.n * (kind === 'rain' ? 1 : kind === 'snow' ? .5 : kind === 'confetti' ? .21 : .06)); U.uDrops.value = kind === 'rain' ? 1 : 0;
    (BITS[kind] || BITS.confetti).forEach((c, i) => this.u.uBits.value[i].set(...c));
  }
  update(dt, cam, cut) {
    if (!this.kind) return; const d = this.u.uDrift.value, rain = this.kind === 'rain', snow = this.kind === 'snow', w = rain ? [2.2, 16, 1.4] : snow ? [.9, 1.5, .7] : [.5, .95, .3]; d.x += dt * w[0]; d.y -= dt * w[1]; d.z += dt * w[2]; this.u.uAt.value.copy(cam.position);
    const v = this.u.uGo.value; if (cut || dt <= 0) v.set(rain ? 2.2 : 0, -w[1], rain ? 1.4 : 0); else v.copy(this.last).sub(cam.position).divideScalar(Math.max(dt, .004)).clampLength(0, 45).add({ x: w[0], y: -w[1], z: w[2] }); this.last.copy(cam.position);
  }
}
