// The FORMA line: every garment is a photograph (assets/wear) plus the cut that carries it on a body.
// cut:   how the piece is built, see garment.js
// n name, d department (m, w), t type, $ price, f fabric words, r roughness, sh sheen, dyes other colourways
const denim = { r: 0.86, sh: 0.05, f: 'Denim' }, jersey = { r: 0.9, sh: 0.1, f: 'Cotton jersey' }, fleece = { r: 0.96, sh: 0.16, f: 'Heavy fleece' }, knit = { r: 0.97, sh: 0.2, f: 'Wool knit' }, satin = { r: 0.52, sh: 0.2, f: 'Satin' }, leather = { r: 0.4, sh: 0.1, f: 'Leather' }, nylon = { r: 0.5, sh: 0.14, f: 'Nylon' }, twill = { r: 0.86, sh: 0.07, f: 'Cotton twill' }, wool = { r: 0.95, sh: 0.18, f: 'Wool' }, poplin = { r: 0.82, sh: 0.06, f: 'Poplin' };
const top = (o) => ({ kind: 'top', slv: 1, ...o }), coat = (o) => ({ kind: 'coat', slv: 1, open: 'zip', ...o }), legs = (o) => ({ kind: 'legs', len: 3, ...o }), skirt = (o) => ({ kind: 'skirt', ...o }), dress = (o) => ({ kind: 'dress', ...o });
const mul = (c, n) => ({ n, c }), hue = (h, n, s = 1, l = 1) => ({ n, h, s, l });
const NEUTRAL = [mul('#e9b9c4', 'Blush'), mul('#a9c3d9', 'Sky'), mul('#b8c7a4', 'Sage'), mul('#d8c3a5', 'Oat')];

