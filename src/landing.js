// Cinematic landing pieces drawn in the world:
//  - shockwaves: flat rings that race out over the ground from a hard landing;
//  - the landing flag: a little flag that springs up where the throw came to rest.
// main.js decides when to use them (and adds the sound, dust, slow motion and on-screen stamp).
import * as THREE from 'three';

export function createLanding({ scene }) {
  // ---- shockwave rings (a small pool, reused) ----
  const ringGeo = new THREE.RingGeometry(0.82, 1, 64); ringGeo.rotateX(-Math.PI / 2);
  const shocks = [];
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending });
    const m = new THREE.Mesh(ringGeo, mat); m.visible = false; m.renderOrder = 4;
    scene.add(m);
    shocks.push({ m, on: false, t: 0, dur: 0.7, size: 10, a: 0.8 });
  }
  let next = 0;
  // A ring at (x, y, z); strength 0..1 sets how far and how bright it goes.
  // nrm: the ground's normal there (the ring lies on the slope).
  const UP = new THREE.Vector3(0, 1, 0);
  function shock(x, y, z, strength, color = '#ffffff', delay = 0, nrm = UP) {
    const s = shocks[next]; next = (next + 1) % shocks.length;
    s.on = true; s.t = -delay; s.dur = 0.55 + strength * 0.35; s.size = 4 + strength * 12; s.a = 0.45 + strength * 0.45;
    s.m.position.set(x, y + 0.12, z);
    s.m.quaternion.setFromUnitVectors(UP, nrm);
    s.m.material.color.set(color);
    s.m.scale.setScalar(0.5);
    s.m.visible = false;
  }

  // ---- the landing flag: a pole with a waving pennant ----
  const flag = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.4, 8), new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 0.5 }));
  pole.position.y = 1.2; pole.castShadow = true;
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(1.1, -0.32); shape.lineTo(0, -0.64);
  const cloth = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: '#ffd84a', side: THREE.DoubleSide, roughness: 0.6, emissive: '#ff9a00', emissiveIntensity: 0.25 }));
  cloth.position.set(0.04, 2.35, 0); cloth.castShadow = true;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffd84a', metalness: 0.3, roughness: 0.3 }));
  knob.position.y = 2.44;
  flag.add(pole, cloth, knob);
  flag.visible = false;
  scene.add(flag);
  const fl = { t: -1 };
  function plantFlag(x, y, z, gold) {
    flag.position.set(x + 0.9, y, z - 0.4);
    cloth.material.color.set(gold ? '#ffd84a' : '#ff4d6a');
    cloth.material.emissive.set(gold ? '#ff9a00' : '#a0102a');
    flag.scale.setScalar(0.001); flag.visible = true;
    fl.t = 0;
  }

  function reset() {
    for (const s of shocks) { s.on = false; s.m.visible = false; }
    flag.visible = false; fl.t = -1;
  }

  function update(dt, time) {
    for (const s of shocks) {
      if (!s.on) continue;
      s.t += dt;
      if (s.t < 0) continue;
      const k = s.t / s.dur;
      if (k >= 1) { s.on = false; s.m.visible = false; continue; }
      const e = 1 - Math.pow(1 - k, 3); // fast out, slowing down
      s.m.visible = true;
      s.m.scale.setScalar(0.5 + e * s.size);
      s.m.material.opacity = s.a * (1 - k) * (1 - k);
    }
    if (fl.t >= 0) {
      fl.t += dt;
      // springs up out of the ground with a wobble, then the pennant waves
      const k = Math.min(1, fl.t / 0.45);
      const over = 1 + Math.sin(k * Math.PI) * 0.25 * (1 - k);
      flag.scale.set(1, Math.max(0.001, k * over), 1);
      flag.rotation.z = Math.sin(fl.t * 14) * 0.18 * Math.exp(-fl.t * 3.5);
    }
    if (flag.visible) cloth.rotation.y = Math.sin(time * 3.4) * 0.3;
  }

  return { shock, plantFlag, reset, update, flag };
}
