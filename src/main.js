// Boot: load, meet your character, open the doors.
import * as THREE from 'three';
import { $, h, btn, toast, panel } from './ui.js';
import { shotOf } from './thumbs.js';
import { audio } from './audio.js';
import { loadImages } from './textures.js';
import { fresh, readLocal, store } from './save.js';
import { Game, wait } from './game.js';
import { Store } from './store.js';
import { Shop } from './shop.js';
import { Home } from './home.js';
import { makeFurn } from './furni.js';
import { sheetsReady, cfg } from './photo.js';

const Q = new URLSearchParams(location.search);
async function boot() {
  const bar = $('bootbar'), msg = $('bootmsg'), step = (k) => { bar.style.width = Math.round(k * 100) + '%'; };
  step(0.04); await Promise.all([loadImages(), sheetsReady(), document.fonts.ready]); step(0.1);
  const save = readLocal() || fresh(); store.use(save); const game = new Game(save); window.__game = game; if (Q.get('q')) { game.lockQ = true; game.scale = +Q.get('q'); game.resize(); }
  const shop = (game.shop = Shop(game)); const home = (game.home = Home(game)); game.onUse = (s, ix) => (game.place.kind === 'house' ? home : shop).use(s, ix); game.shootFurn = furnShot(game);
  game.makePlayer(save.look || { build: 'f', doll: 1, hair: 'none', tex: 'f1', skin: '#dca982', hairColor: '#5a3320', eyes: '#5b3417', brow: 6, lash: 2 });
  msg.textContent = 'Hanging up today’s clothes'; const st = new Store(game); await game.enter(st, { step: (k) => step(0.1 + k * 0.9), quiet: true });
  game.travel = async (to) => { if (to === 'store') { const n = new Store(game); await game.enter(n); } else await home.enter(); }; game.start(); await wait(60); $('boot').classList.add('gone'); setTimeout(() => $('boot').remove(), 600);
}
/** little pictures for the furniture catalogue */
function furnShot(game) {
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30), L = new THREE.DirectionalLight('#fff3e2', 2.2); L.position.set(2, 4, 3); sc.add(L, new THREE.HemisphereLight('#ffffff', '#d8c8b4', 1.5));
  return (k, c) => { const { o } = makeFurn(k, c, { shadow: false }), b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()), R = Math.hypot(s.x, s.y, s.z) / 2; sc.add(o); sc.environment = game.scene.environment; sc.environmentIntensity = 0.6; cam.position.set(m.x + R * 2.2, m.y + R * 1.9, m.z + R * 4.0); cam.lookAt(m); cam.updateProjectionMatrix(); const u = shotOf(game.r, sc, cam); o.removeFromParent(); o.traverse((q) => q.isMesh && q.geometry.dispose()); return u; };
}
boot().catch((e) => { console.error(e); const m = $('bootmsg'); if (m) m.textContent = 'Something went wrong while opening the shop. Reload the page to try again.'; });
void cfg; void h; void btn; void panel; void audio;