export const LOOK = {
  // ---- men's tops
  M01: { n: 'Washed heavy tee', d: 'm', t: 'tee', $: 38, ...jersey, cut: top({ neck: 'crew', slv: 0.36, slvW: 0.85, fit: 0.85, len: 1.12, flareTop: 0.02 }) },
  M02: { n: 'Ribbed tank', d: 'm', t: 'tank', $: 24, ...jersey, cut: top({ nk: [0.088, 0.13, 0.05], slv: 0, inset: 0.045, fit: 0.22, len: 0.95 }), dyes: [mul('#8f9aa6', 'Slate'), mul('#9c6b52', 'Clay'), mul('#7d8a68', 'Olive')] },
  M03: { n: 'Rugby stripe polo', d: 'm', t: 'shirt', $: 64, ...jersey, cut: top({ neck: 'polo', slvW: 0.5, fit: 0.66, len: 1.05, cuff: 1 }), dyes: [hue(150, 'Burgundy', 1.1, 1.1), hue(-80, 'Forest', 1, 1.1)] },
  M04: { n: 'Waffle henley', d: 'm', t: 'tee', $: 46, ...jersey, cut: top({ nk: [0.08, 0.055, 0.02], slvW: 0.42, fit: 0.5, len: 1.08, cuff: 1 }), dyes: [hue(110, 'Dusk blue', 1.3), hue(-70, 'Rust', 1.7), mul('#fff', 'Bone')].slice(0, 2) },
  M05: { n: 'Red check flannel', d: 'm', t: 'shirt', $: 58, ...twill, f: 'Brushed cotton', cut: top({ neck: 'shirt', slvW: 0.42, fit: 0.52, len: 1.12 }), dyes: [hue(215, 'Blue check', 0.9, 1.1), hue(125, 'Green check', 0.8, 1.1)] },
  M06: { n: 'Oxford shirt', d: 'm', t: 'shirt', $: 62, ...poplin, cut: top({ neck: 'shirt', slvW: 0.4, fit: 0.45, len: 1.12 }), dyes: [mul('#aac4e4', 'Blue'), mul('#ecc4c8', 'Pink'), mul('#5b6a86', 'Navy')] },
  M07: { n: 'Grey pullover hoodie', d: 'm', t: 'hoodie', $: 72, ...fleece, cut: top({ neck: 'hood', hood: true, slvW: 0.72, fit: 0.82, len: 0.96, cinch: 1, cuff: 1 }), dyes: [mul('#8fa6c4', 'Storm blue'), mul('#b98a7a', 'Terracotta'), mul('#8ea288', 'Moss'), mul('#66626a', 'Charcoal')] },
  M08: { n: 'Cocoa zip hoodie', d: 'm', t: 'hoodie', $: 78, ...fleece, cut: coat({ neck: 'hood', hood: true, slvW: 0.7, fit: 0.8, len: 0.96, cinch: 1, cuff: 1 }), dyes: [hue(200, 'Midnight', 1.6), hue(110, 'Pine', 1.4)] },
  M09: { n: 'Indigo trucker', d: 'm', t: 'jacket', $: 118, ...denim, cut: coat({ neck: 'shirt', slvW: 0.42, fit: 0.52, len: 0.86, stiff: 1 }) },
  M10: { n: 'Varsity jacket', d: 'm', t: 'jacket', $: 164, ...wool, cut: coat({ neck: 'stand', slvW: 0.6, fit: 0.64, len: 0.9, cinch: 1, cuff: 1, stiff: 1 }), dyes: [hue(80, 'Navy', 1.4, 1.1), hue(-150, 'Maroon', 1.5, 1.1)] },
  M11: { n: 'Biker jacket', d: 'm', t: 'jacket', $: 248, ...leather, cut: coat({ neck: 'shirt', collarSize: 1.4, slvW: 0.38, fit: 0.45, len: 0.82, stiff: 1 }) },
  M12: { n: 'Shearling aviator', d: 'm', t: 'jacket', $: 320, r: 0.92, sh: 0.18, f: 'Shearling', cut: coat({ neck: 'shirt', collarSize: 1.7, slvW: 0.55, fit: 0.62, len: 0.9, thick: 0.9, stiff: 1 }), dyes: [hue(-14, 'Cognac', 1.4, 0.9), hue(170, 'Slate', 0.6)] },
  // ---- men's bottoms
  M13: { n: 'Light baggy jeans', d: 'm', t: 'jeans', $: 74, ...denim, cut: legs({ legShape: 'baggy', fit: 0.75 }) },
  M14: { n: 'Ripped black jeans', d: 'm', t: 'jeans', $: 79, ...denim, cut: legs({ legShape: 'baggy', fit: 0.55 }) },
  M15: { n: 'Raw indigo jeans', d: 'm', t: 'jeans', $: 88, ...denim, cut: legs({ legShape: 'straight', fit: 0.55 }) },
  M16: { n: 'Olive cargo pants', d: 'm', t: 'trousers', $: 76, ...twill, cut: legs({ legShape: 'baggy', fit: 0.6 }), dyes: [hue(-45, 'Sand', 0.9, 1.35), hue(120, 'Navy', 1.1, 0.9)] },
  M17: { n: 'Pleated wool trousers', d: 'm', t: 'trousers', $: 98, ...wool, cut: legs({ legShape: 'wide', fit: 0.5 }), dyes: [mul('#b49a80', 'Taupe'), mul('#7f8fb0', 'Ink')] },
  M18: { n: 'Khaki chinos', d: 'm', t: 'trousers', $: 66, ...twill, cut: legs({ legShape: 'straight', fit: 0.42 }), dyes: [mul('#7f8b6c', 'Olive'), mul('#6e7a98', 'Navy'), mul('#a86f55', 'Brick')] },
  M19: { n: 'Grey sweatpants', d: 'm', t: 'trousers', $: 52, ...fleece, cut: legs({ legShape: 'jogger', fit: 0.8 }), dyes: [mul('#6b6870', 'Charcoal'), mul('#9db0c8', 'Haze'), mul('#c9a5a0', 'Rose')] },
  M20: { n: 'Side stripe track pants', d: 'm', t: 'trousers', $: 58, ...nylon, r: 0.66, cut: legs({ legShape: 'wide', fit: 0.5 }) },
  M21: { n: 'Brown corduroys', d: 'm', t: 'trousers', $: 84, ...twill, r: 0.94, sh: 0.2, f: 'Corduroy', cut: legs({ legShape: 'wide', fit: 0.5 }), dyes: [hue(95, 'Forest', 0.8), hue(-18, 'Wine', 1.2)] },
  M22: { n: 'Washed denim shorts', d: 'm', t: 'shorts', $: 54, ...denim, cut: legs({ legShape: 'baggy', fit: 0.85, len: 1.85 }) },
  M23: { n: 'Khaki cargo shorts', d: 'm', t: 'shorts', $: 48, ...twill, cut: legs({ legShape: 'wide', fit: 0.6, len: 1.85 }), dyes: [mul('#7f8b6c', 'Olive'), mul('#77777f', 'Graphite')] },
  M24: { n: 'Mesh court shorts', d: 'm', t: 'shorts', $: 36, ...nylon, r: 0.7, cut: legs({ legShape: 'wide', fit: 0.7, len: 1.72 }), dyes: [hue(-120, 'Royal', 1, 1.1), hue(150, 'Bottle green', 0.9)] },
  // ---- women's tops
  W01: { n: 'Ribbed baby tee', d: 'w', t: 'tee', $: 28, ...jersey, cut: top({ nk: [0.076, 0.05, 0.014], slv: 0.2, slvW: 0.06, fit: 0.04, len: 0.72 }), dyes: [...NEUTRAL, mul('#5a5358', 'Soft black')] },
  W02: { n: 'Square neck tank', d: 'w', t: 'tank', $: 26, ...jersey, cut: top({ nk: [0.07, 0.07, 0.03], strap: 0.03, slv: 0, inset: 0.012, fit: 0.02, len: 0.76 }) },
  W03: { n: 'Pussy-bow blouse', d: 'w', t: 'blouse', $: 72, ...satin, cut: top({ neck: 'stand', nk: [0.066, 0.045, 0.012], slvW: 0.42, slvShape: 'balloon', cuff: 1, fit: 0.34, len: 0.9, bow: undefined }), dyes: [hue(135, 'Rose satin', 1, 1.05), hue(-60, 'Mint', 0.9), hue(195, 'Champagne', 0.8, 1.15)] },
  W04: { n: 'Ribbed wrap top', d: 'w', t: 'tee', $: 44, ...knit, cut: top({ nk: [0.092, 0.17, 0.02], neck: 'v', slvW: 0.12, fit: 0.05, len: 0.62 }), dyes: [hue(-150, 'Powder blue', 0.9), hue(110, 'Pistachio', 0.7), hue(-60, 'Lilac', 1)] },
  W05: { n: 'Cable cardigan', d: 'w', t: 'cardigan', $: 86, ...knit, cut: coat({ neck: 'v', nk: [0.072, 0.17, 0.016], open: 'button', slvW: 0.6, fit: 0.55, len: 0.72, cinch: 1, cuff: 1, thick: 0.7 }), dyes: [mul('#e3a9b4', 'Strawberry'), mul('#9db4cf', 'Cornflower'), mul('#a9b98f', 'Matcha')] },
  W06: { n: 'Off-shoulder knit', d: 'w', t: 'jumper', $: 58, ...knit, cut: top({ off: 0.03, slvW: 0.42, slvShape: 'balloon', cuff: 1, fit: 0.06, len: 0.62 }), dyes: [hue(-120, 'Cobalt', 0.9), hue(150, 'Emerald', 0.8), hue(-38, 'Berry', 0.9)] },
  W07: { n: 'Lilac zip hoodie', d: 'w', t: 'hoodie', $: 68, ...fleece, cut: coat({ neck: 'hood', hood: true, slvW: 0.62, fit: 0.66, len: 0.86, cinch: 1, cuff: 1 }), dyes: [hue(70, 'Bubblegum', 1.1), hue(-65, 'Baby blue', 1.1), hue(-160, 'Matcha', 0.9)] },
  W08: { n: 'Chunky turtleneck', d: 'w', t: 'jumper', $: 82, ...knit, cut: top({ neck: 'turtle', slvW: 0.9, fit: 0.95, len: 1.02, cuff: 1, thick: 0.8 }), dyes: [mul('#c98f86', 'Terracotta'), mul('#8f9a86', 'Sage'), mul('#7e7678', 'Mocha grey')] },
  W09: { n: 'Cropped denim jacket', d: 'w', t: 'jacket', $: 88, ...denim, cut: coat({ neck: 'shirt', slvW: 0.42, fit: 0.42, len: 0.36, stiff: 1 }) },
  W10: { n: 'Fitted biker jacket', d: 'w', t: 'jacket', $: 236, ...leather, cut: coat({ neck: 'shirt', collarSize: 1.35, slvW: 0.2, fit: 0.2, len: 0.66, stiff: 1 }) },
  W11: { n: 'Camel blazer', d: 'w', t: 'blazer', $: 158, ...wool, cut: coat({ neck: 'lapel', nk: [0.074, 0.215, 0.014], lapel: 1, open: 'button', slvW: 0.3, fit: 0.32, len: 1.14, stiff: 1 }), dyes: [hue(175, 'Dove grey', 0.35), hue(-25, 'Rosewood', 1.1, 0.8), hue(185, 'Ink', 1.1, 0.45)] },
  W12: { n: 'Cropped cream puffer', d: 'w', t: 'jacket', $: 142, ...nylon, cut: coat({ neck: 'turtle', slvW: 0.85, fit: 0.78, len: 0.42, cinch: 1, cuff: 1, thick: 2.2 }), dyes: [mul('#e8a4b8', 'Bubblegum'), mul('#96b7dd', 'Ice blue'), mul('#b9a3d8', 'Lavender'), mul('#6b6468', 'Graphite')] },
  // ---- women's bottoms and dresses
  W13: { n: 'Light wide jeans', d: 'w', t: 'jeans', $: 76, ...denim, cut: legs({ legShape: 'wide', fit: 0.5 }) },
  W14: { n: 'Black flare jeans', d: 'w', t: 'jeans', $: 72, ...denim, cut: legs({ legShape: 'flare', fit: 0.1 }) },
  W15: { n: 'Olive parachute cargos', d: 'w', t: 'trousers', $: 68, ...nylon, r: 0.72, cut: legs({ legShape: 'baggy', fit: 0.7 }), dyes: [hue(150, 'Dusty lilac', 0.7, 1.3), hue(-55, 'Sand', 0.8, 1.4)] },
  W16: { n: 'Pleated wide trousers', d: 'w', t: 'trousers', $: 84, ...wool, cut: legs({ legShape: 'wide', fit: 0.55 }), dyes: [mul('#8a8f9e', 'Pewter'), mul('#a98a76', 'Mocha'), mul('#5b5a63', 'Soft black')] },
  W17: { n: 'Plaid pleated mini', d: 'w', t: 'skirt', $: 48, ...wool, cut: skirt({ len: 1.14, flare: 0.42, full: 0.45, pleats: 13 }), dyes: [hue(130, 'Cherry plaid', 1.5, 1.3), hue(-85, 'Forest plaid', 1, 1.2)] },
  W18: { n: 'Denim maxi skirt', d: 'w', t: 'skirt', $: 66, ...denim, cut: skirt({ len: 2.74, flare: 0.1, full: 0.06, stiff: 1 }) },
  W19: { n: 'Tiered cotton maxi', d: 'w', t: 'skirt', $: 62, ...poplin, cut: skirt({ len: 2.74, flare: 0.17, full: 0.55 }), dyes: [mul('#e0a7a0', 'Peach'), mul('#9ab3cf', 'Sky'), mul('#8f8a92', 'Smoke')] },
  W20: { n: 'Black satin midi', d: 'w', t: 'skirt', $: 58, ...satin, cut: skirt({ len: 2.5, flare: 0.14, full: 0.34 }) },
  W21: { n: 'Corset skater dress', d: 'w', t: 'dress', $: 92, ...twill, cut: dress({ nk: [0.07, 0.07, 0.03], strap: 0.03, slv: 0, inset: 0.012, fit: 0, len: 1.42, flare: 0.5, full: 0.7 }), dyes: [hue(-140, 'Royal', 1), hue(-40, 'Fuchsia', 1), hue(140, 'Emerald', 0.8)] },
  W22: { n: 'Puff sleeve floral dress', d: 'w', t: 'dress', $: 104, ...poplin, cut: dress({ neck: 'square', nk: [0.104, 0.1, 0.07], slv: 0.2, slvW: 0.85, slvShape: 'puff', fit: 0.05, len: 2.7, flare: 0.22, full: 0.5 }), dyes: [hue(130, 'Rose floral', 1), hue(-100, 'Meadow floral', 0.9), hue(60, 'Lilac floral', 1)] },
  W23: { n: 'Emerald satin gown', d: 'w', t: 'dress', $: 186, ...satin, cut: dress({ nk: [0.07, 0.07, 0.03], strap: 0.03, slv: 0, inset: 0.012, fit: 0, len: 2.96, flare: 0.1, full: 0.22, sheath: true }), dyes: [hue(-155, 'Ruby', 1.3, 1.2), hue(75, 'Sapphire', 1.3, 1.1)] },
  W24: { n: 'Ribbed maxi dress', d: 'w', t: 'dress', $: 78, ...knit, cut: dress({ nk: [0.082, 0.055, 0.018], slv: 1, slvW: 0.05, fit: 0, len: 2.9, flare: 0.025, full: 0.05, sheath: true }) },
  // ---- more fashion
  M25: { n: 'Cobalt windbreaker', d: 'm', t: 'jacket', $: 92, ...nylon, cut: coat({ neck: 'hood', hood: true, slvW: 0.6, fit: 0.66, len: 0.98, cinch: 1, cuff: 1 }), dyes: [hue(130, 'Signal red', 0.95), hue(-100, 'Emerald', 0.8), hue(160, 'Tangerine', 0.9, 1.2)] },
  M26: { n: 'Dragon tee', d: 'm', t: 'tee', $: 52, ...jersey, cut: top({ neck: 'crew', slv: 0.4, slvW: 0.85, fit: 0.85, len: 1.15 }) },
  M27: { n: 'Belted trench', d: 'm', t: 'coat', $: 226, ...twill, cut: coat({ neck: 'lapel', nk: [0.072, 0.15, 0.014], lapel: 1, open: 'button', slvW: 0.42, fit: 0.42, len: 2.35, flareTop: 0.02, belt: 1, stiff: 1 }), dyes: [hue(170, 'Storm', 0.5, 0.8), hue(70, 'Olive', 0.7, 0.75)] },
  M28: { n: 'Pinstripe jersey', d: 'm', t: 'shirt', $: 48, ...jersey, r: 0.75, cut: top({ nk: [0.076, 0.1, 0.02], neck: 'v', slv: 0.42, slvW: 0.7, fit: 0.68, len: 1.14 }), dyes: [mul('#f0c9b0', 'Peach'), mul('#b8cbe6', 'Sky')] },
  M29: { n: 'Utility vest', d: 'm', t: 'vest', $: 74, ...twill, cut: coat({ neck: 'v', nk: [0.074, 0.17, 0.016], slv: 0, inset: 0.0, fit: 0.5, len: 0.98, stiff: 1 }), dyes: [hue(-40, 'Sand', 0.9, 1.5), hue(150, 'Graphite', 0.3)] },
  M30: { n: 'Grey cargo jorts', d: 'm', t: 'shorts', $: 62, ...denim, cut: legs({ legShape: 'baggy', fit: 0.7, len: 1.92 }) },
  W25: { n: 'Cropped bomber', d: 'w', t: 'jacket', $: 98, ...nylon, cut: coat({ neck: 'stand', slvW: 0.75, fit: 0.66, len: 0.46, cinch: 1, cuff: 1 }), dyes: [hue(-120, 'Midnight', 1), hue(130, 'Army', 0.6, 1.1)] },
  W26: { n: 'Lace trim blouse', d: 'w', t: 'blouse', $: 64, ...poplin, cut: top({ nk: [0.094, 0.13, 0.03], neck: 'v', slvW: 0.4, slvShape: 'balloon', cuff: 1, fit: 0.12, len: 0.7 }), dyes: [mul('#f0c6ce', 'Rose milk'), mul('#cfc3e6', 'Lavender milk'), mul('#5a5560', 'Noir')] },
  W27: { n: 'Denim overalls', d: 'w', t: 'overalls', $: 86, ...denim, cut: legs({ bib: 1, legShape: 'wide', fit: 0.45, len: 2.92 }) },
  W28: { n: 'Lilac tennis skirt', d: 'w', t: 'skirt', $: 42, ...twill, cut: skirt({ len: 1.18, flare: 0.44, full: 0.45, pleats: 13 }), dyes: [hue(75, 'Pink', 1.1), hue(-60, 'Sky', 1), hue(-140, 'Mint', 0.9), hue(140, 'Butter', 0.9)] },
  W29: { n: 'Gold sequin mini', d: 'w', t: 'dress', $: 134, r: 0.3, sh: 0.2, f: 'Sequins', metal: 0.35, cut: dress({ nk: [0.07, 0.07, 0.03], strap: 0.03, slv: 0, inset: 0.012, fit: 0.03, len: 1.4, flare: 0.02, full: 0.03, sheath: true }), dyes: [hue(-60, 'Rose gold', 0.7), hue(170, 'Silver', 0.12, 1.15), hue(-115, 'Magenta', 0.9)] },
  W30: { n: 'Wool wrap coat', d: 'w', t: 'coat', $: 238, ...wool, cut: coat({ neck: 'lapel', nk: [0.074, 0.2, 0.014], lapel: 1, open: 'button', slvW: 0.45, fit: 0.42, len: 2.6, belt: 1, stiff: 1 }), dyes: [hue(0, 'Camel', 2.2, 1.9), hue(170, 'Slate', 1, 1.1)] },
  // ---- streetwear
  M31: { n: 'Thorn print hoodie', d: 'm', t: 'hoodie', $: 96, ...fleece, cut: top({ neck: 'hood', hood: true, slvW: 0.76, fit: 0.86, len: 0.98, cinch: 1, cuff: 1 }) },
  M32: { n: 'Checker racing jacket', d: 'm', t: 'jacket', $: 284, ...leather, cut: coat({ neck: 'stand', slvW: 0.52, fit: 0.56, len: 0.86, cinch: 1, stiff: 1 }), dyes: [hue(-130, 'Blue racer', 0.9), hue(140, 'British green', 0.7, 0.9)] },
  M33: { n: 'Mohair stripe sweater', d: 'm', t: 'jumper', $: 98, ...knit, f: 'Mohair', cut: top({ neck: 'crew', slvW: 0.82, fit: 0.86, len: 0.94, cinch: 0.6, cuff: 1, thick: 0.9 }), dyes: [hue(-90, 'Rust stripe', 1.1), hue(110, 'Blue stripe', 1), hue(-140, 'Berry stripe', 1)] },
  M34: { n: 'Star patch jeans', d: 'm', t: 'jeans', $: 108, ...denim, cut: legs({ legShape: 'baggy', fit: 0.85 }) },
  M35: { n: 'Rust puffer vest', d: 'm', t: 'vest', $: 112, ...nylon, cut: coat({ neck: 'turtle', slv: 0, inset: -0.012, fit: 0.72, len: 0.94, thick: 2.4 }), dyes: [hue(195, 'Cobalt', 0.9), hue(100, 'Forest', 0.7), hue(-28, 'Cherry', 1)] },
  M36: { n: 'Black parachute cargos', d: 'm', t: 'trousers', $: 84, ...nylon, r: 0.66, cut: legs({ legShape: 'baggy', fit: 0.85 }) },
  W31: { n: 'Blue track jacket', d: 'w', t: 'jacket', $: 72, ...nylon, r: 0.66, cut: coat({ neck: 'stand', slvW: 0.75, fit: 0.62, len: 0.52, cinch: 1, cuff: 1 }), dyes: [hue(115, 'Candy pink', 1), hue(-75, 'Mint', 0.8), hue(150, 'Cherry', 1.4, 0.8)] },
  W32: { n: 'Crochet bell top', d: 'w', t: 'blouse', $: 68, ...knit, f: 'Crochet', cut: top({ nk: [0.092, 0.17, 0.03], neck: 'v', slvW: 0.55, slvShape: 'bell', fit: 0.05, len: 0.4 }), dyes: [mul('#f0b6b8', 'Coral'), mul('#b9cfe4', 'Shell blue')] },
  W33: { n: 'Chain pleat mini', d: 'w', t: 'skirt', $: 64, ...denim, cut: skirt({ len: 1.12, flare: 0.4, full: 0.45, pleats: 11 }) },
  W34: { n: 'Pink cargo jeans', d: 'w', t: 'jeans', $: 82, ...denim, cut: legs({ legShape: 'baggy', fit: 0.8 }), dyes: [hue(-130, 'Washed blue', 0.9), hue(120, 'Moss', 0.7), hue(-60, 'Grape', 0.9)] },
  W35: { n: 'Racer stripe dress', d: 'w', t: 'dress', $: 74, ...jersey, r: 0.72, cut: dress({ neck: 'stand', slv: 0, inset: 0.004, fit: 0.02, len: 1.42, flare: 0.03, full: 0.03, sheath: true }), dyes: [hue(-130, 'Royal', 1), hue(130, 'Bottle green', 0.8)] },
  W36: { n: 'Faux fur coat', d: 'w', t: 'coat', $: 264, r: 1, sh: 0.3, f: 'Faux fur', cut: coat({ neck: 'lapel', nk: [0.076, 0.16, 0.014], lapel: 1, open: 'button', slv: 0.86, slvW: 0.85, fit: 0.85, len: 1.95, thick: 1.6 }), dyes: [hue(0, 'Honey', 1.3, 2.6), hue(170, 'Silver fox', 0.35, 2.4)] },
  // ---- everyday pieces
  W37: { n: 'Soft cotton tee', d: 'w', t: 'tee', $: 26, ...jersey, plain: 1, cut: top({ neck: 'crew', slv: 0.24, slvW: 0.26, fit: 0.22, len: 0.9, rib: [0, 0, 0.013, 0], stitch: [0.017, 0.015, 0, 0] }), dyes: [mul('#ffffff', 'Olive'), mul('#e6d2f0', 'Plum grey')].slice(1) },
  M37: { n: 'Everyday white tee', d: 'm', t: 'tee', $: 24, ...jersey, plain: 1, cut: top({ neck: 'crew', slv: 0.28, slvW: 0.4, fit: 0.42, len: 0.98, rib: [0, 0, 0.014, 0], stitch: [0.018, 0.016, 0, 0] }), dyes: [mul('#76795f', 'Olive'), mul('#3c4356', 'Navy'), mul('#a8584a', 'Brick'), mul('#8fa3b8', 'Dusk')] },
  W38: { n: 'Mid-blue straight jeans', d: 'w', t: 'jeans', $: 82, ...denim, cut: legs({ legShape: 'straight', fit: 0.24 }) },
  M38: { n: 'Dark-blue straight jeans', d: 'm', t: 'jeans', $: 84, ...denim, cut: legs({ legShape: 'straight', fit: 0.4 }) },
  W39: { n: 'Rose garden midi dress', d: 'w', t: 'dress', $: 118, ...poplin, print: 'rose', every: 0.6, cut: dress({ neck: 'square', nk: [0.104, 0.115, 0.07], slv: 0.3, slvW: 0.8, slvShape: 'puff', fit: 0.05, len: 2.62, flare: 0.3, full: 0.6 }) },
};

const WEAVE = { Denim: 'denim', 'Heavy fleece': 'fleece', 'Wool knit': 'wool', Mohair: 'wool', Crochet: 'cotton', Satin: 'silk', Leather: 'leather', Nylon: 'nylon', Wool: 'wool', Corduroy: 'cotton', 'Faux fur': 'wool', Shearling: 'fleece', Sequins: 'sequin' };
/** the spec a garment is sewn from; dye: index into its colourways, 0 is the photograph as taken */
export const photoSpec = (code, dye = 0, o) => { const L = LOOK[code]; return { ph: code, ...L.cut, fabric: WEAVE[L.f] || 'cotton', colors: ['#ffffff'], stitch: L.cut.stitch || [0, 0, 0, 0], thick: L.cut.thick, pockets: 'none', dye: typeof dye === 'object' ? dye : dye ? L.dyes?.[dye - 1] : null, ...o }; };
export const CODES = Object.keys(LOOK);
