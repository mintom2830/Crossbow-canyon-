// Entry point: unpack the hand-painted Meshy models first (a moment), then start the game.
// If they can't be loaded for any reason, the game still starts with its own simple models.
import { loadMeshy } from './meshy.js';

loadMeshy()
  .catch(e => console.warn('Meshy models not loaded, using the simple ones:', e))
  .then(() => import('./main.js'));
