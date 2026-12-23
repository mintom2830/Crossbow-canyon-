// 3D pictures for the shop. A small renderer of its own (made the first time the shop opens) draws every
// thing you can throw once, from a three-quarter angle with studio light, into a thumbnail image; then it
// turns the chosen one slowly on its own canvas at the top of the shop, so you see it in 3D before you buy.
// If WebGL can't make a second canvas, the shop falls back to the emoji icons.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// How each model is best shown: a tilt toward the camera (x), a turn (y), and a roll (z).
const POSE = {
  rock: [0.25, 0.5, 0], ball: [0.3, 0.6, 0], football: [0.25, 0.8, 0.35], frisbee: [0.75, 0, 0],
  chicken: [0.1, -0.7, 0], rocket: [0.15, 0.5, -0.55], ufo: [0.35, 0.4, 0],
};

export function createShopView(buildModel) {
  // (the pictures are shown up to 150 points wide: drawn at the screen's own sharpness, so they aren't stretched)
  const S = Math.min(450, Math.max(256, Math.round(152 * Math.min(window.devicePixelRatio || 1, 3))));
  let r = null, scene, cam, ok = null, shown = null, raf = 0, last = 0, spin = 0;
  const models = {}, thumbs = {};

  function init() {
    if (ok !== null) return ok;
    try {
      r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(S, S, false);
      r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      r.setClearColor(0x000000, 0);
      scene = new THREE.Scene();
      scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.55;
      const key = new THREE.DirectionalLight(0xfff0d8, 2.2); key.position.set(-2, 3, 3); scene.add(key);
      scene.add(new THREE.HemisphereLight(0xdcefff, 0x6a5a48, 0.9));
      const back = new THREE.DirectionalLight(0xbfe0ff, 1.4); back.position.set(2.5, 1.2, -3); scene.add(back);
      cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50); cam.position.set(0, 0.62, 3.2); cam.lookAt(0, -0.02, 0);
      r.domElement.className = 'featCv';
      ok = true;
    } catch (e) { ok = false; }
    return ok;
  }
  // The model, centred and scaled to fill the frame, held in a turntable group.
  function model(id) {
    if (models[id]) return models[id];
    // a hero's picture is redrawn when they level up: let go of the one from their last level
    if (id.startsWith('hero:')) {
      const pre = id.slice(0, id.lastIndexOf(':') + 1);
      for (const k of Object.keys(models)) if (k.startsWith(pre)) {
        models[k].traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        delete models[k]; delete thumbs[k];
      }
    }
    const g = buildModel(id), p = POSE[id] || (id.startsWith('hero:') ? [0.04, 0.4, 0] : [0.2, 0.5, 0]); // (heroes stand up straight)
    g.rotation.set(p[0], p[1], p[2]);
    const tilt = new THREE.Group(); tilt.add(g);
    const box = new THREE.Box3().setFromObject(tilt), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    g.position.sub(c);
    const turn = new THREE.Group(); turn.add(tilt);
    turn.scale.setScalar(1.2 / Math.max(s.x, s.y, s.z));
    return (models[id] = turn);
  }
  function draw(id, ry) {
    const m = model(id);
    m.rotation.y = ry;
    scene.add(m); r.render(scene, cam); scene.remove(m);
  }
  return {
    // A thumbnail image (data URL) of a throwable, or null without WebGL.
    thumb(id) {
      if (!init()) return null;
      if (!thumbs[id]) { draw(id, 0); thumbs[id] = r.domElement.toDataURL('image/png'); }
      return thumbs[id];
    },
    // Puts the turning preview of a throwable into the element (or stops it with null).
    show(id, holder) {
      if (!init()) return false;
      if (id && holder && r.domElement.parentNode !== holder) holder.appendChild(r.domElement);
      if (id !== shown) spin = 0;
      shown = id;
      cancelAnimationFrame(raf);
      if (!id) return true;
      last = performance.now();
      const tick = now => {
        spin += Math.min(0.05, (now - last) / 1000) * 0.9; last = now;
        if (!r.domElement.isConnected) { shown = null; return; }
        draw(shown, spin + Math.sin(spin * 0.7) * 0.15);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return true;
    },
    stop() { cancelAnimationFrame(raf); shown = null; },
    spinTo(v) { spin = v; }, // (tests: turn the preview to an angle)
    // (tests: a big picture of a model at turn ry, zoomed in on part of it: zoom 1 is the whole model)
    snap(id, ry, size = 768, zoom = 1, cy = 0) {
      if (!init()) return null;
      r.setSize(size, size, false); cam.zoom = zoom; cam.position.y = 0.62 + cy; cam.lookAt(0, -0.02 + cy, 0); cam.updateProjectionMatrix();
      draw(id, ry); const url = r.domElement.toDataURL('image/png');
      r.setSize(S, S, false); cam.zoom = 1; cam.position.y = 0.62; cam.lookAt(0, -0.02, 0); cam.updateProjectionMatrix();
      return url;
    },
  };
}
