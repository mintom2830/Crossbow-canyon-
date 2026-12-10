// Entry point: unpack the hand-painted Meshy models first (a moment), then start the game.
// If they can't be loaded for any reason, the game still starts with its own simple models.
// Meanwhile, on CrazyGames, its SDK starts up (platform.js): the game waits for it a few seconds at most,
// so the save can come from the player's account. Anywhere else this is instant.
import { loadMeshy } from './meshy.js';
import { initPlatform } from './platform.js';
import { SAVE_KEY } from './store.js';

const portal = initPlatform([SAVE_KEY]);
loadMeshy()
  .catch(e => console.warn('Meshy models not loaded, using the simple ones:', e))
  .then(() => portal)
  .then(() => import('./main.js'));
