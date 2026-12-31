// Assembles the renderer, baked materials, sky, bounced light and town geometry.
import { THREE, W } from './core.js';
import { Renderer, G, Q, worldMaterial, depthMaterial } from './render.js';
import { bakeTextures, SCANS } from './bake.js';
import { World } from './physics.js';
import { GI } from './gi.js';
import { Town } from './town.js';
import { makeWater } from './water.js';

const nap = () => new Promise(r => setTimeout(r, 0));
export async function makeStage(canvas, progress = () => {}, base = 'assets/') {
  const R = new Renderer(canvas), S = { R, scene: R.scene };
  const tl = new THREE.TextureLoader(), scans = {}; let got = 0; const one = async u => { const t = await tl.loadAsync(base + u); progress(0.01 + 0.09 * ++got / (SCANS.length + 1), 'Loading sky and stone'); return t; };
  const [sky] = await Promise.all([one('sky.jpg'), ...SCANS.map(async n => { const t = scans[n] = await one(n + '.webp'); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; })]); sky.colorSpace = THREE.NoColorSpace; sky.wrapS = THREE.RepeatWrapping; sky.minFilter = THREE.LinearMipmapLinearFilter; sky.generateMipmaps = true; sky.flipY = true; G.tSky.value = sky;
  R.init(); progress(0.08, 'Carving stone'); await nap();
  const it = bakeTextures(R.r, Q.tex, scans); let x; while (!(x = it.next()).done) { progress(0.08 + 0.42 * x.value, 'Carving stone'); await nap(); } G.tAlb.value = x.value.alb; G.tNrm.value = x.value.nrm; S.tex = x.value; for (const n in scans) scans[n].dispose();
  progress(0.52, 'Raising the town'); await nap(); S.world = new World(); S.gi = new GI(); S.town = new Town(S.world, S.gi);
  progress(0.72, 'Settling the light'); await nap(); const job = S.gi.solve(2); let n = 0; while (!job.next().done) if (++n % 8 === 0) { progress(0.72 + 0.2 * Math.min(1, n / 56), 'Settling the light'); await nap(); }
  S.gi.tex.forEach((t, i) => { G['tG' + i].value = t; }); G.uGMin.value.copy(S.gi.min); G.uGInv.value.copy(S.gi.inv);
  const mat = S.mat = worldMaterial('STATIC'), dm = depthMaterial('STATIC'); S.meshes = [];
  S.town.geos.forEach((g, i) => { if (!g) return; const b = g.build(); b.index.setUsage(THREE.DynamicDrawUsage); const m = new THREE.Mesh(b, mat), d = new THREE.Mesh(b, dm); m.matrixAutoUpdate = d.matrixAutoUpdate = false; S.meshes[i] = m; R.scene.add(m); if (i !== 30) R.sStatic.add(d); g.P = g.N = g.C = g.M = null; });
  S.water = makeWater(R.scene, S.town.falls); progress(0.95, 'Checking the wind'); await nap(); return S;
}
