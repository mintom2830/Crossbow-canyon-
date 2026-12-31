// Assembles the renderer, baked materials, sky, bounced light and town geometry.
import { THREE, W } from './core.js';
import { Renderer, G, Q, worldMaterial, depthMaterial } from './render.js';
import { bakeTextures, surfaceFiles } from './bake.js';
import { World } from './physics.js';
import { GI } from './gi.js';
import { Town, LEAFG, PROPG } from './town.js';
import { loadMeshes, loadArray, loadView } from './models.js';
import { equip } from './character.js';
import { setGait } from './gait.js';
import { makeWater } from './water.js';

const nap = () => new Promise(r => setTimeout(r, 0));
export async function makeStage(canvas, progress = () => {}, base = 'assets/') {
  const R = new Renderer(canvas), S = { R, scene: R.scene };
  const tl = new THREE.TextureLoader(), files = surfaceFiles(), img = {}; let got = 0; const one = async u => { const t = await tl.loadAsync(base + u); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; progress(0.01 + 0.24 * ++got / (files.length + 34), 'Loading stone, plaster and sky'); return t; };
  const [sky, props, view, men] = await Promise.all([one('sky.jpg'), loadMeshes(base + 'props.json'), loadView(base + 'view.json'), loadMeshes(base + 'soldier.json'), fetch(base + 'gait.json').then(r => { if (!r.ok) throw new Error('Could not load the strides'); return r.json(); }).then(setGait), ...files.map(async n => { img[n] = await one(n + '.webp'); })]); sky.wrapS = THREE.RepeatWrapping; sky.minFilter = THREE.LinearMipmapLinearFilter; sky.generateMipmaps = true; sky.flipY = true; G.tSky.value = sky;
  R.init(); progress(0.26, 'Laying the paving'); await nap();
  const it = bakeTextures(R.r, Q.tex, img); let x; while (!(x = it.next()).done) { progress(0.26 + 0.24 * x.value, 'Laying the paving'); await nap(); } G.tAlb.value = x.value.alb; G.tNrm.value = x.value.nrm; S.tex = x.value;
  progress(0.52, 'Raising the town'); await nap(); S.world = new World(); S.gi = new GI(); S.town = new Town(S.world, S.gi, props); const pm = S.propMat = worldMaterial('STATIC MODEL', await loadArray(R.r, one, 'p_', 6, Math.min(Q.tex, 1024)));
  S.view = { ...view, tex: await loadArray(R.r, one, 'v_', 2, Math.min(Q.tex * 2, 2048)) };
  equip({ mesh: men, tex: await loadArray(R.r, one, 'c_', 3, Math.min(Math.round(Q.tex * 1.5), 1536)) });
  progress(0.72, 'Settling the light'); await nap(); const job = S.gi.solve(2); let n = 0, nt = performance.now(); while (!job.next().done) { n++; if (performance.now() - nt > 60) { progress(0.72 + 0.2 * Math.min(1, n / 420), 'Settling the light'); await nap(); nt = performance.now(); } } S.gi.show(); S.gi.wake();
  S.gi.tex.forEach((t, i) => { G['tG' + i].value = t; }); G.uGMin.value.copy(S.gi.min); G.uGInv.value.copy(S.gi.inv);
  const mat = S.mat = worldMaterial('STATIC'), dm = depthMaterial('STATIC'), lm = S.leafMat = worldMaterial('STATIC LEAF'), ld = S.leafDm = depthMaterial('STATIC LEAF'); S.meshes = [];
  // trim thinner than about a pixel is not drawn; railings and mouldings return as you come closer
  S.town.sortLods(); const near = []; R.arrange = () => { const k = Q.lod * R.h / (2.2 * Math.tan(R.cam.fov * Math.PI / 360)), e = R.cam.position; for (const [m, g, L, add] of near) { const d = g.boundingBox.distanceToPoint(e); m.near = d + add; if (L) m.cls = L[d < 0.045 * k ? 2 : d < 0.080 * k ? 1 : 0]; } };
  S.town.geos.forEach((g, i) => {
    if (!g) return; const leaf = i >= LEAFG && i < PROPG, b = g.build(), L = g.lods; b.index.setUsage(THREE.DynamicDrawUsage); b.computeBoundingBox(); const m = new THREE.Mesh(b, leaf ? lm : i >= PROPG ? pm : mat), d = new THREE.Mesh(b, leaf ? ld : dm); m.matrixAutoUpdate = d.matrixAutoUpdate = false;
    // the ground reaches everywhere, so it waits for the houses; cut-out leaves wait for solid walls
    const s = b.boundingBox; near.push([m, b, L, Math.min(s.max.x - s.min.x, s.max.z - s.min.z) > 60 ? 60 : leaf ? 8 : 0]); if (L) { m.onBeforeRender = () => b.setDrawRange(0, m.cls ?? L[2]); d.onBeforeRender = () => b.setDrawRange(0, L[Q.lod > 1.2 ? 2 : Q.lod > 0.95 ? 1 : 0]); }
    S.meshes[i] = m; R.scene.add(m); if (i !== 30) R.sStatic.add(d); g.P = g.N = g.C = g.M = null;
  });
  S.water = makeWater(R.scene, S.town.falls); progress(0.95, 'Checking the wind'); await nap(); return S;
}
