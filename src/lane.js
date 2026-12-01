// ===================================================================== Snowy Lane: hand-painted storybook scenery (the style preview map)
// Everything here is drawn in code: painted canvas textures (washes, dry-brush strokes, grain) on soft, matte (Lambert) materials,
// so the world reads like a painted animation background. Built once; parts that share a material are merged into one draw.
const LaneScene = (() => {
  // a seeded random, so the lane looks the same every time and for everyone
  let S = 20261130;
  const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + rnd() * (b - a);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // ---------------------------------------------------------------- painted textures
  const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  // a lighter (k > 0, toward warm cream) or darker (k < 0, toward cool shadow) version of a colour
  const tone = (h, k, a = 1) => {
    let [r, g, b] = hexRGB(h);
    if (k > 0) { r += (255 - r) * k; g += (248 - g) * k; b += (228 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k * 0.7; }
    return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  };
  function tex(w, h, draw, opts = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
    return t;
  }
  // draw something 9 times around the tile, so repeated textures have no seams
  const tiled = (g, w, h, f) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
  // soft blotches of slightly lighter and darker paint
  function wash(g, w, h, base, n, size, alpha, wrap = true) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = size * (0.5 + rnd()), k = (rnd() - 0.5) * 0.4, a = alpha * (0.5 + rnd());
      const paint = () => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, tone(base, k, a)); gr.addColorStop(1, tone(base, k, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
      if (wrap) tiled(g, w, h, paint); else paint();
    }
  }
  // dry-brush strokes
  function brush(g, w, h, base, n, len, width, alpha, angle = null, jit = 0.3, wrap = true) {
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, a = angle === null ? rnd() * Math.PI : angle + (rnd() - 0.5) * 0.5, l = len * (0.5 + rnd());
      const col = tone(base, (rnd() - 0.5) * jit * 2, alpha * (0.5 + rnd())), lw = width * (0.5 + rnd()), bx = (rnd() - 0.5) * l * 0.3, by = (rnd() - 0.5) * l * 0.3;
      const paint = () => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + bx, y + Math.sin(a) * l * 0.5 + by, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
      if (wrap) tiled(g, w, h, paint); else paint();
    }
  }
  const T = {};
  function makeTextures() {
    // vertical planks: dusty rose and reddish brown, grain, knots, worn light edges, dark gaps, nails
    T.planks = tex(512, 512, (g, w, h) => {
      const cols = ['#b5857c', '#a5726c', '#bf9486', '#ad7b73', '#9b6a66', '#b98a7c', '#a37270', '#b48b80'], pw = w / 8;
      for (let i = 0; i < 8; i++) {
        const x = i * pw, c = cols[i]; g.fillStyle = c; g.fillRect(x, 0, pw, h);
        for (let k = 0; k < 8; k++) { g.strokeStyle = tone(c, -0.22 - rnd() * 0.18, 0.32); g.lineWidth = 1 + rnd() * 2; g.beginPath(); let gx = x + 5 + rnd() * (pw - 10); g.moveTo(gx, 0); for (let y = 0; y <= h; y += 24) { gx += (rnd() - 0.5) * 3.5; g.lineTo(gx, y); } g.stroke(); }
        if (rnd() < 0.7) { const kx = x + pw * rr(0.3, 0.7), ky = rnd() * h; g.fillStyle = tone(c, -0.42, 0.7); g.beginPath(); g.ellipse(kx, ky, 4 + rnd() * 3, 7 + rnd() * 5, 0, 0, TAU); g.fill(); g.strokeStyle = tone(c, -0.3, 0.45); g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, ky, 9, 16, 0, 0, TAU); g.stroke(); }
        g.fillStyle = tone(c, 0.22, 0.55); g.fillRect(x + 2, 0, 4, h);
        g.fillStyle = tone(c, -0.22, 0.5); g.fillRect(x + pw - 8, 0, 4, h);
        g.fillStyle = '#4a2f31'; g.fillRect(x + pw - 4, 0, 4, h);
        g.fillStyle = '#4a3a38'; for (const ny of [h * 0.06, h * 0.56]) { const yy = ny + rnd() * 8; g.beginPath(); g.arc(x + pw / 2 - 6, yy, 2.4, 0, TAU); g.arc(x + pw / 2 + 6, yy, 2.4, 0, TAU); g.fill(); }
      }
      wash(g, w, h, '#b5857c', 14, 120, 0.13); brush(g, w, h, '#c99a8a', 140, 46, 3, 0.1, Math.PI / 2);
    });
    // faded yellow plaster for the half-timbered gables
    T.plaster = tex(256, 256, (g, w, h) => { g.fillStyle = '#e6cf8c'; g.fillRect(0, 0, w, h); wash(g, w, h, '#e6cf8c', 22, 60, 0.35); brush(g, w, h, '#f0dc9e', 160, 26, 4, 0.16); brush(g, w, h, '#c9ad6a', 50, 18, 2, 0.12); });
    // dark weathered beams
    T.beam = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#6b4a37'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 26; k++) { g.strokeStyle = tone('#6b4a37', rr(-0.4, 0.2), 0.4); g.lineWidth = rr(1, 3); g.beginPath(); let y = rnd() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) { y += (rnd() - 0.5) * 4; g.lineTo(x, y); } g.stroke(); }
      wash(g, w, h, '#6b4a37', 10, 50, 0.25);
    });
    // shingles: staggered rows of rounded tiles in reddish browns, each with a shadowed lower edge
    T.shingles = tex(512, 512, (g, w, h) => {
      g.fillStyle = '#5e3127'; g.fillRect(0, 0, w, h);
      const rows = 12, rh = h / rows, cols = ['#8e4b3b', '#9a5641', '#7f4234', '#a45f45', '#8a4a3d', '#965244'];
      for (let r = rows; r >= -1; r--) {
        const y = r * rh, off = (r % 2) * 0.5, n = 9, sw = w / n;
        for (let i = -1; i <= n; i++) {
          const x = (i + off) * sw + rr(-3, 3), c = cols[(rnd() * cols.length) | 0], dy = rr(-2, 3);
          tiled(g, w, h, () => {
            g.fillStyle = c; g.beginPath(); g.moveTo(x + 2, y - rh * 0.4); g.lineTo(x + sw - 2, y - rh * 0.4); g.lineTo(x + sw - 3, y + rh * 0.62 + dy); g.quadraticCurveTo(x + sw / 2, y + rh * 0.92 + dy, x + 3, y + rh * 0.62 + dy); g.closePath(); g.fill();
            g.strokeStyle = tone(c, -0.45, 0.8); g.lineWidth = 3; g.beginPath(); g.moveTo(x + sw - 3, y + rh * 0.62 + dy); g.quadraticCurveTo(x + sw / 2, y + rh * 0.92 + dy, x + 3, y + rh * 0.62 + dy); g.stroke();
            g.fillStyle = tone(c, 0.2, 0.35); g.fillRect(x + 5, y - rh * 0.3, sw * 0.35, 4);
          });
        }
      }
      wash(g, w, h, '#8e4b3b', 16, 90, 0.18); brush(g, w, h, '#b06a50', 90, 30, 3, 0.1, 0);
    });
    // weathered grey-brown wood for fences, posts and the gate
    T.wood = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#8b7666'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 30; k++) { g.strokeStyle = tone('#8b7666', rr(-0.4, 0.25), 0.4); g.lineWidth = rr(1, 3); g.beginPath(); let x = rnd() * w; g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) { x += (rnd() - 0.5) * 5; g.lineTo(x, y); } g.stroke(); }
      wash(g, w, h, '#8b7666', 12, 60, 0.25); brush(g, w, h, '#a89382', 60, 30, 2, 0.15, Math.PI / 2);
    });
    // twisted bark: long ridges and furrows (mapped round and along the trunk, so they spiral with it)
    T.bark = tex(256, 512, (g, w, h) => {
      g.fillStyle = '#6a574a'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 46; k++) { const dark = k % 2; g.strokeStyle = dark ? tone('#6a574a', rr(-0.5, -0.3), 0.6) : tone('#6a574a', rr(0.1, 0.3), 0.45); g.lineWidth = dark ? rr(2, 5) : rr(3, 7); let x = rnd() * w; const pts = []; for (let y = -20; y <= h + 20; y += 28) { x += (rnd() - 0.5) * 9; pts.push([x, y]); } tiled(g, w, h, () => { g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke(); }); }
      for (let k = 0; k < 5; k++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = tone('#6a574a', -0.5, 0.7); g.beginPath(); g.ellipse(x, y, 7, 12, 0, 0, TAU); g.fill(); g.strokeStyle = tone('#6a574a', 0.2, 0.5); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 12, 18, 0, 0, TAU); g.stroke(); }
      wash(g, w, h, '#6a574a', 14, 70, 0.22);
    });
    // fresh snow: warm white, cool blue-grey hollows, soft strokes
    T.snow = tex(256, 256, (g, w, h) => { g.fillStyle = '#f5f1ea'; g.fillRect(0, 0, w, h); wash(g, w, h, '#dfe4ee', 16, 60, 0.45); wash(g, w, h, '#fffaf0', 12, 50, 0.6); brush(g, w, h, '#d5dcea', 60, 40, 5, 0.12, 0.2); });
    // the snowy ground: big soft drifts, long blue-grey wind lines, a few sparkles
    T.ground = tex(512, 512, (g, w, h) => {
      g.fillStyle = '#f1ece2'; g.fillRect(0, 0, w, h);
      wash(g, w, h, '#d7dde9', 22, 120, 0.4); wash(g, w, h, '#fbf4e6', 16, 100, 0.55);
      brush(g, w, h, '#cdd5e4', 90, 90, 6, 0.12, 0.08, 0.2); brush(g, w, h, '#ffffff', 60, 60, 5, 0.25, 0.1, 0.1);
      g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(0.6, 1.6), 0, TAU); g.fill(); }
    });
    // one cobblestone (tinted per stone): a lit top-left, a shaded rim, a crack or two, speckles
    T.cobble = tex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(46, 42, 6, 64, 64, 80); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#e9e2e0'); gr.addColorStop(1, '#a99c9c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      brush(g, w, h, '#ffffff', 40, 20, 3, 0.18, null, 0.3, false);
      g.strokeStyle = 'rgba(70,50,60,0.55)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let k = 0; k < 2; k++) { let x = rr(20, 108), y = rr(20, 108); g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += rr(-16, 16); y += rr(-16, 16); g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = 'rgba(80,60,70,0.25)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(0.5, 2), 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(60,40,50,0.35)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
    });
    // the mortar under the cobbles, dusted with snow
    T.mortar = tex(256, 256, (g, w, h) => { g.fillStyle = '#6c5b67'; g.fillRect(0, 0, w, h); wash(g, w, h, '#7d6c77', 18, 40, 0.4); g.fillStyle = 'rgba(245,240,234,0.55)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(0.8, 3), 0, TAU); g.fill(); } });
    // field stone (foundation, chimney, steps, the well): irregular grey-mauve stones in dark mortar
    T.stone = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#5e5358'; g.fillRect(0, 0, w, h);
      const cols = ['#9a8f93', '#8a7f86', '#a69a9a', '#958a8c', '#a89c95'];
      for (let row = 0, y = 0; y < h; row++) { const rh = rr(30, 44); for (let x = (row % 2) * -22; x < w; ) { const sw = rr(38, 64), c = cols[(rnd() * cols.length) | 0], xx = x, yy = y; tiled(g, w, h, () => { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(xx + 3, yy + 3, sw - 6, rh - 6, 10) : g.rect(xx + 3, yy + 3, sw - 6, rh - 6); g.fill(); g.fillStyle = tone(c, 0.25, 0.5); g.fillRect(xx + 8, yy + 6, sw * 0.4, 4); g.fillStyle = tone(c, -0.3, 0.5); g.fillRect(xx + 6, yy + rh - 9, sw - 12, 4); }); x += sw; } y += rh; }
      wash(g, w, h, '#8a7f86', 10, 60, 0.18);
    });
    // a green planked door with a Z brace
    T.door = tex(256, 512, (g, w, h) => {
      const c = '#6f8d55'; g.fillStyle = c; g.fillRect(0, 0, w, h);
      for (let i = 1; i < 4; i++) { g.fillStyle = '#3f5232'; g.fillRect(i * w / 4 - 2, 0, 4, h); }
      for (let k = 0; k < 30; k++) { g.strokeStyle = tone(c, rr(-0.3, 0.2), 0.3); g.lineWidth = rr(1, 2.5); g.beginPath(); let x = rnd() * w; g.moveTo(x, 0); for (let y = 0; y <= h; y += 40) { x += (rnd() - 0.5) * 4; g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = '#5f7a49'; g.fillRect(10, h * 0.18, w - 20, 34); g.fillRect(10, h * 0.78, w - 20, 34);
      g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.atan2(h * 0.6, w - 20)); g.fillRect(-h * 0.36, -16, h * 0.72, 32); g.restore();
      g.strokeStyle = '#3f5232'; g.lineWidth = 3; g.strokeRect(10, h * 0.18, w - 20, 34); g.strokeRect(10, h * 0.78, w - 20, 34);
      wash(g, w, h, c, 10, 80, 0.25); brush(g, w, h, '#a9c08a', 40, 40, 3, 0.18, Math.PI / 2, 0.3, false);
    });
    // shutters: green boards with a little cut-out diamond
    T.shutter = tex(128, 256, (g, w, h) => {
      const c = '#7b9a5c'; g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 1; i < 3; i++) { g.fillStyle = '#4b5f3a'; g.fillRect(i * w / 3 - 1.5, 0, 3, h); }
      g.fillStyle = '#5f7a47'; g.fillRect(0, 26, w, 18); g.fillRect(0, h - 44, w, 18);
      g.fillStyle = '#2e2a26'; g.beginPath(); g.moveTo(w / 2, h * 0.34); g.lineTo(w / 2 + 12, h * 0.42); g.lineTo(w / 2, h * 0.5); g.lineTo(w / 2 - 12, h * 0.42); g.closePath(); g.fill();
      g.strokeStyle = '#3b4a2e'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); wash(g, w, h, c, 8, 50, 0.25, false);
    });
    // warm lit windows (unlit material: they glow), with a soft curtain on each side
    T.glass = tex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(64, 70, 6, 64, 64, 90); gr.addColorStop(0, '#fbe7a8'); gr.addColorStop(0.55, '#f2c477'); gr.addColorStop(1, '#c98a52'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(196,120,120,0.75)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(34, 0); g.quadraticCurveTo(20, 60, 30, 128); g.lineTo(0, 128); g.fill(); g.beginPath(); g.moveTo(128, 0); g.lineTo(94, 0); g.quadraticCurveTo(108, 60, 98, 128); g.lineTo(128, 128); g.fill();
      brush(g, w, h, '#fff1c2', 30, 20, 3, 0.25, null, 0.2, false);
    });
    // the gate's sign board; the lettering goes on once the hand-lettering font has loaded
    T.sign = tex(512, 128, (g, w, h) => { paintSign(g, w, h); });
    // fir needles: muted green with short dark and light strokes
    T.needles = tex(256, 256, (g, w, h) => { g.fillStyle = '#62805f'; g.fillRect(0, 0, w, h); brush(g, w, h, '#4c684d', 380, 14, 2.5, 0.55, Math.PI / 2, 0.2); brush(g, w, h, '#86a07f', 200, 10, 2, 0.4, Math.PI / 2, 0.2); wash(g, w, h, '#62805f', 10, 60, 0.25); });
    // crate boards: light painted planks, a dark frame and a diagonal brace, worn corners
    T.crate = tex(256, 256, (g, w, h) => {
      const c = '#b9895b'; g.fillStyle = c; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) { g.fillStyle = tone(c, rr(-0.12, 0.12)); g.fillRect(0, y + 2, w, 60); g.fillStyle = '#5a3b24'; g.fillRect(0, y, w, 3); }
      for (let k = 0; k < 30; k++) { g.strokeStyle = tone(c, rr(-0.35, 0.1), 0.35); g.lineWidth = rr(1, 2); g.beginPath(); let y = rnd() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) { y += (rnd() - 0.5) * 3; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = '#6f4a2c'; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22);
      g.lineWidth = 20; g.beginPath(); g.moveTo(20, h - 20); g.lineTo(w - 20, 20); g.stroke();
      g.strokeStyle = 'rgba(240,215,170,0.45)'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#3e2a1d'; for (const [x, y] of [[11, 11], [w - 11, 11], [11, h - 11], [w - 11, h - 11]]) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
      wash(g, w, h, c, 10, 60, 0.22, false);
    });
    // barrel staves
    T.staves = tex(256, 128, (g, w, h) => { const c = '#9a6a45'; g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.fillStyle = tone(c, rr(-0.15, 0.15)); g.fillRect(i * w / 10 + 1, 0, w / 10 - 2, h); g.fillStyle = '#4e321f'; g.fillRect(i * w / 10, 0, 2, h); } wash(g, w, h, c, 8, 40, 0.2); });
    // the sky: dusty beige, lighter at the horizon, soft painted clouds low down
    T.sky = tex(512, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfae98'); gr.addColorStop(0.32, '#d2c2a8'); gr.addColorStop(0.47, '#e8dcc4'); gr.addColorStop(0.5, '#efe5cf'); gr.addColorStop(1, '#efe5cf'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { const x = rnd() * w, y = h * rr(0.3, 0.46), r = rr(14, 40); tiled(g, w, 0, () => { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, 'rgba(250,244,232,0.75)'); c.addColorStop(0.6, 'rgba(236,226,212,0.4)'); c.addColorStop(1, 'rgba(220,210,200,0)'); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * 2.2, r, 0, 0, TAU); g.fill(); }); }
      brush(g, w, h * 0.45, '#cdbda4', 60, 60, 6, 0.08, 0.05, 0.2);
    });
    // a soft round shadow, and a soft rounded rectangle one, for where things meet the snow
    T.blob = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    T.flake = tex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
    for (const k in T) T[k].wrapS = T[k].wrapT = k === 'sky' || k === 'sign' || k === 'blob' || k === 'flake' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    T.sky.wrapS = THREE.RepeatWrapping;
  }
  // the sign's lettering follows the arch of the board
  function paintSign(g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#8e8070'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 24; k++) { g.strokeStyle = tone('#8e8070', rr(-0.35, 0.2), 0.45); g.lineWidth = rr(1, 3); g.beginPath(); let y = rnd() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 40) { y += (rnd() - 0.5) * 3; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(70,55,45,0.6)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    const text = 'DOODLE LANE', n = text.length;
    g.fillStyle = '#2f2826'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${Math.round(h * 0.58)}px "Gochi Hand", Georgia, serif`;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, x = w * (0.1 + 0.8 * f), arch = Math.sin(f * Math.PI);
      g.save(); g.translate(x, h * 0.6 - arch * h * 0.12); g.rotate((f - 0.5) * -0.5); g.fillText(text[i], 0, 0); g.restore();
    }
  }

  // ---------------------------------------------------------------- geometry helpers
  const parts = new Map();   // material -> list of geometries, merged into one mesh each at the end
  const put = (mat, geo) => { if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(geo); return geo; };
  function boxG(x0, x1, y0, y1, z0, z1, seg = 1) { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), seg, seg, seg); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; }
  // textures in world units, projected along each face's main axis (so neighbouring pieces line up)
  function planarUV(g, s, ox = 0, oy = 0) {
    const P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) {
      const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      let u, v; if (ny >= nx && ny >= nz) { u = x; v = z; } else if (nx >= nz) { u = z; v = y; } else { u = x; v = y; }
      uv[i * 2] = u * s + ox; uv[i * 2 + 1] = v * s + oy;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const warp = (g, f) => { const P = g.attributes.position, v = V3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v); P.setXYZ(i, v.x, v.y, v.z); } return g; };
  // a beam (box) from point a to point b
  function beamG(a, b, w, d) {
    const len = a.distanceTo(b), g = new THREE.BoxGeometry(w, len, d); g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3().subVectors(b, a).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a, q, V3(1, 1, 1))); return g;
  }
  // a surface from a function f(u, v, out) over a grid
  function sheet(f, nu, nv, uvScale = [1, 1]) {
    const pos = [], uv = [], idx = [], p = V3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv, p); pos.push(p.x, p.y, p.z); uv.push(i / nu * uvScale[0], j / nv * uvScale[1]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // a tube along a path with a varying radius: branches, roots, trunks, logs, rails of snow
  function tubeG(pts, radius, radial = 8, o = {}) {
    const n = pts.length, pos = [], uv = [], idx = [], Tg = V3(), N = V3(), B = V3(), prev = V3();
    for (let i = 0; i < n; i++) {
      const p = pts[i]; Tg.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      if (i === 0) { prev.set(Math.abs(Tg.y) < 0.9 ? 0 : 1, Math.abs(Tg.y) < 0.9 ? 1 : 0, 0); }
      N.copy(prev).addScaledVector(Tg, -prev.dot(Tg)); if (N.lengthSq() < 1e-8) N.set(1, 0, 0); N.normalize(); prev.copy(N); B.crossVectors(Tg, N);
      const t = i / (n - 1), r = radius(t);
      for (let k = 0; k <= radial; k++) {
        const a = k / radial * TAU, rr2 = r * (1 + (o.ridge || 0) * Math.sin(a * (o.ridges || 7) + t * (o.spiral || 0)) + (o.lump || 0) * Math.sin(a * 3 + t * 17));
        const c = Math.cos(a), s = Math.sin(a);
        pos.push(p.x + (N.x * c + B.x * s) * rr2, p.y + (N.y * c + B.y * s) * rr2 * (o.flatY || 1), p.z + (N.z * c + B.z * s) * rr2);
        uv.push(k / radial * (o.uRep || 1) + t * (o.twistUV || 0), t * (o.vRep || 1));
      }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < radial; k++) { const a = i * (radial + 1) + k, b = a + 1, c = a + radial + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V3(...p) : p)).getPoints(n);
  // a rounded lump of snow (a squashed, slightly uneven sphere)
  function lumpG(x, y, z, rx, ry, rz, seg = 10) {
    const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg - 4));
    warp(g, v => { const k = 1 + 0.08 * Math.sin(v.x * 5 + v.z * 3) + 0.05 * Math.sin(v.y * 7); v.x *= rx * k; v.y *= ry * k; v.z *= rz * k; v.x += x; v.y += y; v.z += z; });
    g.computeVertexNormals(); return g;
  }
  function merge(list) {
    const gs = list.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g.index ? g.toNonIndexed() : g; });
    let n = 0; for (const g of gs) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of gs) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    G.computeBoundingSphere(); return G;
  }

  // ---------------------------------------------------------------- materials
  let MAT = null;
  function makeMaterials() {
    const L = (map, o = {}) => new THREE.MeshLambertMaterial({ map, color: '#ffffff', dithering: true, ...o });
    MAT = {
      planks: L(T.planks), plaster: L(T.plaster), beam: L(T.beam), shingles: L(T.shingles, { side: THREE.DoubleSide }), under: L(T.beam, { side: THREE.DoubleSide, color: '#b9a090' }),
      snow: L(T.snow, { side: THREE.DoubleSide }), wood: L(T.wood), bark: L(T.bark), stone: L(T.stone), door: L(T.door), shutter: L(T.shutter),
      glass: new THREE.MeshBasicMaterial({ map: T.glass }), sign: L(T.sign), needles: L(T.needles, { side: THREE.DoubleSide }), staves: L(T.staves),
      iron: L(null, { color: '#4b4852' }), coal: L(null, { color: '#2e2b2f' }), carrot: L(null, { color: '#e38a3f' }), scarf: L(T.plaster, { color: '#c9727a' }),
      wreath: L(T.needles, { color: '#7f9a6c' }), berry: L(null, { color: '#b6403f' }), ice: new THREE.MeshLambertMaterial({ color: '#dceaf5', emissive: new THREE.Color('#5f7894'), transparent: true, opacity: 0.85 }),
      lamp: new THREE.MeshBasicMaterial({ color: '#ffd98a' }), ground: L(T.ground), mortar: L(T.mortar),
    };
    T.ground.repeat.set(1, 1);
  }

  // ---------------------------------------------------------------- the cottage
  // everything on the cottage shares one gentle warp, so walls lean, beams bow and openings stay true to the walls around them
  const houseWarp = v => {
    const hgt = Math.max(0, v.y);
    v.x += Math.sin(v.y * 0.8 + v.z * 0.35) * 0.05 + hgt * 0.01;
    v.z += Math.sin(v.x * 0.6 + v.y * 0.7) * 0.035;
    v.y += Math.sin(v.x * 0.7 + 0.4) * 0.03 * (hgt / 6);
  };
  const HW = 5.5, HZ0 = -14.5, HZ1 = -7.5, WALL = 3.3, TH = 0.3;
  // a wall with rectangular openings, as panels of planks (axis 'x': runs along x at z = face; 'z': along z at x = face)
  function wallG(axis, a0, a1, y0, y1, face, inward, holes, mat = MAT.planks, uv = 0.5) {
    const xs = [a0, a1]; for (const h of holes) xs.push(h[0], h[1]); xs.sort((p, q) => p - q);
    const t0 = face, t1 = face + inward * TH;
    const slab = (s0, s1, b0, b1) => { if (s1 - s0 < 1e-3 || b1 - b0 < 1e-3) return; const g = axis === 'x' ? boxG(s0, s1, b0, b1, Math.min(t0, t1), Math.max(t0, t1)) : boxG(Math.min(t0, t1), Math.max(t0, t1), b0, b1, s0, s1); put(mat, warp(planarUV(g, uv), houseWarp)); };
    for (let i = 0; i < xs.length - 1; i++) {
      const s0 = xs[i], s1 = xs[i + 1], mid = (s0 + s1) / 2, h = holes.find(o => mid > o[0] && mid < o[1]);
      if (!h) slab(s0, s1, y0, y1); else { slab(s0, s1, y0, h[2]); slab(s0, s1, h[3], y1); }
    }
  }
  // a local frame on a wall: x along the wall, y up, z out of it
  const frameOn = (axis, along, y, face, out) => {
    const m = new THREE.Matrix4();
    if (axis === 'x') m.makeRotationY(out > 0 ? 0 : Math.PI); else m.makeRotationY(out > 0 ? Math.PI / 2 : -Math.PI / 2);
    m.setPosition(axis === 'x' ? V3(along, y, face) : V3(face, y, along)); return m;
  };
  const placed = (mat, g, m, uvs) => { g.applyMatrix4(m); if (uvs) planarUV(g, uvs); return put(mat, warp(g, houseWarp)); };
  // a recessed window: lit glass set back in the wall, a cross of glazing bars, a frame, a sill with snow on it, shutters left ajar
  function windowAt(axis, along, sill, face, out, w, h) {
    const m = frameOn(axis, along, sill, face, out);
    placed(MAT.glass, new THREE.PlaneGeometry(w, h).translate(0, h / 2, -0.17), m);
    placed(MAT.beam, boxG(-0.025, 0.025, 0, h, -0.17, -0.12), m, 2); placed(MAT.beam, boxG(-w / 2, w / 2, h * 0.52, h * 0.58, -0.17, -0.12), m, 2);
    for (const [x0, x1, y0, y1] of [[-w / 2 - 0.1, -w / 2 + 0.02, -0.05, h + 0.08], [w / 2 - 0.02, w / 2 + 0.1, -0.05, h + 0.08], [-w / 2 - 0.12, w / 2 + 0.12, h - 0.02, h + 0.14]]) placed(MAT.beam, boxG(x0, x1, y0, y1, -0.02, 0.06), m, 2);
    placed(MAT.wood, boxG(-w / 2 - 0.16, w / 2 + 0.16, -0.12, 0, -0.1, 0.2), m, 2);
    placed(MAT.snow, lumpG(0, 0.03, 0.06, w / 2 + 0.12, 0.08, 0.13), m);
    for (const sd of [-1, 1]) {
      const sh = boxG(0, w / 2 + 0.04, 0, h, 0, 0.05), ang = sd * rr(0.25, 0.6);
      sh.applyMatrix4(new THREE.Matrix4().makeRotationY(sd > 0 ? -ang : ang + Math.PI).setPosition(sd * (w / 2 + 0.1), rr(-0.03, 0.03), 0.02));
      placed(MAT.shutter, sh, m);
    }
  }
  function cottage() {
    // stone footing, slightly proud of the walls
    put(MAT.stone, warp(planarUV(boxG(-HW - 0.1, HW + 0.1, -0.1, 0.34, HZ0 - 0.1, HZ1 + 0.1), 0.6), houseWarp));
    // the walls, with a door and windows at the front, windows on the sides and back
    wallG('x', -HW, HW, 0.32, WALL, HZ1, -1, [[-0.68, 0.68, 0.32, 2.52], [2.65, 3.95, 1.15, 2.35], [-3.95, -2.65, 1.15, 2.35]]);
    wallG('x', -HW, HW, 0.32, WALL, HZ0, 1, [[1.9, 3.1, 1.2, 2.3], [-3.1, -1.9, 1.2, 2.3]]);
    wallG('z', HZ0 + TH, HZ1 - TH, 0.32, WALL, -HW, 1, [[-11.6, -10.4, 1.2, 2.3]]);
    wallG('z', HZ0 + TH, HZ1 - TH, 0.32, WALL, HW, -1, [[-11.6, -10.4, 1.2, 2.3]]);
    windowAt('x', 3.3, 1.15, HZ1, 1, 1.3, 1.2); windowAt('x', -3.3, 1.15, HZ1, 1, 1.3, 1.2);
    windowAt('x', 2.5, 1.2, HZ0, -1, 1.2, 1.1); windowAt('x', -2.5, 1.2, HZ0, -1, 1.2, 1.1);
    windowAt('z', -11, 1.2, HW, 1, 1.2, 1.1); windowAt('z', -11, 1.2, -HW, -1, 1.2, 1.1);
    // the door, set back in its frame, with a wreath
    const dm = frameOn('x', 0, 0.32, HZ1, 1);
    placed(MAT.door, boxG(-0.62, 0.62, 0, 2.18, -0.2, -0.12), dm);
    for (const [x0, x1, y0, y1] of [[-0.8, -0.62, 0, 2.32], [0.62, 0.8, 0, 2.32], [-0.84, 0.84, 2.18, 2.42]]) placed(MAT.beam, boxG(x0, x1, y0, y1, -0.05, 0.07), dm, 2);
    placed(MAT.coal, new THREE.SphereGeometry(0.05, 8, 6).translate(0.42, 1.05, -0.08), dm);
    placed(MAT.wreath, new THREE.TorusGeometry(0.22, 0.075, 8, 18).translate(0, 1.72, -0.06), dm);
    for (const sd of [-1, 1]) placed(MAT.berry, new THREE.ConeGeometry(0.06, 0.16, 6).rotateZ(sd * 2.3).translate(sd * 0.07, 1.48, -0.04), dm);
    placed(MAT.berry, new THREE.SphereGeometry(0.05, 8, 6).translate(0, 1.52, -0.03), dm);
    // corner posts and the plate beam on top of the walls
    for (const [x, z] of [[-HW, HZ0], [HW, HZ0], [-HW, HZ1], [HW, HZ1]]) put(MAT.beam, warp(planarUV(boxG(x - 0.17, x + 0.17, 0.3, WALL + 0.1, z - 0.17, z + 0.17), 1), houseWarp));
    put(MAT.beam, warp(planarUV(boxG(-HW - 0.18, HW + 0.18, WALL - 0.12, WALL + 0.12, HZ1 - 0.04, HZ1 + 0.1), 1), houseWarp));
    put(MAT.beam, warp(planarUV(boxG(-HW - 0.18, HW + 0.18, WALL - 0.12, WALL + 0.12, HZ0 - 0.1, HZ0 + 0.04), 1), houseWarp));
    // the side gables: plaster triangles with half-timbering, a little window up top
    for (const sd of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(-3.6, 0); sh.lineTo(3.6, 0); sh.lineTo(0, 3.05); sh.closePath();
      { const hole = new THREE.Path(); hole.moveTo(-0.3, 1.45); hole.lineTo(-0.3, 2.0); hole.lineTo(0.3, 2.0); hole.lineTo(0.3, 1.45); hole.closePath(); sh.holes.push(hole); }
      const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false }); gg.rotateY(Math.PI / 2); gg.translate(sd * HW - (sd > 0 ? 0.24 : 0), WALL + 0.1, -11);
      put(MAT.plaster, warp(planarUV(gg, 0.7), houseWarp));
      const x = sd * (HW + 0.03), b = (a, c) => put(MAT.beam, warp(planarUV(beamG(V3(x, a[1], a[0]), V3(x, c[1], c[0]), 0.1, 0.2), 1.2), houseWarp));
      b([-14.4, WALL + 0.2], [-11, WALL + 3.1]); b([-7.6, WALL + 0.2], [-11, WALL + 3.1]); b([-11, WALL + 0.1], [-11, WALL + 1.4]); b([-13.4, WALL + 0.15], [-12, WALL + 1.6]); b([-8.6, WALL + 0.15], [-10, WALL + 1.6]);
      windowAt('z', -11, WALL + 1.55, sd * (HW + 0.02), sd, 0.6, 0.55);
    }
    // the main roof: curved, sagging slopes of shingles on a thick edge, with a deep blanket of snow
    const roof = (side, u, v, out) => {
      const x = -6.25 + u * 12.5, zE = -11 + side * 4.25, z = zE + (-11 - zE) * v;
      const y = 3.18 + 3.3 * v - 0.22 * Math.sin(Math.PI * v) + 0.16 * Math.pow(1 - v, 3) - 0.2 * Math.sin(Math.PI * u) * v - 0.07 * Math.sin(Math.PI * u) * (1 - v);
      return out.set(x, y, z);
    };
    for (const side of [1, -1]) {
      put(MAT.shingles, warp(sheet((u, v, o) => roof(side, u, v, o), 30, 14, [6.2, 2.7]), houseWarp));
      put(MAT.under, warp(sheet((u, v, o) => roof(side, u, v, o).add(V3(0, -0.2, 0)), 20, 8, [6, 2]), houseWarp));
      put(MAT.beam, warp(sheet((u, v, o) => roof(side, u, 0, o).add(V3(0, -0.22 * v, 0)), 30, 1, [6, 0.2]), houseWarp));
      for (const u of [0, 1]) put(MAT.beam, warp(sheet((a, v, o) => roof(side, u, a, o).add(V3(0, -0.24 * v, 0)), 14, 1, [3, 0.2]), houseWarp));
      snowCap((u, v, o) => roof(side, u, v, o), side, 'x');
    }
    // the front gable over the porch: its own curved roof, half-timbered plaster face, a small window, bargeboards
    const cross = (side, u, v, out) => {
      const z = -4.85 - u * 5.6, x = side * 3.45 * (1 - v);
      const y = 3.0 + 2.95 * v - 0.18 * Math.sin(Math.PI * v) + 0.12 * Math.pow(1 - v, 3) - 0.12 * Math.sin(Math.PI * u) * v + 0.05 * (1 - u) * (1 - v);
      return out.set(x, y, z);
    };
    for (const side of [1, -1]) {
      put(MAT.shingles, warp(sheet((u, v, o) => cross(side, u, v, o), 18, 12, [2.8, 2.2]), houseWarp));
      put(MAT.under, warp(sheet((u, v, o) => cross(side, u, v, o).add(V3(0, -0.2, 0)), 12, 6, [3, 2]), houseWarp));
      put(MAT.beam, warp(sheet((u, v, o) => cross(side, u, 0, o).add(V3(0, -0.22 * v, 0)), 18, 1, [3, 0.2]), houseWarp));
      put(MAT.beam, warp(sheet((a, v, o) => cross(side, 0, a, o).add(V3(0, -0.3 * v + 0.04, 0.06)), 12, 1, [3, 0.2]), houseWarp));
      snowCap((u, v, o) => cross(side, u, v, o), side, 'z');
    }
    {
      const sh = new THREE.Shape(); sh.moveTo(-3.2, 0); sh.lineTo(3.2, 0); sh.lineTo(0, 2.85); sh.closePath();
      { const hole = new THREE.Path(); hole.moveTo(-0.33, 1.1); hole.lineTo(-0.33, 1.75); hole.lineTo(0.33, 1.75); hole.lineTo(0.33, 1.1); hole.closePath(); sh.holes.push(hole); }
      const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }); gg.translate(0, 3.0, -5.42);
      put(MAT.plaster, warp(planarUV(gg, 0.7), houseWarp));
      const z = -5.2, b = (a, c, w = 0.12) => put(MAT.beam, warp(planarUV(beamG(V3(a[0], a[1], z), V3(c[0], c[1], z), w, 0.16), 1.2), houseWarp));
      b([-3.3, 3.0], [3.3, 3.0], 0.26); b([-3.15, 3.05], [0, 5.85]); b([3.15, 3.05], [0, 5.85]); b([0, 3.05], [0, 3.95]); b([0, 5.0], [0, 5.8]); b([-2.6, 3.1], [-0.6, 4.1]); b([2.6, 3.1], [0.6, 4.1]);
      windowAt('x', 0, 4.1, -5.2, 1, 0.65, 0.65);
      // a lantern hanging under the gable
      put(MAT.iron, warp(boxG(-0.02, 0.02, 2.62, 3.0, -6.3, -6.26), houseWarp)); put(MAT.lamp, warp(boxG(-0.12, 0.12, 2.35, 2.62, -6.4, -6.16), houseWarp)); put(MAT.iron, warp(new THREE.ConeGeometry(0.2, 0.16, 4).rotateY(Math.PI / 4).translate(0, 2.7, -6.28), houseWarp));
    }
    // the porch: a plank floor, stone steps, two crooked posts with knee braces
    put(MAT.planks, warp(planarUV(boxG(-3.15, 3.15, 0, 0.3, -7.5, -5.1), 0.5, 0.3), houseWarp));
    put(MAT.beam, warp(planarUV(boxG(-3.2, 3.2, 0.12, 0.32, -5.14, -5.04), 1), houseWarp));
    put(MAT.stone, planarUV(boxG(-1.4, 1.4, 0, 0.2, -5.1, -4.75), 0.8)); put(MAT.stone, planarUV(boxG(-1.6, 1.6, 0, 0.1, -4.75, -4.4), 0.8));
    for (const sd of [-1, 1]) {
      const x = sd * 2.9, base = V3(x, 0.3, -5.35), pts = curve([[x, 0.3, -5.35], [x + sd * 0.05, 1.3, -5.33], [x - sd * 0.03, 2.2, -5.37], [x + sd * 0.02, 3.0, -5.35]], 10);
      put(MAT.wood, tubeG(pts, t => 0.17 - 0.03 * t, 9, { ridge: 0.06, ridges: 5, spiral: 4, vRep: 2 }));
      put(MAT.wood, beamG(V3(x, 2.35, -5.35), V3(x - sd * 0.75, 2.97, -5.35), 0.1, 0.12));
      put(MAT.snow, lumpG(x + sd * 0.15, 0.32, -5.25, 0.35, 0.1, 0.3));
    }
    // a stone chimney with a snow cap; smoke comes out of it
    put(MAT.stone, warp(planarUV(boxG(2.9, 3.8, 4.6, 7.7, -12.8, -11.9), 0.6), v => { v.x += (v.y - 4.6) * 0.03; houseWarp(v); }));
    put(MAT.stone, warp(planarUV(boxG(2.8, 3.9, 7.6, 7.8, -12.9, -11.8), 0.6), v => { v.x += (v.y - 4.6) * 0.03; houseWarp(v); }));
    put(MAT.snow, lumpG(3.45, 7.86, -12.35, 0.62, 0.16, 0.62));
    chimneyTop.set(3.45, 8.1, -12.35);
    // drifts piled against the walls and a mailbox by the steps
    for (let i = 0; i < 16; i++) { const f = rnd(); const [x, z] = i % 4 === 0 ? [-HW - 0.15, rr(HZ0, HZ1)] : i % 4 === 1 ? [HW + 0.15, rr(HZ0, HZ1)] : i % 4 === 2 ? [rr(-HW, HW), HZ0 - 0.15] : [f < 0.5 ? rr(-HW, -3.3) : rr(3.3, HW), HZ1 + 0.15]; put(MAT.snow, lumpG(x, 0.02, z, rr(0.5, 0.9), rr(0.25, 0.45), rr(0.4, 0.7))); }
    put(MAT.wood, beamG(V3(-3.9, 0, -4.4), V3(-3.92, 1.05, -4.42), 0.1, 0.1));
    put(MAT.shutter, boxG(-4.12, -3.68, 1.05, 1.35, -4.62, -4.12)); put(MAT.snow, lumpG(-3.9, 1.38, -4.37, 0.3, 0.08, 0.3));
  }
  const chimneyTop = V3();
  // thick, rounded snow on a roof slope: deepest in the middle, tapering to the gable ends, a rolled lip over the eave with icicles under it
  const icicles = [];
  function snowCap(roofF, side, along) {
    const p = V3(), q = V3();
    const depth = (u, v) => 0.3 * sstep(0, 0.07, u) * sstep(1, 0.93, u) * (0.82 + 0.18 * Math.sin(u * 23 + side) * Math.sin(v * 7 + u * 5)) * (1 - 0.25 * v);
    put(MAT.snow, warp(sheet((u, v, o) => roofF(u, v, o).add(q.set(0, depth(u, v), 0)), 30, 10, [5, 2]), houseWarp));
    // the lip: a rounded roll of snow along the eave, sagging a little past it
    const lip = [];
    for (let i = 0; i <= 30; i++) { const u = i / 30; roofF(u, 0, p); roofF(u, 0.08, q); const out = V3().subVectors(p, q).setY(0).normalize(); lip.push(V3().copy(p).addScaledVector(out, 0.06).add(V3(0, 0.1, 0))); }
    put(MAT.snow, warp(tubeG(lip, t => 0.19 * (sstep(0, 0.06, t) * sstep(1, 0.94, t)) + 0.015, 10, { lump: 0.12 }), houseWarp));
    for (let i = 0; i < 14; i++) { const u = rr(0.06, 0.94); roofF(u, 0, p); roofF(u, 0.08, q); const out = V3().subVectors(p, q).setY(0).normalize(); const at = V3().copy(p).addScaledVector(out, 0.06); houseWarp(at); icicles.push([at.x, at.y - 0.05, at.z, rr(0.18, 0.6), rr(0.035, 0.06)]); }
  }

  // ---------------------------------------------------------------- the path: individual cobbles, a little raised, tilted and tinted each
  const pathX = z => 0.35 * Math.sin(z * 0.22) * sstep(-4, 2, z);
  const pathW = z => 2.7 + 0.35 * sstep(8, 15, z) + 0.15 * Math.sin(z * 0.9);
  function path() {
    const stones = [];
    const COLS = ['#a87a7a', '#957088', '#9a5f52', '#7d5d6e', '#b08b86', '#8a6f75', '#a2726a', '#8c7d84'];
    let row = 0;
    for (let z = -4.3; z < 23.4; z += 0.31, row++) {
      const w = pathW(z), x0 = pathX(z) - w / 2;
      let x = x0 + (row % 2) * 0.22 - 0.1;
      while (x < x0 + w) {
        const sw = rr(0.36, 0.62), cx = x + sw / 2;
        if (cx > x0 + 0.05 && cx < x0 + w - 0.05) stones.push({ x: cx, z: z + rr(-0.03, 0.03), w: sw - 0.05, d: rr(0.24, 0.28), h: rr(0.05, 0.1), y: rr(0.0, 0.035), ry: rr(-0.1, 0.1), rx: rr(-0.04, 0.04), rz: rr(-0.04, 0.04), c: COLS[(rnd() * COLS.length) | 0], k: rr(-0.12, 0.12) });
        x += sw;
      }
    }
    // the mortar bed under them
    const bed = sheet((u, v, o) => { const z = -4.5 + v * 28; const w = pathW(z) + 0.1; return o.set(pathX(z) + (u - 0.5) * w, 0.012, z); }, 4, 90, [1.5, 28]);
    put(MAT.mortar, bed);
    // snow banked along both edges of the path, lumpy and uneven
    for (let z = -3.8; z < 23; z += rr(0.7, 1.2)) for (const sd of [-1, 1]) { if (z > 14.4 && z < 15.6) continue; const x = pathX(z) + sd * (pathW(z) / 2 + rr(0.25, 0.45)); put(MAT.snow, lumpG(x, 0.0, z, rr(0.4, 0.7), rr(0.16, 0.34), rr(0.55, 0.9), 10)); }
    return stones;
  }
  // a rounded block shape for cobbles and wall stones
  function roundedBox(r = 0.22, sg = [4, 3, 4]) {
    const g = new THREE.BoxGeometry(1, 1, 1, sg[0], sg[1], sg[2]), P = g.attributes.position, v = V3(), c = V3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); c.set(clamp(v.x, -0.5 + r, 0.5 - r), clamp(v.y, -0.5 + r, 0.5 - r), clamp(v.z, -0.5 + r, 0.5 - r)); v.sub(c); if (v.lengthSq() > 0) v.normalize().multiplyScalar(r); v.add(c); P.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }

  // ---------------------------------------------------------------- the gate, the fences, low stone walls
  function gate() {
    for (const sd of [-1, 1]) {
      const x = sd * 2.35, pts = curve([[x, -0.1, 15], [x + sd * 0.08, 1.2, 15.05], [x - sd * 0.06, 2.4, 14.95], [x + sd * 0.03, 3.7, 15]], 14);
      put(MAT.wood, tubeG(pts, t => 0.27 - 0.07 * t + 0.08 * Math.pow(1 - t, 6), 10, { ridge: 0.08, ridges: 5, spiral: 7, vRep: 3 }));
      put(MAT.snow, lumpG(x, 3.75, 15, 0.27, 0.16, 0.27));
      for (let i = 0; i < 3; i++) put(MAT.snow, lumpG(x + rr(-0.4, 0.4), 0, 15 + rr(-0.5, 0.5), rr(0.4, 0.7), rr(0.2, 0.35), rr(0.4, 0.6), 10));
    }
    // the arched sign board
    const sh = new THREE.Shape(), arc = x => 0.32 * (1 - (x / 2.75) ** 2);
    sh.moveTo(-2.75, 0); for (let i = 0; i <= 20; i++) { const x = -2.75 + i * 5.5 / 20; sh.lineTo(x, arc(x)); } sh.lineTo(2.75, 0.62); for (let i = 20; i >= 0; i--) { const x = -2.75 + i * 5.5 / 20; sh.lineTo(x, arc(x) + 0.66 + 0.03 * Math.sin(x * 4)); } sh.closePath();
    const board = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false });
    // front and back faces carry the painted sign (u across the board, v up it)
    const P = board.attributes.position, U = board.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + 2.75) / 5.5, (P.getY(i) - arc(P.getX(i))) / 0.66);
    board.translate(0, 2.88, 15.06); put(MAT.sign, board);
    put(MAT.wood, beamG(V3(-2.6, 2.9, 15.02), V3(2.6, 2.9, 15.02), 0.14, 0.16));
    const top = []; for (let i = 0; i <= 24; i++) { const x = -2.7 + i * 5.4 / 24; top.push(V3(x, 2.88 + arc(x) + 0.7, 15.12)); }
    put(MAT.snow, tubeG(top, t => 0.11 * sstep(0, 0.05, t) * sstep(1, 0.95, t) + 0.02, 8, { lump: 0.18, flatY: 0.8 }));
    for (let i = 0; i < 9; i++) { const x = rr(-2.4, 2.4); icicles.push([x, 2.88 + arc(x) - 0.02, 15.12 + rr(-0.05, 0.05), rr(0.12, 0.42), rr(0.025, 0.045)]); }
  }
  function fence(b) {
    const alongX = b.w > b.d, a0 = alongX ? b.minX : b.minZ, a1 = alongX ? b.maxX : b.maxZ, c = alongX ? b.cz : b.cx;
    const P = (a, y, off = 0) => alongX ? V3(a, y, c + off) : V3(c + off, y, a);
    const posts = []; for (let a = a0 + 0.1; a <= a1 + 0.01; a += rr(1.7, 2.3)) posts.push(Math.min(a, a1 - 0.1)); if (posts[posts.length - 1] < a1 - 0.5) posts.push(a1 - 0.1);
    posts.forEach(a => {
      const hgt = rr(1.15, 1.55), lean = V3(rr(-0.08, 0.08), 0, rr(-0.08, 0.08));
      const pts = curve([P(a, -0.1), P(a, hgt * 0.5).add(lean.clone().multiplyScalar(0.5)), P(a, hgt).add(lean)], 6);
      put(MAT.wood, tubeG(pts, t => 0.1 - 0.02 * t, 7, { ridge: 0.08, ridges: 4, vRep: 1.5 }));
      put(MAT.snow, lumpG(pts[pts.length - 1].x, pts[pts.length - 1].y + 0.02, pts[pts.length - 1].z, 0.13, 0.08, 0.13, 8));
      put(MAT.snow, lumpG(pts[0].x, 0, pts[0].z, rr(0.3, 0.5), rr(0.15, 0.28), rr(0.3, 0.5), 8));
    });
    for (let i = 0; i < posts.length - 1; i++) for (const y of [0.45, 0.95]) {
      const p0 = posts[i], p1 = posts[i + 1], sag = rr(0.02, 0.07), tilt = rr(-0.05, 0.05);
      const pts = []; for (let k = 0; k <= 8; k++) { const f = k / 8; pts.push(P(p0 + (p1 - p0) * f, y + tilt * (f - 0.5) * 2 - sag * Math.sin(f * Math.PI), 0.08)); }
      put(MAT.wood, tubeG(pts, () => 0.06, 6, { flatY: 0.75, uRep: 0.5, vRep: 2 }));
      if (y > 0.5 || rnd() < 0.5) put(MAT.snow, tubeG(pts.map(p => p.clone().add(V3(0, 0.07, 0))), t => 0.055 * sstep(0, 0.15, t) * sstep(1, 0.85, t) + 0.01, 6, { flatY: 0.6, lump: 0.2 }));
    }
    shadowStrip(b, 0.9);
  }
  function stoneWall(b, stones) {
    const alongX = b.w > b.d, a0 = alongX ? b.minX : b.minZ, a1 = alongX ? b.maxX : b.maxZ, c = alongX ? b.cz : b.cx, th = Math.min(b.w, b.d);
    for (let course = 0; course < 3; course++) for (let a = a0 + (course % 2) * 0.22; a < a1 - 0.1; ) {
      const len = rr(0.4, 0.66), m = a + len / 2, y = 0.16 + course * 0.28;
      stones.push({ x: alongX ? m : c + rr(-0.04, 0.04), z: alongX ? c + rr(-0.04, 0.04) : m, w: alongX ? len - 0.04 : th * rr(0.9, 1), d: alongX ? th * rr(0.9, 1) : len - 0.04, h: rr(0.26, 0.31), y, ry: rr(-0.06, 0.06), rx: rr(-0.05, 0.05), rz: rr(-0.05, 0.05), c: ['#9a8f93', '#8a7f86', '#a69a9a', '#958a8c', '#a89c95', '#8f8582'][(rnd() * 6) | 0], k: rr(-0.1, 0.1) });
      a += len;
    }
    const pts = []; for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12; pts.push(alongX ? V3(a, 0.95, c) : V3(c, 0.95, a)); }
    put(MAT.snow, tubeG(pts, t => th * 0.48 * sstep(0, 0.08, t) * sstep(1, 0.92, t) + 0.02, 8, { flatY: 0.55, lump: 0.15 }));
    shadowStrip(b, 1);
  }

  // ---------------------------------------------------------------- trees
  function oak(t) {
    const x0 = t.x, z0 = t.z;
    const spine = curve([[x0, -0.3, z0], [x0 + 0.25, 1.1, z0 + 0.1], [x0 - 0.2, 2.3, z0 + 0.3], [x0 + 0.3, 3.4, z0 - 0.15], [x0 + 0.05, 4.3, z0 + 0.1]], 22);
    put(MAT.bark, tubeG(spine, s => 0.6 * Math.pow(1 - s, 0.7) + 0.2 + 0.35 * Math.pow(1 - s, 8), 14, { ridge: 0.09, ridges: 6, spiral: 11, uRep: 1, vRep: 3, twistUV: 0.9 }));
    // roots spreading into the snow
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rr(-0.3, 0.3), l = rr(1.1, 1.7); put(MAT.bark, tubeG(curve([[x0, 0.6, z0], [x0 + Math.cos(a) * l * 0.45, 0.25, z0 + Math.sin(a) * l * 0.45], [x0 + Math.cos(a) * l, -0.05, z0 + Math.sin(a) * l]], 8), s => 0.26 * (1 - s) + 0.04, 8, { ridge: 0.1, ridges: 4, vRep: 1 })); }
    // crooked limbs, each with a twig or two, snow lying along their tops
    const limbs = [[0.55, 0.3, 2.7, 1.1], [0.62, 2.2, 2.4, 1.3], [0.72, 4.1, 2.2, 1.0], [0.8, 1.2, 2.0, 1.6], [0.9, 3.0, 1.8, 1.4], [0.97, 5.2, 1.6, 1.5]];
    for (const [st, ang, len, rise] of limbs) {
      const p0 = spine[Math.round(st * (spine.length - 1))], dir = V3(Math.cos(ang), 0, Math.sin(ang));
      const pts = curve([p0, V3().copy(p0).addScaledVector(dir, len * 0.4).add(V3(0, rise * 0.5, 0)), V3().copy(p0).addScaledVector(dir, len * 0.75).add(V3(rr(-0.3, 0.3), rise * 0.75, rr(-0.3, 0.3))), V3().copy(p0).addScaledVector(dir, len).add(V3(0, rise + rr(-0.2, 0.3), 0))], 12);
      const r0 = 0.34 * (1.2 - st);
      put(MAT.bark, tubeG(pts, s => r0 * (1 - s * 0.82) + 0.025, 9, { ridge: 0.07, ridges: 4, spiral: 6, vRep: 2 }));
      // snow lying along the top of the limb, thick near the trunk, thinning out toward the tip
      put(MAT.snow, tubeG(pts.slice(1, 11).map((p, i) => p.clone().add(V3(0, (r0 * (1 - (i + 1) / 12 * 0.82) + 0.025) * 0.92, 0))), s => (r0 * 0.85 * (1 - s * 0.75) + 0.02) * sstep(0, 0.12, s) * sstep(1, 0.8, s) + 0.01, 8, { flatY: 0.62, lump: 0.22 }));
      for (let k = 0; k < 2; k++) { const q0 = pts[6 + k * 3], d2 = V3(rr(-1, 1), rr(0.3, 0.9), rr(-1, 1)).normalize(), tw = curve([q0, V3().copy(q0).addScaledVector(d2, 0.55), V3().copy(q0).addScaledVector(d2, 1.1).add(V3(rr(-0.2, 0.2), 0.2, rr(-0.2, 0.2)))], 6); put(MAT.bark, tubeG(tw, s => r0 * 0.4 * (1 - s) + 0.014, 6)); put(MAT.snow, tubeG(tw.slice(0, 5).map((p, i) => p.clone().add(V3(0, r0 * 0.4 * (1 - i / 6) * 0.9 + 0.01, 0))), s => (r0 * 0.32 * (1 - s) + 0.012) * sstep(0, 0.2, s), 6, { flatY: 0.6, lump: 0.2 })); }
    }
    put(MAT.snow, lumpG(x0, 0.0, z0, 1.6, 0.35, 1.4, 14));
    blob(x0, z0, 3.2, 3.2, 0.42);
  }
  function fir(b) {
    const s = b.s, x = b.cx, z = b.cz, tiers = [[1.15, 0.55, 2.0], [0.95, 1.5, 1.8], [0.72, 2.4, 1.6], [0.46, 3.25, 1.3]], seg = b.far ? 10 : 18;
    put(MAT.bark, tubeG([V3(x, -0.1, z), V3(x, 0.9 * s, z)], () => 0.17 * s, 7));
    for (const [r, y0, h] of tiers) {
      const R = r * s * 1.05, Y = y0 * s, Hh = h * s;
      const tier = new THREE.LatheGeometry([new THREE.Vector2(0.001, Y + Hh), new THREE.Vector2(R * 0.3, Y + Hh * 0.68), new THREE.Vector2(R * 0.72, Y + Hh * 0.28), new THREE.Vector2(R, Y + 0.02), new THREE.Vector2(R * 0.82, Y - 0.08 * s)], seg);
      warp(tier, v => { const a = Math.atan2(v.z, v.x), k = 1 + 0.12 * Math.sin(a * 9 + y0 * 3); v.x *= k; v.z *= k; if (v.y < Y + 0.1) v.y -= 0.08 * s * (0.5 + 0.5 * Math.sin(a * 9 + y0 * 3)); v.x += x; v.z += z; });
      tier.computeVertexNormals(); put(MAT.needles, tier);
      // snow on the tier: a thick cap with scalloped, drooping edges
      const cap = new THREE.LatheGeometry([new THREE.Vector2(0.001, Y + Hh + 0.06 * s), new THREE.Vector2(R * 0.32, Y + Hh * 0.72 + 0.1 * s), new THREE.Vector2(R * 0.72, Y + Hh * 0.33 + 0.1 * s), new THREE.Vector2(R * 0.88, Y + Hh * 0.12 + 0.05 * s), new THREE.Vector2(R * 0.8, Y + Hh * 0.08)], seg);
      warp(cap, v => { const a = Math.atan2(v.z, v.x), k = 1 + 0.14 * Math.sin(a * 9 + y0 * 3 + 0.3); v.x *= k; v.z *= k; v.x += x; v.z += z; });
      cap.computeVertexNormals(); put(MAT.snow, cap);
    }
    put(MAT.snow, lumpG(x, 0, z, 1.3 * s, 0.3, 1.3 * s, 12));
    blob(x, z, 2.6 * s, 2.6 * s, 0.4);
  }

  // ---------------------------------------------------------------- props
  function well(b) {
    const x = b.cx, z = b.cz;
    const ring = new THREE.LatheGeometry([new THREE.Vector2(0.7, 0), new THREE.Vector2(0.95, 0), new THREE.Vector2(0.97, 0.85), new THREE.Vector2(0.9, 0.95), new THREE.Vector2(0.72, 0.95), new THREE.Vector2(0.7, 0.2)], 22);
    ring.translate(x, 0, z); ring.computeVertexNormals();
    { const P = ring.attributes.position, U = ring.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, Math.atan2(P.getZ(i) - z, P.getX(i) - x) / TAU * 4, P.getY(i) * 1.2); }
    put(MAT.stone, ring);
    put(MAT.coal, new THREE.CircleGeometry(0.71, 18).rotateX(-Math.PI / 2).translate(x, 0.5, z));
    put(MAT.snow, tubeG(Array.from({ length: 25 }, (_, i) => V3(x + Math.cos(i / 24 * TAU) * 0.84, 0.97, z + Math.sin(i / 24 * TAU) * 0.84)), () => 0.13, 8, { flatY: 0.55, lump: 0.25 }));
    for (const sd of [-1, 1]) put(MAT.wood, tubeG([V3(x + sd * 0.85, 0.5, z), V3(x + sd * 0.86, 2.3, z + 0.02)], () => 0.08, 6));
    put(MAT.wood, tubeG([V3(x - 1.0, 1.75, z), V3(x + 1.05, 1.75, z)], () => 0.05, 6));
    put(MAT.wood, tubeG([V3(x, 1.75, z), V3(x, 1.15, z)], () => 0.012, 4));
    put(MAT.staves, new THREE.CylinderGeometry(0.16, 0.13, 0.25, 10).translate(x, 1.02, z));
    const wroof = (sd, u, v, o) => o.set(x - 1.15 + u * 2.3, 2.2 + 0.55 * v - 0.06 * Math.sin(Math.PI * v), z + sd * 0.75 * (1 - v));
    for (const sd of [-1, 1]) { put(MAT.shingles, sheet((u, v, o) => wroof(sd, u, v, o), 8, 4, [1.2, 0.5])); put(MAT.snow, sheet((u, v, o) => wroof(sd, u, v, o).add(V3(0, 0.14 * sstep(0, 0.1, u) * sstep(1, 0.9, u), 0)), 10, 4)); for (let i = 0; i < 3; i++) icicles.push([x + rr(-1, 1), 2.18, z + sd * 0.76, rr(0.12, 0.3), 0.03]); }
    blob(x, z, 2.6, 2.6, 0.4);
  }
  function woodpile(b) {
    const x = b.cx, z = b.cz, L = b.w - 0.2;
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - (row === 3 ? 1 : 0); i++) {
      const y = 0.16 + row * 0.27, zz = z - 0.42 + i * 0.28 + (row % 2) * 0.14;
      if (zz > z + 0.55) continue;
      put(MAT.bark, tubeG([V3(x - L / 2 + rr(-0.1, 0.1), y, zz), V3(x + L / 2 + rr(-0.1, 0.1), y + rr(-0.02, 0.02), zz)], () => rr(0.12, 0.15), 8, { uRep: 1, vRep: 3 }));
      for (const sd of [-1, 1]) put(MAT.wood, new THREE.CircleGeometry(0.13, 10).rotateY(sd * Math.PI / 2).translate(x + sd * (L / 2 + 0.01), y, zz));
    }
    put(MAT.snow, tubeG([V3(x - L / 2, 1.18, z), V3(x, 1.22, z), V3(x + L / 2, 1.18, z)], t => 0.32 * sstep(0, 0.08, t) * sstep(1, 0.92, t) + 0.03, 8, { flatY: 0.45, lump: 0.2 }));
    blob(x, z, b.w + 1, b.d + 1, 0.4);
  }
  function barrel(b) {
    const x = b.cx, z = b.cz, prof = []; for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push(new THREE.Vector2(0.4 + 0.06 * Math.sin(t * Math.PI), t * 1.15)); }
    const g = new THREE.LatheGeometry(prof, 16); g.translate(x, 0, z); g.computeVertexNormals(); put(MAT.staves, g);
    for (const y of [0.15, 0.5, 1.0]) put(MAT.iron, new THREE.TorusGeometry(0.42 + 0.05 * Math.sin(y / 1.15 * Math.PI), 0.025, 6, 20).rotateX(Math.PI / 2).translate(x, y, z));
    put(MAT.wood, new THREE.CircleGeometry(0.4, 16).rotateX(-Math.PI / 2).translate(x, 1.14, z));
    put(MAT.snow, lumpG(x, 1.16, z, 0.4, 0.13, 0.4));
    blob(x, z, 1.4, 1.4, 0.4);
  }
  function snowman(b) {
    const x = b.cx, z = b.cz;
    put(MAT.snow, lumpG(x, 0.5, z, 0.64, 0.56, 0.64, 16)); put(MAT.snow, lumpG(x, 1.18, z, 0.45, 0.42, 0.45, 14)); put(MAT.snow, lumpG(x, 1.7, z, 0.32, 0.31, 0.32, 14));
    for (const sd of [-1, 1]) put(MAT.coal, new THREE.SphereGeometry(0.045, 8, 6).translate(x + sd * 0.1, 1.78, z + 0.28));
    for (const y of [1.0, 1.2, 1.4]) put(MAT.coal, new THREE.SphereGeometry(0.05, 8, 6).translate(x, y, z + 0.44 - (y - 1.2) * 0.05));
    put(MAT.carrot, new THREE.ConeGeometry(0.05, 0.3, 8).rotateX(Math.PI / 2).translate(x, 1.7, z + 0.44));
    for (const sd of [-1, 1]) put(MAT.bark, tubeG(curve([[x + sd * 0.38, 1.25, z], [x + sd * 0.75, 1.45, z + 0.05], [x + sd * 1.0, 1.7, z - 0.05]], 6), t => 0.035 * (1 - t) + 0.01, 5));
    put(MAT.scarf, new THREE.TorusGeometry(0.31, 0.08, 8, 18).rotateX(Math.PI / 2).translate(x, 1.47, z)); put(MAT.scarf, boxG(x + 0.12, x + 0.28, 1.0, 1.45, z + 0.22, z + 0.32));
    put(MAT.coal, new THREE.CylinderGeometry(0.2, 0.22, 0.32, 14).translate(x, 2.06, z)); put(MAT.coal, new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16).translate(x, 1.91, z));
    blob(x, z, 1.8, 1.8, 0.4);
  }
  function lamp(x, z) {
    put(MAT.iron, tubeG([V3(x, 0, z), V3(x, 2.8, z)], t => 0.07 - 0.02 * t, 8));
    put(MAT.iron, tubeG(curve([[x, 2.7, z], [x + 0.3, 3.0, z], [x + 0.55, 2.85, z]], 6), () => 0.035, 6));
    put(MAT.lamp, boxG(x + 0.43, x + 0.67, 2.45, 2.75, z - 0.12, z + 0.12)); put(MAT.iron, new THREE.ConeGeometry(0.22, 0.18, 4).rotateY(Math.PI / 4).translate(x + 0.55, 2.84, z));
    put(MAT.snow, lumpG(x + 0.55, 2.93, z, 0.17, 0.06, 0.17, 8)); put(MAT.snow, lumpG(x, 0, z, 0.5, 0.22, 0.5, 8));
    blob(x, z, 1.2, 1.2, 0.35);
  }
  // little houses beyond the snowbanks, simple and far off, so the lane sits in a village
  function backdrop() {
    for (const [x, z, ry, s] of [[-34, -34, 0.4, 1], [6, -40, -0.1, 1.2], [36, -30, -0.5, 0.9], [-40, 6, 1.3, 1], [40, 12, -1.4, 1.1], [-30, 38, 2.6, 0.9], [30, 40, 3.5, 1]]) {
      const m = new THREE.Matrix4().compose(V3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(s, s, s));
      const b = boxG(-3, 3, 0, 2.6, -2.2, 2.2); b.applyMatrix4(m); put(MAT.planks, planarUV(b, 0.5));
      for (const sd of [-1, 1]) { const r = sheet((u, v, o) => o.set(-3.5 + u * 7, 2.5 + 2.2 * v - 0.15 * Math.sin(Math.PI * v), sd * 2.7 * (1 - v)), 6, 4, [3, 1.5]); r.applyMatrix4(m); put(MAT.shingles, r); const sn = sheet((u, v, o) => o.set(-3.5 + u * 7, 2.5 + 2.2 * v - 0.15 * Math.sin(Math.PI * v) + 0.25, sd * 2.7 * (1 - v)), 6, 4); sn.applyMatrix4(m); put(MAT.snow, sn); }
      const gl = new THREE.PlaneGeometry(0.9, 0.8).translate(0, 1.4, 2.21); gl.applyMatrix4(m); put(MAT.glass, gl);
    }
    for (let i = 0; i < 18; i++) { const a = rnd() * TAU, r = rr(31, 52); fir({ cx: Math.cos(a) * r, cz: Math.sin(a) * r, s: rr(1.2, 2), far: true }); }
  }

  // ---------------------------------------------------------------- the ground, the sky, contact shadows, falling snow
  // the ground rises into rounded snowbanks just outside the yard, then rolls away in hills
  const groundH = (x, z) => {
    const o = Math.max(Math.abs(x) - 24, z - 24, -22 - z);
    let h = 0.025 * Math.sin(x * 0.9 + 1) * Math.sin(z * 0.7);
    if (o > 0) h += 3.4 * sstep(0, 1.5, o) - 0.25 * sstep(1.5, 4, o);
    if (o > 3) h += (Math.sin(x * 0.13) * Math.cos(z * 0.11) * 1.4 + 1.4) * sstep(3, 12, o) + (o - 3) * 0.06;
    if (o > -0.6 && o < 0.1) h += 0.12 * sstep(-0.6, 0, o);
    return h;
  };
  const blobs = [];
  function blob(x, z, w, d, a = 0.35, ry = 0) { blobs.push([x, z, w, d, a, ry]); }
  function shadowStrip(b, a) { blob(b.cx, b.cz, b.w + 0.8, b.d + 0.8, 0.3 * a); }

  let snowPts = null, smokeT = 0;
  function build(ctx) {
    const { scene, puff } = ctx;
    LaneScene.puff = puff;
    makeTextures(); makeMaterials();
    cottage();
    const stones = path();
    gate();
    for (const b of MAP.boxes) {
      if (b.kind === 'fence') fence(b);
      else if (b.kind === 'wall') stoneWall(b, stones);
      else if (b.kind === 'fir') fir(b);
      else if (b.kind === 'well') well(b);
      else if (b.kind === 'woodpile') woodpile(b);
      else if (b.kind === 'barrel') barrel(b);
      else if (b.kind === 'snowman') snowman(b);
    }
    for (const t of MAP.trees) if (t.lane === 'oak') oak(t);
    lamp(3.6, 19.2); lamp(-3.6, 9.5);
    backdrop();
    blob(0, -11, 13.5, 9.5, 0.5); blob(0, -6.3, 7, 3, 0.3);
    // merge everything that shares a material into one mesh each
    for (const [mat, list] of parts) {
      const mesh = new THREE.Mesh(merge(list), mat);
      const unlit = mat === MAT.glass || mat === MAT.lamp || mat === MAT.ice;
      mesh.castShadow = !unlit && mat !== MAT.mortar; mesh.receiveShadow = !unlit;
      scene.add(mesh);
    }
    // cobbles and wall stones: one instanced draw, each stone its own size, tilt and tint
    {
      const g = roundedBox(0.28, [3, 1, 3]), mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: T.cobble, dithering: true }), stones.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
      stones.forEach((s, i) => { m4.compose(V3(s.x, s.y + s.h / 2 - 0.01, s.z), q.setFromEuler(new THREE.Euler(s.rx, s.ry, s.rz)), V3(s.w, s.h, s.d)); mesh.setMatrixAt(i, m4); c.set(s.c).offsetHSL(0, 0, s.k * 0.5); mesh.setColorAt(i, c); });
      mesh.castShadow = false; mesh.receiveShadow = true; scene.add(mesh);
    }
    // icicles: one instanced draw
    {
      const g = new THREE.ConeGeometry(1, 1, 6); g.rotateX(Math.PI); g.translate(0, -0.5, 0);
      const mesh = new THREE.InstancedMesh(g, MAT.ice, icicles.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      icicles.forEach(([x, y, z, l, r], i) => { m4.compose(V3(x, y, z), q.setFromEuler(new THREE.Euler(rr(-0.06, 0.06), 0, rr(-0.06, 0.06))), V3(r, l, r)); mesh.setMatrixAt(i, m4); });
      scene.add(mesh);
    }
    // the ground
    {
      const N = 110, size = 150, g = new THREE.PlaneGeometry(size, size, N, N); g.rotateX(-Math.PI / 2);
      const P = g.attributes.position, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, groundH(x, z)); U.setXY(i, x / 9, z / 9); }
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, MAT.ground); mesh.receiveShadow = true; scene.add(mesh);
    }
    // soft contact shadows where things meet the snow (one draw)
    {
      const list = blobs.map(([x, z, w, d, a, ry]) => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(-Math.PI / 2); p.rotateY(ry); p.translate(x, groundH(x, z) + 0.025, z); return p; });
      const G = merge(list), al = new Float32Array(G.attributes.position.count);
      blobs.forEach((b, i) => al.fill(b[4], i * 6, i * 6 + 6));
      G.setAttribute('alpha', new THREE.BufferAttribute(al, 1));
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uMap: { value: T.blob } },
        vertexShader: 'attribute float alpha; varying vec2 vUv; varying float vA; void main() { vUv = uv; vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; varying float vA; void main() { gl_FragColor = vec4(0.25, 0.28, 0.42, texture2D(uMap, vUv).a * vA); }' });
      scene.add(new THREE.Mesh(G, mat));
    }
    // the painted sky
    { const m = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.MeshBasicMaterial({ map: T.sky, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; scene.add(m); }
    // falling snow, always around you
    {
      const N = ctx.LOW ? 350 : 700, pos = new Float32Array(N * 3), seed = new Float32Array(N);
      for (let i = 0; i < N; i++) { pos[i * 3] = rr(-20, 20); pos[i * 3 + 1] = rr(0, 16); pos[i * 3 + 2] = rr(-20, 20); seed[i] = rnd() * 100; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: ctx.timeU, uCam: { value: V3() }, uMap: { value: T.flake }, uScale: { value: innerHeight / 800 } },
        vertexShader: `uniform float uTime; uniform vec3 uCam; uniform float uScale; attribute float seed; void main() {
          vec3 p = position; p.y -= uTime * (0.6 + fract(seed) * 0.5); p.x += sin(uTime * 0.7 + seed) * 0.6; p.z += cos(uTime * 0.5 + seed * 1.3) * 0.5;
          p = mod(p - uCam + vec3(20.0, 0.0, 20.0), vec3(40.0, 16.0, 40.0)) - vec3(20.0, 0.0, 20.0) + vec3(uCam.x, 0.0, uCam.z) + vec3(0.0, uCam.y - 6.0, 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (0.07 + fract(seed * 7.0) * 0.06) * 600.0 * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D uMap; void main() { gl_FragColor = vec4(1.0, 0.99, 0.96, 0.85) * texture2D(uMap, gl_PointCoord); }` });
      snowPts = new THREE.Points(g, m); snowPts.frustumCulled = false; scene.add(snowPts);
    }
    // the hand-lettering font may arrive after the sign was painted: paint it again
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const c = T.sign.image; paintSign(c.getContext('2d'), c.width, c.height); T.sign.needsUpdate = true; });
  }
  function update(dt, camera) {
    if (snowPts) { snowPts.material.uniforms.uCam.value.copy(camera.position); snowPts.material.uniforms.uScale.value = innerHeight / 800; }
    // wood smoke curling out of the chimney
    if ((smokeT -= dt) <= 0 && LaneScene.puff) { smokeT = 0.32; LaneScene.puff(chimneyTop.x + rr(-0.1, 0.1), chimneyTop.y, chimneyTop.z + rr(-0.1, 0.1), { vx: rr(0.15, 0.4), vy: rr(0.6, 0.9), vz: rr(-0.1, 0.1), c: '#ddd6cc', s0: 0.22, s1: 0.85, life: 3, drag: 0.3 }); }
  }
  // the crates here are painted wood with snow on top
  let crateMat = null;
  const crateMaterial = () => crateMat || (crateMat = new THREE.MeshLambertMaterial({ map: T.crate, dithering: true }));
  return { build, update, crateMaterial, get mats() { return MAT; } };
})();
