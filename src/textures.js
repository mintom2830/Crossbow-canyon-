// Baked images, loaded once
import * as THREE from 'three';
import h0 from '../assets/tex/hair_short01.webp'; import h1 from '../assets/tex/hair_short02.webp'; import h2 from '../assets/tex/hair_short03.webp';
import h3 from '../assets/tex/hair_short04.webp'; import h4 from '../assets/tex/hair_bob01.webp'; import h5 from '../assets/tex/hair_bob02.webp';
import h6 from '../assets/tex/hair_long01.webp'; import h7 from '../assets/tex/hair_ponytail01.webp'; import h8 from '../assets/tex/hair_braid01.webp'; import h9 from '../assets/tex/hair_afro01.webp';
import s1 from '../assets/tex/shoe_1.webp'; import s2 from '../assets/tex/shoe_2.webp'; import s3 from '../assets/tex/shoe_3.webp';
import b1 from '../assets/tex/brow_1.webp'; import b2 from '../assets/tex/brow_2.webp'; import b6 from '../assets/tex/brow_6.webp'; import b10 from '../assets/tex/brow_10.webp';
import l1 from '../assets/tex/lash_1.webp'; import l2 from '../assets/tex/lash_2.webp';
import f1 from '../assets/tex/skin_f1.webp'; import f2 from '../assets/tex/skin_f2.webp'; import m1 from '../assets/tex/skin_m1.webp'; import m2 from '../assets/tex/skin_m2.webp';
const SRC = {
  hair_short01: h0, hair_short02: h1, hair_short03: h2, hair_short04: h3, hair_bob01: h4, hair_bob02: h5, hair_long01: h6, hair_ponytail01: h7, hair_braid01: h8, hair_afro01: h9,
  shoe_1: s1, shoe_2: s2, shoe_3: s3, 
  brow_1: b1, brow_2: b2, brow_6: b6, brow_10: b10, lash_1: l1, lash_2: l2, skin_f1: f1, skin_f2: f2, skin_m1: m1, skin_m2: m2,
};
export const IMG = {};
export async function loadImages(onStep) {
  const ks = Object.keys(SRC); let done = 0;
  await Promise.all(ks.map(async (k) => {
    const im = new Image(); im.src = SRC[k];
    await im.decode().catch(() => new Promise((r) => { im.onload = im.onerror = r; }));
    IMG[k] = im; onStep?.(++done / ks.length);
  }));
}
const T = new Map();
export function tex(k, srgb = true) {
  let t = T.get(k);
  if (!t) {
    t = new THREE.Texture(IMG[k]); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4; t.needsUpdate = true; T.set(k, t);
  }
  return t;
}
