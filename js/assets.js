// Loads the photo-scanned materials, the sky and the people from ../assets.
import * as THREE from 'three';

const at = n => new URL('../assets/' + n, import.meta.url), cache = new Map();
export const progress = { done: 0, total: 0, tell: null };
async function get(n) {
  progress.total++;
  for (let k = 0; ; k++) try { const r = await fetch(at(n)); if (!r.ok) throw new Error(n + ' ' + r.status); const b = await r.blob(); progress.done++; progress.tell?.(progress.done, progress.total); return b; } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 400 << k)); }
}
export const want = n => { if (!cache.has(n)) { const p = get(n); p.catch(() => {}); cache.set(n, p); } return cache.get(n); };
const take = async n => { const b = await want(n); cache.delete(n); return b; };
// Binary data travels as base64 text, because some hosts won't serve .bin files to a page.
export const bytes = async n => { const s = atob(await (await take(n)).text()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
export const json = async n => JSON.parse(await (await take(n)).text());
// Image as a GPU texture, exactly as stored: no colour conversion, no alpha tricks.
export async function photo(n, opts = {}) {
  const bmp = await createImageBitmap(await take(n), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; Object.assign(t, opts); t.needsUpdate = true;
  t.free = () => { t.dispose(); bmp.close?.(); }; return t;
}
