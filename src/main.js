// Boot: load, meet your character, open the doors.
import { $, h, btn, toast, panel } from './ui.js';
import { audio } from './audio.js';
import { loadImages } from './textures.js';
import { fresh, readLocal, store } from './save.js';
import { Game, wait } from './game.js';
import { Store } from './store.js';
import { Shop } from './shop.js';
import { sheetsReady, cfg } from './photo.js';

const Q = new URLSearchParams(location.search);
async function boot() {
  const bar = $('bootbar'), msg = $('bootmsg'), step = (k) => { bar.style.width = Math.round(k * 100) + '%'; };
  step(0.04); await Promise.all([loadImages(), sheetsReady(), document.fonts.ready]); step(0.1);
  const save = readLocal() || fresh(); store.use(save); const game = new Game(save); window.__game = game; if (Q.get('q')) { game.lockQ = true; game.scale = +Q.get('q'); game.resize(); }
  const shop = (game.shop = Shop(game)); game.onUse = (s, ix) => shop.use(s, ix);
  game.makePlayer(save.look || { build: 'f', doll: 1, hair: 'none', tex: 'f1', skin: '#dca982', hairColor: '#5a3320', eyes: '#5b3417', brow: 6, lash: 2 });
  msg.textContent = 'Hanging up today’s clothes'; const st = new Store(game); await game.enter(st, { step: (k) => step(0.1 + k * 0.9), quiet: true });
  game.travel = () => toast('Soon'); game.start(); await wait(60); $('boot').classList.add('gone'); setTimeout(() => $('boot').remove(), 600);
}
boot().catch((e) => { console.error(e); const m = $('bootmsg'); if (m) m.textContent = 'Something went wrong while opening the shop. Reload the page to try again.'; });
void cfg; void h; void btn; void panel; void audio;
