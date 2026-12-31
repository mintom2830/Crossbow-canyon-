// Gold in the water: one instanced draw for every coin in sight.
import * as THREE from 'three';
import { U, LIT, LIGHT_GLSL } from './core.js';

const MAX = 220, SEE = 150;
export class Coins {
  constructor(scene, track) {
    this.track = track; this.list = []; const g = new THREE.CylinderGeometry(.58, .58, .12, 28, 1); g.rotateX(Math.PI / 2);
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...LIT },
      vertexShader: 'out vec3 vW,vN,vP,vL,vT,vB; void main(){ vP=position; vL=normal; mat4 M=modelMatrix*instanceMatrix; vec4 w=M*vec4(position,1.); vW=w.xyz; mat3 m=mat3(M); vN=m*normal; vT=m[0]; vB=m[1]; gl_Position=projectionMatrix*viewMatrix*w; }',
      // struck with three waves inside a beaded rim
      fragmentShader: `precision highp float; in vec3 vW,vN,vP,vL,vT,vB; out vec4 o; ${LIGHT_GLSL}
        float relief(vec2 p){ float r=length(p), h=smoothstep(.80,.87,r); float b=length(vec2(fract(atan(p.y,p.x)*5.0929)-.5,(r-.74)*9.)); h+=.6*smoothstep(.42,.2,b); float in1=smoothstep(.64,.56,r); for(int i=0;i<3;i++){ float y=p.y-.30+float(i)*.30-.085*sin(p.x*9.+float(i)*2.1); h+=in1*.9*smoothstep(.095,.045,abs(y)); } return h; }
        void main(){ vec3 N=normalize(vN); if(abs(vL.z)>.5){ vec2 p=vP.xy/.58; float e=.022,h=relief(p); vec2 g=vec2(relief(p+vec2(e,0.))-h,relief(p+vec2(0.,e))-h)/e*.13; N=normalize(N-(normalize(vT)*g.x+normalize(vB)*g.y)); }
          vec3 V=normalize(cameraPosition-vW), R=reflect(-V,N), gold=vec3(1.,.68,.24); float sh=shadowAt(vW,N), nl=max(0.,dot(N,uSunDir)); vec3 c=gold*(SUNC*nl*sh*.42+ambient(N)*.55+pointLights(vW,N)*.6); c+=gold*env(R,1.6)*.95+gold*SUNC*sh*pow(max(0.,dot(R,uSunDir)),60.)*1.3; c+=gold*vec3(.16,.13,.10); o=vec4(haze(c,vW),1.); }` });
    const m = this.mesh = new THREE.InstancedMesh(g, mat, MAX); m.frustumCulled = false; m.count = 0; m.userData.fx = true; scene.add(m); this.M = new THREE.Matrix4(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.Q = new THREE.Quaternion(); this.S = new THREE.Vector3(1, 1, 1); this.P = new THREE.Vector3();
  }
  clear() { this.list.length = 0; this.mesh.count = 0; }
  add(s, d, y) { this.list.push({ s, d, y, k: 0 }); }
  // take(coin) says whether this one is picked up now; pull(coin, rel) may drag it toward the boat
  update(p, dt, pull, take) {
    const L = this.list, t = U.uTime.value, w = {}; let n = 0, j = 0;
    for (let i = 0; i < L.length; i++) {
      const c = L[i], rel = c.s - p.s; if (rel < -9) continue; if (rel < SEE) { if (pull) pull(c, rel, dt); if (take(c, c.s - p.s)) continue; }
      L[j++] = c; if (rel < SEE && n < MAX) { this.track.at(c.s, c.d, w); this.E.set(0, -w.th + t * 3.1 + c.s * .16, 0); this.Q.setFromEuler(this.E); this.P.set(w.x, c.y + Math.sin(t * 2.6 + c.s * .3) * .06, w.z); this.mesh.setMatrixAt(n++, this.M.compose(this.P, this.Q, this.S)); }
    }
    L.length = j; this.mesh.count = n; this.mesh.instanceMatrix.clearUpdateRanges(); this.mesh.instanceMatrix.addUpdateRange(0, n * 16); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
