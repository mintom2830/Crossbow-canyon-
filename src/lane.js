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
    // the painted sky and the painted snow underfoot (generated), over the code-painted ones
    PK.paint(T.sky, 'sky'); PK.paint(T.ground, 'ground');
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
  function lumpG(x, y, z, rx, ry, rz, seg = 8, full = false) {
    // (a mound: only the top half, the rest is underground or inside what it sits on, so half the triangles)
    full = full || y > 0.05;
    const g = full ? new THREE.SphereGeometry(1, seg, Math.max(6, seg - 4)) : new THREE.SphereGeometry(1, seg, Math.max(3, Math.round((seg - 4) / 2)), 0, TAU, 0, Math.PI / 2);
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

  // ---------------------------------------------------------------- generated models
  // The house, trees, lamp, hay bale, well, barrel and snowman are Meshy 6 models (made on Higgsfield), packed by
  // tools/props.py into PROPS_DATA. They decode straight into geometry here, so the scene builds in one go; each copy
  // placed in the world is drawn instanced, one draw per model per patch of the map (patches let the camera and
  // the sun's shadow skip what they can't see). Without them, everything falls back to the code-built pieces.
  const PK = (() => {
    const D = typeof PROPS_DATA !== 'undefined' && PROPS_DATA && PROPS_DATA.models ? PROPS_DATA : null;
    const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
    // an image from the pack: the texture fills in as soon as it has decoded (a fraction of a second, behind the loading screen)
    const picture = (src, t) => { const img = new Image(); img.onload = () => { t.image = img; t.needsUpdate = true; }; img.src = src; return t; };
    const geo = {}, mats = {}, texs = {};
    function decode(m) {
      const [x0, y0, z0, x1, y1, z1] = m.b, q = new Uint16Array(bytes(m.p)), n8 = new Int8Array(bytes(m.n));
      const pos = new Float32Array(q.length), nor = new Float32Array(n8.length);
      for (let i = 0; i < q.length; i += 3) { pos[i] = x0 + q[i] / 65535 * (x1 - x0); pos[i + 1] = y0 + q[i + 1] / 65535 * (y1 - y0); pos[i + 2] = z0 + q[i + 2] / 65535 * (z1 - z0); }
      for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 127;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (m.u) { const u16 = new Uint16Array(bytes(m.u)), uv = new Float32Array(u16.length); for (let i = 0; i < u16.length; i++) uv[i] = u16[i] / 65535; g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      if (m.c) { const c8 = new Uint8Array(bytes(m.c)), col = new Float32Array(c8.length); for (let i = 0; i < c8.length; i++) col[i] = c8[i] / 255; g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
      g.setIndex(new THREE.BufferAttribute(m.i32 ? new Uint32Array(bytes(m.i)) : new Uint16Array(bytes(m.i)), 1));
      g.computeBoundingSphere(); g.userData = { y0, size: V3(x1 - x0, y1 - y0, z1 - z0), top: m.top ? V3(...m.top) : V3(0, y1, 0), foot: m.foot || [0, 0] };
      return g;
    }
    if (D) for (const k in D.models) { try { geo[k] = decode(D.models[k]); } catch (e) { console.warn('model ' + k + ' could not be read', e); } }
    const tex = k => texs[k] || (texs[k] = (() => { const t = picture(D.tex[k], new THREE.Texture()); t.flipY = false; t.anisotropy = 4; return t; })());
    const TWO_SIDED = new Set(['oak', 'fir']);   // thin twigs and boughs; the rest are closed shapes, so their insides are skipped
    function material(k) {
      if (mats[k]) return mats[k];
      const m = D.models[k];
      const mat = m.c ? new THREE.MeshLambertMaterial({ vertexColors: true, dithering: true })
        : new THREE.MeshLambertMaterial({ map: tex(m.t), side: TWO_SIDED.has(k) ? THREE.DoubleSide : THREE.FrontSide, dithering: true, ...(m.g ? { emissive: new THREE.Color('#d8b98c'), emissiveMap: tex(m.g) } : {}) });
      // the trees bend in the wind, more toward the top
      if (/^(oak|fir)/.test(k)) swayMat(mat, k.startsWith('oak') ? 0.03 : 0.022, geo[k].userData.y0, geo[k].userData.size.y);
      return mats[k] = mat;
    }
    // placements: model -> [x, y, z, sx, sy, sz, turn]
    const placed = new Map();
    // put a model at (x, y, z), scaled to a height, turned about the vertical; with foot, the middle of its base
    // (a tree's trunk) lands on (x, z) instead of the middle of its outline; wide narrows (< 1) or widens it
    function add(k, x, y, z, height, turn = 0, foot = false, wide = 1) {
      if (!geo[k]) return false;
      const u = geo[k].userData, s = height / u.size.y, w = s * wide;
      if (foot) { const c = Math.cos(turn), sn = Math.sin(turn), fx = u.foot[0] * w, fz = u.foot[1] * w; x -= fx * c + fz * sn; z -= -fx * sn + fz * c; }
      if (!placed.has(k)) placed.set(k, []);
      placed.get(k).push([x, y, z, w, s, w, turn]);
      return true;
    }
    // the height that gives a model a width (across x)
    const tall = (k, w) => geo[k] ? w / geo[k].userData.size.x * geo[k].userData.size.y : 0;
    // draw everything placed: one instanced mesh per model per patch, with a bounding sphere round that patch's copies
    // keeping it fast: trees and houses switch to their low-detail copy past LOD_D (in smaller patches, so the switch
    // happens close to each one); small props aren't drawn at all past where the fog hides them; on phones the thin
    // ones cast no shadow
    const LOD_PATCH = { oak: 22, fir: 22, house: 30 }, CULL = { lamp: 55, barrel: 45, bench: 50, snowman: 55, well: 70, cart: 75, stall: 85 };
    const NO_SHADOW_LOW = { lamp: 1, barrel: 1, bench: 1, snowman: 1 };
    function flush(scene, patch0 = 40) {
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V3(0, 1, 0), p = V3(), s = V3();
      for (const [k, list] of placed) {
        const base = geo[k], far = !!D.models[k].c, R0 = base.boundingSphere.radius, C0 = base.boundingSphere.center;
        const lodK = LOD_PATCH[k] && geo[k + '.far'] ? k + '.far' : null, patch = lodK ? LOD_PATCH[k] : patch0;
        const groups = new Map();
        for (const it of list) { const key = Math.floor(it[0] / patch) + ',' + Math.floor(it[2] / patch); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(it); }
        for (const items of groups.values()) {
          const g = new THREE.BufferGeometry();
          for (const a in base.attributes) g.setAttribute(a, base.attributes[a]);
          g.setIndex(base.index);
          const cs = items.map(it => [V3(it[0], it[1] + C0.y * it[4], it[2]), R0 * Math.max(it[3], it[4], it[5]) + Math.hypot(C0.x, C0.z) * Math.max(it[3], it[5])]);
          const c = cs.reduce((a, [v]) => a.add(v), V3()).multiplyScalar(1 / cs.length);
          g.boundingSphere = new THREE.Sphere(c, Math.max(...cs.map(([v, r]) => v.distanceTo(c) + r)));
          const mesh = new THREE.InstancedMesh(g, material(k), items.length);
          items.forEach((it, i) => { m4.compose(p.set(it[0], it[1], it[2]), q.setFromAxisAngle(up, it[6]), s.set(it[3], it[4], it[5])); mesh.setMatrixAt(i, m4); });
          mesh.castShadow = !far && !(LOWP && NO_SHADOW_LOW[k]); mesh.receiveShadow = true;
          scene.add(mesh);
          if (lodK) {
            const fb = geo[lodK], fg = new THREE.BufferGeometry();
            for (const a in fb.attributes) fg.setAttribute(a, fb.attributes[a]);
            fg.setIndex(fb.index); fg.boundingSphere = g.boundingSphere;
            const fm = new THREE.InstancedMesh(fg, material(lodK), items.length);
            for (let i = 0; i < items.length; i++) { mesh.getMatrixAt(i, m4); fm.setMatrixAt(i, m4); }
            fm.castShadow = false; fm.receiveShadow = true; fm.visible = false; scene.add(fm);
            lods.push({ near: mesh, far: fm, c: g.boundingSphere.center, r: g.boundingSphere.radius });
          } else if (CULL[k]) culls.push({ mesh, c: g.boundingSphere.center, r: g.boundingSphere.radius, d: CULL[k] });
        }
      }
      placed.clear();
    }
    const lods = [], culls = [];
    function lodUpdate(cp) {
      const LD = LOWP ? 22 : 34;
      // (each switches a few metres apart going out and coming back, so standing at the edge never flickers)
      for (const L of lods) { const d = cp.distanceTo(L.c) - L.r * 0.6, near = L.near.visible ? d < LD + 4 : d < LD; L.near.visible = near; L.far.visible = !near; }
      for (const C of culls) { const d = cp.distanceTo(C.c) - C.r; C.mesh.visible = C.mesh.visible ? d < C.d + 5 : d < C.d; }
    }
    // a painted image from the pack drawn into one of the canvas textures, replacing what the code painted there
    function paint(t, key) {
      if (!D || !D.img || !D.img[key]) return false;
      const img = new Image();
      img.onload = () => { const c = t.image; c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); t.needsUpdate = true; };
      img.src = D.img[key]; return true;
    }
    // a model's geometry and texture for use elsewhere (the weapons in hand, the power-ups)
    const model = k => geo[k] ? { geo: geo[k], map: D.models[k].t ? tex(D.models[k].t) : null, foot: geo[k].userData.foot, size: geo[k].userData.size } : null;
    const image = (key, t) => D && D.img && D.img[key] ? picture(D.img[key], t || new THREE.Texture()) : null;
    return { has: k => !!geo[k], add, tall, flush, lodUpdate, paint, geo, material, model, image, any: () => Object.keys(geo).length > 0 };
  })();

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
      lamp: new THREE.MeshBasicMaterial({ color: '#ffd98a' }), ground: L(T.ground, { color: '#e8e3ee' }), mortar: L(T.mortar),
    };
    T.ground.repeat.set(1, 1);
    snowGround(MAT.ground);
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
  // the generated cottage instead: set on the same footprint, with the plank porch you can stand on in front of its door
  function houseModel() {
    const g = PK.geo.house.userData, s = 12.4 / g.size.x, zc = -11.2;
    PK.add('house', 0, 0, zc, g.size.y * s);
    put(MAT.planks, planarUV(boxG(-3.15, 3.15, 0, 0.3, -7.5, -5.1), 0.5, 0.3));
    put(MAT.beam, planarUV(boxG(-3.2, 3.2, 0.12, 0.32, -5.14, -5.04), 1));
    put(MAT.stone, planarUV(boxG(-1.4, 1.4, 0, 0.2, -5.1, -4.75), 0.8)); put(MAT.stone, planarUV(boxG(-1.6, 1.6, 0, 0.1, -4.75, -4.4), 0.8));
    for (const sd of [-1, 1]) put(MAT.snow, lumpG(sd * 2.7, 0.32, -5.3, 0.4, 0.1, 0.3));
    chimneyTop.set(g.top.x * s, g.top.y * s + 0.1, zc + g.top.z * s);
    put(MAT.wood, beamG(V3(-3.9, 0, -4.4), V3(-3.92, 1.05, -4.42), 0.1, 0.1));
    put(MAT.shutter, boxG(-4.12, -3.68, 1.05, 1.35, -4.62, -4.12)); put(MAT.snow, lumpG(-3.9, 1.38, -4.37, 0.3, 0.08, 0.3));
  }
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
    const x0 = t.x, z0 = t.z, f = t.f || 1;
    // (narrowed, so the trunk is about as thick as the post you bump into)
    if (PK.add(LOWP && t.f ? 'oak.far' : 'oak', x0, 0, z0, 5.4 * f, rr(0, TAU), true, 0.6)) {
      put(MAT.snow, lumpG(x0, 0.0, z0, 1.6 * f, 0.35, 1.4 * f, 14)); blob(x0, z0, 3.2 * f, 3.2 * f, 0.42); return;
    }
    const nParts = parts.size; const mark = new Map([...parts].map(([k, v]) => [k, v.length]));
    const spine = curve([[x0, -0.3, z0], [x0 + 0.25, 1.1, z0 + 0.1], [x0 - 0.2, 2.3, z0 + 0.3], [x0 + 0.3, 3.4, z0 - 0.15], [x0 + 0.05, 4.3, z0 + 0.1]], 22);
    put(MAT.bark, tubeG(spine, s => 0.6 * Math.pow(1 - s, 0.7) + 0.2 + 0.35 * Math.pow(1 - s, 8), 11, { ridge: 0.09, ridges: 6, spiral: 11, uRep: 1, vRep: 3, twistUV: 0.9 }));
    // roots spreading into the snow
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rr(-0.3, 0.3), l = rr(1.1, 1.7); put(MAT.bark, tubeG(curve([[x0, 0.6, z0], [x0 + Math.cos(a) * l * 0.45, 0.25, z0 + Math.sin(a) * l * 0.45], [x0 + Math.cos(a) * l, -0.05, z0 + Math.sin(a) * l]], 8), s => 0.26 * (1 - s) + 0.04, 8, { ridge: 0.1, ridges: 4, vRep: 1 })); }
    // crooked limbs, each with a twig or two, snow lying along their tops
    const limbs = [[0.55, 0.3, 2.7, 1.1], [0.62, 2.2, 2.4, 1.3], [0.72, 4.1, 2.2, 1.0], [0.8, 1.2, 2.0, 1.6], [0.9, 3.0, 1.8, 1.4], [0.97, 5.2, 1.6, 1.5]];
    for (const [st, ang, len, rise] of limbs) {
      const p0 = spine[Math.round(st * (spine.length - 1))], dir = V3(Math.cos(ang), 0, Math.sin(ang));
      const pts = curve([p0, V3().copy(p0).addScaledVector(dir, len * 0.4).add(V3(0, rise * 0.5, 0)), V3().copy(p0).addScaledVector(dir, len * 0.75).add(V3(rr(-0.3, 0.3), rise * 0.75, rr(-0.3, 0.3))), V3().copy(p0).addScaledVector(dir, len).add(V3(0, rise + rr(-0.2, 0.3), 0))], 12);
      const r0 = 0.34 * (1.2 - st);
      put(MAT.bark, tubeG(pts, s => r0 * (1 - s * 0.82) + 0.025, 7, { ridge: 0.07, ridges: 4, spiral: 6, vRep: 2 }));
      // snow lying along the top of the limb, thick near the trunk, thinning out toward the tip
      put(MAT.snow, tubeG(pts.slice(1, 11).map((p, i) => p.clone().add(V3(0, (r0 * (1 - (i + 1) / 12 * 0.82) + 0.025) * 0.92, 0))), s => (r0 * 0.85 * (1 - s * 0.75) + 0.02) * sstep(0, 0.12, s) * sstep(1, 0.8, s) + 0.01, 6, { flatY: 0.62, lump: 0.22 }));
      for (let k = 0; k < 2; k++) { const q0 = pts[6 + k * 3], d2 = V3(rr(-1, 1), rr(0.3, 0.9), rr(-1, 1)).normalize(), tw = curve([q0, V3().copy(q0).addScaledVector(d2, 0.55), V3().copy(q0).addScaledVector(d2, 1.1).add(V3(rr(-0.2, 0.2), 0.2, rr(-0.2, 0.2)))], 6); put(MAT.bark, tubeG(tw, s => r0 * 0.4 * (1 - s) + 0.014, 5)); put(MAT.snow, tubeG(tw.slice(0, 5).map((p, i) => p.clone().add(V3(0, r0 * 0.4 * (1 - i / 6) * 0.9 + 0.01, 0))), s => (r0 * 0.32 * (1 - s) + 0.012) * sstep(0, 0.2, s), 5, { flatY: 0.6, lump: 0.2 })); }
    }
    put(MAT.snow, lumpG(x0, 0.0, z0, 1.6, 0.35, 1.4, 14));
    blob(x0, z0, 3.2 * f, 3.2 * f, 0.42);
    // bigger oaks for the page: scale what this oak added about its foot
    if (f !== 1) for (const [mat, list] of parts) for (let i = mark.get(mat) || 0; i < list.length; i++) { const g = list[i]; g.translate(-x0, 0, -z0); g.scale(f, f, f); g.translate(x0, 0, z0); }
  }
  function fir(b) {
    const s = b.s, x = b.cx, z = b.cz, tiers = [[1.15, 0.55, 2.0], [0.95, 1.5, 1.8], [0.72, 2.4, 1.6], [0.46, 3.25, 1.3]], seg = b.far ? 10 : 18, y0 = b.y || 0;
    // the generated fir (a low-detail one far off: the hills round the valley, or the lane's backdrop on phones)
    if (PK.add(b.far && (y0 || LOWP) ? 'fir.far' : 'fir', x, y0, z, 4.6 * s, rr(0, TAU), true)) {
      if (!b.far) put(MAT.snow, lumpG(x, 0, z, 1.3 * s, 0.3, 1.3 * s, 12));
      if (!y0) blob(x, z, 2.6 * s, 2.6 * s, 0.4);
      return;
    }
    const mark = new Map([...parts].map(([k, v]) => [k, v.length]));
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
    if (y0) { for (const [mat, list] of parts) for (let i = mark.get(mat) || 0; i < list.length; i++) list[i].translate(0, y0, 0); }
    else blob(x, z, 2.6 * s, 2.6 * s, 0.4);
  }

  // ---------------------------------------------------------------- props
  function well(b) {
    const x = b.cx, z = b.cz;
    if (PK.add('well', x, 0, z, 2.3, Math.PI / 2)) { blob(x, z, 2.6, 2.6, 0.4); return; }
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
    if (PK.add('barrel', b.cx, 0, b.cz, 1.15, rr(0, TAU))) { blob(b.cx, b.cz, 1.4, 1.4, 0.4); return; }
    const x = b.cx, z = b.cz, prof = []; for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push(new THREE.Vector2(0.4 + 0.06 * Math.sin(t * Math.PI), t * 1.15)); }
    const g = new THREE.LatheGeometry(prof, 16); g.translate(x, 0, z); g.computeVertexNormals(); put(MAT.staves, g);
    for (const y of [0.15, 0.5, 1.0]) put(MAT.iron, new THREE.TorusGeometry(0.42 + 0.05 * Math.sin(y / 1.15 * Math.PI), 0.025, 6, 20).rotateX(Math.PI / 2).translate(x, y, z));
    put(MAT.wood, new THREE.CircleGeometry(0.4, 16).rotateX(-Math.PI / 2).translate(x, 1.14, z));
    put(MAT.snow, lumpG(x, 1.16, z, 0.4, 0.13, 0.4));
    blob(x, z, 1.4, 1.4, 0.4);
  }
  function snowman(b) {
    const x = b.cx, z = b.cz;
    if (PK.add('snowman', x, 0, z, 2.15, -0.5)) { put(MAT.snow, lumpG(x, 0, z, 0.8, 0.18, 0.8, 10)); blob(x, z, 1.8, 1.8, 0.4); return; }
    put(MAT.snow, lumpG(x, 0.5, z, 0.64, 0.56, 0.64, 16, true)); put(MAT.snow, lumpG(x, 1.18, z, 0.45, 0.42, 0.45, 14, true)); put(MAT.snow, lumpG(x, 1.7, z, 0.32, 0.31, 0.32, 14, true));
    for (const sd of [-1, 1]) put(MAT.coal, new THREE.SphereGeometry(0.045, 8, 6).translate(x + sd * 0.1, 1.78, z + 0.28));
    for (const y of [1.0, 1.2, 1.4]) put(MAT.coal, new THREE.SphereGeometry(0.05, 8, 6).translate(x, y, z + 0.44 - (y - 1.2) * 0.05));
    put(MAT.carrot, new THREE.ConeGeometry(0.05, 0.3, 8).rotateX(Math.PI / 2).translate(x, 1.7, z + 0.44));
    for (const sd of [-1, 1]) put(MAT.bark, tubeG(curve([[x + sd * 0.38, 1.25, z], [x + sd * 0.75, 1.45, z + 0.05], [x + sd * 1.0, 1.7, z - 0.05]], 6), t => 0.035 * (1 - t) + 0.01, 5));
    put(MAT.scarf, new THREE.TorusGeometry(0.31, 0.08, 8, 18).rotateX(Math.PI / 2).translate(x, 1.47, z)); put(MAT.scarf, boxG(x + 0.12, x + 0.28, 1.0, 1.45, z + 0.22, z + 0.32));
    put(MAT.coal, new THREE.CylinderGeometry(0.2, 0.22, 0.32, 14).translate(x, 2.06, z)); put(MAT.coal, new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16).translate(x, 1.91, z));
    blob(x, z, 1.8, 1.8, 0.4);
  }
  function lamp(x, z) {
    lamps.push([x, z]);
    if (PK.add('lamp', x, 0, z, 3.1, rr(0, TAU), true)) { put(MAT.snow, lumpG(x, 0, z, 0.45, 0.2, 0.45, 8)); blob(x, z, 1.2, 1.2, 0.35); return; }
    put(MAT.iron, tubeG([V3(x, 0, z), V3(x, 2.8, z)], t => 0.07 - 0.02 * t, 8));
    put(MAT.iron, tubeG(curve([[x, 2.7, z], [x + 0.3, 3.0, z], [x + 0.55, 2.85, z]], 6), () => 0.035, 6));
    put(MAT.lamp, boxG(x + 0.43, x + 0.67, 2.45, 2.75, z - 0.12, z + 0.12)); put(MAT.iron, new THREE.ConeGeometry(0.22, 0.18, 4).rotateY(Math.PI / 4).translate(x + 0.55, 2.84, z));
    put(MAT.snow, lumpG(x + 0.55, 2.93, z, 0.17, 0.06, 0.17, 8)); put(MAT.snow, lumpG(x, 0, z, 0.5, 0.22, 0.5, 8));
    blob(x, z, 1.2, 1.2, 0.35);
  }
  // market stalls, hay carts and benches (generated from the user's references), on their collision boxes
  const PROP_H = { stall: 2.75, cart: 2.1, bench: 1.15 };
  function marketPiece(b) {
    if (!PK.add(b.kind, b.cx, b.bottom || 0, b.cz, PROP_H[b.kind], b.turn || 0)) { put(MAT.wood, planarUV(boxG(b.minX, b.maxX, 0, b.top, b.minZ, b.maxZ), 0.5)); return; }
    blob(b.cx, b.cz, b.w + 0.7, b.d + 0.7, 0.38);
    if (b.kind !== 'bench') put(MAT.snow, lumpG(b.cx, 0, b.cz, (b.w + 0.6) / 2, 0.16, (b.d + 0.6) / 2, 10));
  }
  // cloth banners (a generated painting with a see-through outline) hung on a wall face
  let bannerMat = null;
  function banners(list) {
    if (!list.length) return;
    const t = PK.image('banner'); if (!t) return;
    if (!bannerMat) { t.anisotropy = 4; bannerMat = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, dithering: true }); }
    if (!bannerMat.userData.wave) { bannerMat.userData.wave = true; waveMat(bannerMat); }
    const geos = list.map(([x, y, z, ry, w, h]) => { const g = new THREE.PlaneGeometry(w, h, 4, 8); g.rotateY(ry); g.translate(x, y, z); return g; });
    const m = new THREE.Mesh(merge(geos), bannerMat); m.castShadow = true; m.receiveShadow = true; bannerQueue.push(m);
  }
  const bannerQueue = [];
  // little houses beyond the snowbanks, simple and far off, so the lane sits in a village
  function backdrop() {
    for (const [x, z, ry, s] of [[-34, -34, 0.4, 1], [6, -40, -0.1, 1.2], [36, -30, -0.5, 0.9], [-40, 6, 1.3, 1], [40, 12, -1.4, 1.1], [-30, 38, 2.6, 0.9], [30, 40, 3.5, 1]]) {
      const hk = LOWP ? 'house.far' : 'house';
      if (PK.add(hk, x, 0, z, PK.tall(hk, 7.4 * s), ry)) continue;
      const m = new THREE.Matrix4().compose(V3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(s, s, s));
      const b = boxG(-3, 3, 0, 2.6, -2.2, 2.2); b.applyMatrix4(m); put(MAT.planks, planarUV(b, 0.5));
      for (const sd of [-1, 1]) { const r = sheet((u, v, o) => o.set(-3.5 + u * 7, 2.5 + 2.2 * v - 0.15 * Math.sin(Math.PI * v), sd * 2.7 * (1 - v)), 6, 4, [3, 1.5]); r.applyMatrix4(m); put(MAT.shingles, r); const sn = sheet((u, v, o) => o.set(-3.5 + u * 7, 2.5 + 2.2 * v - 0.15 * Math.sin(Math.PI * v) + 0.25, sd * 2.7 * (1 - v)), 6, 4); sn.applyMatrix4(m); put(MAT.snow, sn); }
      const gl = new THREE.PlaneGeometry(0.9, 0.8).translate(0, 1.4, 2.21); gl.applyMatrix4(m); put(MAT.glass, gl);
    }
    for (let i = 0; i < 18; i++) { const a = rnd() * TAU, r = rr(31, 52); fir({ cx: Math.cos(a) * r, cz: Math.sin(a) * r, s: rr(1.2, 2), far: true }); }
  }


  // ---------------------------------------------------------------- life: wind in the trees, waving banners, glinting snow, glowing
  // lamps, birds wheeling overhead, robins hopping about that fly off when you come close, gusts lifting the snow
  let timeU = { value: 0 }, skyMesh = null;
  const windU = { value: 1 }, lamps = [];
  const SWAY_HEAD = sh => { sh.uniforms.uTime = timeU; sh.uniforms.uWind = windU; return 'uniform float uTime; uniform float uWind;\n'; };
  const PHASE = `
    #ifdef USE_INSTANCING
    float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
    #else
    float ph = 0.0;
    #endif`;
  function swayMat(mat, k, y0, hgt) {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = SWAY_HEAD(sh) + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { ${PHASE}
          float h = clamp((position.y - (${y0.toFixed(3)})) / ${hgt.toFixed(3)}, 0.0, 1.0); h *= h;
          float a = (sin(uTime * 1.1 + ph) * 0.7 + sin(uTime * 2.7 + ph * 1.7) * 0.3) * uWind;
          transformed.x += a * h * ${(k * hgt).toFixed(4)};
          transformed.z += cos(uTime * 0.9 + ph * 1.3) * 0.5 * uWind * h * ${(k * hgt * 0.6).toFixed(4)}; }`);
    };
    mat.customProgramCacheKey = () => 'sway' + k + y0 + hgt;
  }
  function waveMat(mat) {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = SWAY_HEAD(sh) + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float hang = 1.0 - uv.y;
          float w = sin(uTime * 2.6 + position.x * 0.7 + position.z * 0.7 + uv.y * 3.5) * 0.7 + sin(uTime * 4.3 + uv.x * 5.0 + position.y) * 0.3;
          transformed += objectNormal * w * hang * 0.17 * uWind; }`);
    };
    mat.customProgramCacheKey = () => 'wave';
  }
  function snowGround(mat) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = timeU;
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float uTime; varying vec3 vWP;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float dn = sin(vWP.x * 0.19 + sin(vWP.z * 0.13) * 2.0) * sin(vWP.z * 0.21 + sin(vWP.x * 0.11) * 2.0);
            diffuseColor.rgb *= mix(vec3(0.86, 0.88, 1.0), vec3(1.0), smoothstep(-0.7, 0.6, dn)); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec2 q = vWP.xz * 2.5, cell = floor(q); float r = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
            vec2 f = fract(q) - 0.5 - (vec2(fract(r * 13.7), fract(r * 7.3)) - 0.5) * 0.6;
            float tw = step(0.9, r) * max(0.0, sin(uTime * (1.5 + r * 3.0) + r * 40.0));
            float fade = 1.0 - smoothstep(3.0, 11.0, distance(vWP, cameraPosition));
            totalEmissiveRadiance += vec3(1.0, 0.96, 0.88) * tw * tw * smoothstep(0.12, 0.02, length(f)) * fade; }`);
    };
    mat.customProgramCacheKey = () => 'snowground';
  }
  // the bird shape: a body, a fanned tail and two long wings that flap (the wings bend at the body)
  function birdGeo() {
    const P = [], push = (...v) => P.push(...v);
    for (const sd of [-1, 1]) { push(0.05 * sd, 0, 0.16, 0.05 * sd, 0, -0.12, 0.85 * sd, 0.05, -0.1); push(0.05 * sd, 0, 0.16, 0.85 * sd, 0.05, -0.1, 0.5 * sd, 0.03, 0.12); }
    push(0, 0, 0.42, 0.08, 0, 0, 0, 0, -0.32); push(0, 0, 0.42, 0, 0, -0.32, -0.08, 0, 0);
    push(0, 0, -0.25, 0.14, 0, -0.58, -0.14, 0, -0.58);
    push(0, 0.07, 0.3, 0, -0.04, 0.3, 0, 0, -0.3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  }
  // a robin: round brown body, an orange-red breast, a little beak and tail (vertex colours, one draw for them all)
  function robinGeo() {
    const parts = [], col = (g, c) => { const C = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const add = (g, c) => { const ng = g.index ? g.toNonIndexed() : g; parts.push(col(ng, c)); };
    add(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 0.9, 1.25).translate(0, 0.15, 0), '#8a6650');
    add(new THREE.SphereGeometry(0.1, 10, 8).scale(0.9, 0.95, 0.8).translate(0, 0.13, 0.08), '#e2683f');
    add(new THREE.SphereGeometry(0.085, 10, 8).translate(0, 0.27, 0.11), '#7a5844');
    add(new THREE.ConeGeometry(0.025, 0.07, 6).rotateX(Math.PI / 2).translate(0, 0.265, 0.21), '#f2b640');
    add(new THREE.BoxGeometry(0.1, 0.02, 0.16).rotateX(-0.5).translate(0, 0.2, -0.17), '#5e4636');
    for (const sd of [-1, 1]) add(new THREE.SphereGeometry(0.018, 6, 5).translate(sd * 0.06, 0.29, 0.17), '#1e1d2b');
    for (const sd of [-1, 1]) add(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 4).translate(sd * 0.04, 0.035, 0), '#c98b4b');
    const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3);
    let o = 0; for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); cl.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    return g;
  }
  let birds = null, robins = null, glows = [], gustT = 3, groundAt = () => 0;
  const RB = 1.7;   // (cartoon-sized: big enough to see from a few steps away)
  const _o = new THREE.Object3D();
  function openSpot(view, away) {
    for (let k = 0; k < 40; k++) {
      const x = rr(-HALF * 0.85, HALF * 0.85), z = rr(-HALF * 0.85, HALF * 0.85);
      if (MAP.boxes.some(b => x > b.minX - 0.7 && x < b.maxX + 0.7 && z > b.minZ - 0.7 && z < b.maxZ + 0.7)) continue;
      if (MAP.crates.some(b => Math.abs(x - b.cx) < b.w / 2 + 0.7 && Math.abs(z - b.cz) < b.d / 2 + 0.7)) continue;
      if (MAP.trees.some(t => Math.hypot(x - t.x, z - t.z) < (t.r || 0.5) + 0.8)) continue;
      if (away && view && view.players.some(p => p.alive && Math.hypot(p.x - x, p.z - z) < away)) continue;
      return [x, z];
    }
    return null;
  }
  function life(scene, ctx, gH) {
    groundAt = gH;
    // lamp glow: a soft warm halo round each lantern
    const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.25, 'rgba(255,200,120,0.55)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    for (const [x, z] of lamps) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffd9a0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
      s.position.set(x, gH(x, z) + 2.72, z); s.scale.setScalar(2.2); s.userData.seed = rnd() * 50; scene.add(s); glows.push(s);
    }
    // birds wheeling high over the village
    const NB = ctx.LOW ? 8 : 14, bm = new THREE.MeshBasicMaterial({ color: '#3a2d45', side: THREE.DoubleSide, fog: false });
    bm.onBeforeCompile = sh => {
      sh.vertexShader = SWAY_HEAD(sh) + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { ${PHASE}
          float glide = smoothstep(-0.3, 0.4, sin(uTime * 0.35 + ph * 3.0));
          float flap = sin(uTime * 11.0 + ph * 9.0) * mix(0.15, 1.0, glide);
          transformed.y += flap * abs(position.x) * 0.9 - abs(position.x) * 0.05; }`);
    };
    birds = new THREE.InstancedMesh(birdGeo(), bm, NB); birds.frustumCulled = false; birds.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(birds);
    birds.userData.list = Array.from({ length: NB }, (_, i) => ({ flock: i % 2, a: rr(0, TAU), off: [rr(-3, 3), rr(-2, 2), rr(-3, 3)], s: rr(1.15, 1.5), sp: rr(0.9, 1.1) }));
    // robins on the ground
    const NR = ctx.LOW ? 6 : 10;
    robins = new THREE.InstancedMesh(robinGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), NR); robins.frustumCulled = false; robins.castShadow = true; robins.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(robins);
    robins.userData.list = Array.from({ length: NR }, () => ({ st: 'gone', t: rr(0, 4), x: 0, z: 0, y: 0, yaw: 0, hop: 0, hx: 0, hz: 0, peck: 0, vx: 0, vy: 0, vz: 0 }));
  }
  function updateLife(dt, camera, view) {
    const t = timeU.value;
    windU.value = 0.8 + 0.3 * Math.sin(t * 0.21) * Math.sin(t * 0.13 + 1) + 0.25 * Math.max(0, Math.sin(t * 0.07 + 2));
    if (skyMesh) skyMesh.rotation.y += dt * 0.004;             // the clouds drift
    if (MAT && MAT.glass) MAT.glass.color.setScalar(0.9 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.04 * Math.sin(t * 13.7));   // firelight in the windows
    for (const g of glows) { const s = g.userData.seed; g.material.opacity = 0.62 + 0.12 * Math.sin(t * 9 + s) * Math.sin(t * 2.3 + s) + 0.06 * Math.sin(t * 23 + s); g.scale.setScalar(2.1 + 0.15 * Math.sin(t * 1.7 + s)); }
    // a gust lifts a ribbon of snow off the ground near you
    if ((gustT -= dt) <= 0 && LaneScene.puff && camera) {
      gustT = rr(5, 11);
      const cx = camera.position.x + rr(-8, 8), cz = camera.position.z + rr(-8, 8), dir = rr(0, TAU), vx = Math.cos(dir), vz = Math.sin(dir);
      for (let i = 0; i < 14; i++) { const o = rr(-3, 3), x = cx - vz * o + vx * rr(-1, 1), z = cz + vx * o + vz * rr(-1, 1); LaneScene.puff(x, groundAt(x, z) + rr(0.05, 0.4), z, { vx: vx * rr(2.5, 4.5), vy: rr(0.2, 0.7), vz: vz * rr(2.5, 4.5), c: '#fbf8ff', s0: rr(0.08, 0.16), s1: rr(0.4, 0.8), life: rr(1.2, 2), drag: 0.6 }); }
    }
    if (birds) {
      const L = birds.userData.list;
      L.forEach((b, i) => {
        b.a += dt * 0.12 * b.sp * (b.flock ? -1 : 1);
        const R = b.flock ? 26 : 40, cx = Math.sin(t * 0.03 + b.flock * 2) * 10, cz = Math.cos(t * 0.025 + b.flock) * 10;
        const x = cx + Math.cos(b.a) * R + b.off[0], z = cz + Math.sin(b.a) * R + b.off[2], y = (b.flock ? 21 : 27) + Math.sin(t * 0.4 + i) * 1.5 + b.off[1];
        const dx = -Math.sin(b.a) * (b.flock ? -1 : 1), dz = Math.cos(b.a) * (b.flock ? -1 : 1);
        _o.position.set(x, y, z); _o.rotation.set(0, Math.atan2(dx, dz), (b.flock ? 1 : -1) * 0.3, 'YXZ'); _o.scale.setScalar(b.s); _o.updateMatrix();
        birds.setMatrixAt(i, _o.matrix);
      });
      birds.instanceMatrix.needsUpdate = true;
    }
    if (robins) {
      const L = robins.userData.list;
      L.forEach((r, i) => {
        r.t -= dt;
        if (r.st === 'gone') {
          if (r.t <= 0) { const sp = openSpot(view, 9); if (sp) { r.st = 'ground'; [r.x, r.z] = sp; r.y = groundAt(r.x, r.z); r.yaw = rr(0, TAU); r.t = rr(0.3, 1.2); r.hop = 0; } else r.t = 2; }
          robins.setMatrixAt(i, _o.matrix.makeScale(0, 0, 0)); return;
        }
        if (r.st === 'ground') {
          // anyone close (or running past) startles it into the air
          const near = view && view.players.some(p => p.alive && !p.out && Math.hypot(p.x - r.x, p.z - r.z) < 4.5);
          if (near) { const p = view.players.filter(q => q.alive).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[0]; const d = Math.hypot(r.x - p.x, r.z - p.z) || 1; r.vx = (r.x - p.x) / d * 5; r.vz = (r.z - p.z) / d * 5; r.vy = 3.5; r.yaw = Math.atan2(r.vx, r.vz); r.st = 'fly'; r.t = 2.6; }
          else if (r.hop > 0) { r.hop -= dt; const k = 1 - Math.max(0, r.hop) / 0.2; r.x += r.hx * dt / 0.2; r.z += r.hz * dt / 0.2; r.y = groundAt(r.x, r.z) + Math.sin(k * Math.PI) * 0.14; }
          else if (r.t <= 0) {
            if (rnd() < 0.35) { r.peck = 0.35; r.t = rr(0.5, 1.4); }
            else { const a = r.yaw + rr(-1.2, 1.2), d = rr(0.25, 0.6), nx = r.x + Math.sin(a) * d, nz = r.z + Math.cos(a) * d;
              if (Math.abs(nx) < HALF * 0.9 && Math.abs(nz) < HALF * 0.9 && !MAP.boxes.some(b => nx > b.minX - 0.4 && nx < b.maxX + 0.4 && nz > b.minZ - 0.4 && nz < b.maxZ + 0.4)) { r.yaw = a; r.hx = nx - r.x; r.hz = nz - r.z; r.hop = 0.2; }
              r.t = rr(0.25, 1.1); }
          }
          if (r.peck > 0) r.peck -= dt;
          const pk = r.peck > 0 ? Math.sin((0.35 - r.peck) / 0.35 * Math.PI * 2) * 0.5 : 0;
          _o.position.set(r.x, r.y, r.z); _o.rotation.set(Math.max(0, pk), r.yaw, 0, 'YXZ'); _o.scale.set(RB, RB * (r.hop > 0 ? 1.12 : 1), RB); _o.updateMatrix();
        } else {
          // flying off: up and away, flapping (a quick shiver of the body), until it's out of sight
          r.vy += dt * 1.5; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt;
          const f = Math.sin(t * 40 + i) * 0.25;
          _o.position.set(r.x, r.y, r.z); _o.rotation.set(-0.5, r.yaw, f, 'YXZ'); _o.scale.set(RB * (1 + Math.abs(f)), RB * (1 - Math.abs(f) * 0.4), RB); _o.updateMatrix();
          if (r.t <= 0) { r.st = 'gone'; r.t = rr(6, 14); }
        }
        robins.setMatrixAt(i, _o.matrix);
      });
      robins.instanceMatrix.needsUpdate = true;
    }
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
  const smokers = [];   // chimneys that smoke
  // ---- Snowy Lane
  function build(ctx) {
    const { scene, puff } = ctx;
    LaneScene.puff = puff; timeU = ctx.timeU;
    LOWP = !!ctx.LOW;
    makeTextures(); makeMaterials();
    if (PK.has('house')) houseModel(); else cottage();
    smokers.push(chimneyTop);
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
      else if (PROP_H[b.kind]) marketPiece(b);
    }
    for (const t of MAP.trees) if (t.lane === 'oak') oak(t); else if (t.lamp) lamp(t.x, t.z);
    backdrop();
    blob(0, -11, 13.5, 9.5, 0.5); blob(0, -6.3, 7, 3, 0.3);
    // the ground
    {
      const N = 110, size = 150, g = new THREE.PlaneGeometry(size, size, N, N); g.rotateX(-Math.PI / 2);
      const P = g.attributes.position, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, groundH(x, z)); U.setXY(i, x / 9, z / 9); }
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, MAT.ground); mesh.receiveShadow = true; scene.add(mesh);
    }
    finish(scene, ctx, stones, groundH, 220);
  }

  // ================================================================ the main map, repainted: the same layout and the same collisions
  // (the notebook tower is a stone keep with a clock tower, books are storehouses with lofts, notebooks are barns,
  //  pencil cups are watchtowers, rulers are footbridges, the page is a snowy plateau above a village valley)
  function plankTex(cols, gap) {
    return tex(512, 512, (g, w, h) => {
      const pw = w / 8;
      for (let i = 0; i < 8; i++) {
        const x = i * pw, c = cols[i % cols.length]; g.fillStyle = c; g.fillRect(x, 0, pw, h);
        for (let k = 0; k < 8; k++) { g.strokeStyle = tone(c, -0.22 - rnd() * 0.18, 0.32); g.lineWidth = 1 + rnd() * 2; g.beginPath(); let gx = x + 5 + rnd() * (pw - 10); g.moveTo(gx, 0); for (let y = 0; y <= h; y += 24) { gx += (rnd() - 0.5) * 3.5; g.lineTo(gx, y); } g.stroke(); }
        if (rnd() < 0.6) { const kx = x + pw * rr(0.3, 0.7), ky = rnd() * h; g.fillStyle = tone(c, -0.42, 0.7); g.beginPath(); g.ellipse(kx, ky, 4 + rnd() * 3, 7 + rnd() * 5, 0, 0, TAU); g.fill(); }
        g.fillStyle = tone(c, 0.22, 0.5); g.fillRect(x + 2, 0, 4, h); g.fillStyle = tone(c, -0.22, 0.5); g.fillRect(x + pw - 8, 0, 4, h); g.fillStyle = gap; g.fillRect(x + pw - 4, 0, 4, h);
      }
      wash(g, w, h, cols[0], 14, 120, 0.13); brush(g, w, h, cols[2], 140, 46, 3, 0.1, Math.PI / 2);
    });
  }
  function moreTextures() {
    T.barn = plankTex(['#a3574a', '#94493e', '#ad6352', '#9c5246', '#8a443a', '#a85a4b', '#99503f', '#a66050'], '#4a2620');
    T.straw = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#d9bb6d'; g.fillRect(0, 0, w, h); brush(g, w, h, '#c4a256', 520, 18, 2, 0.5, 0, 0.25); brush(g, w, h, '#f0da96', 300, 14, 2, 0.45, 0, 0.2); wash(g, w, h, '#d9bb6d', 10, 60, 0.2);
      g.fillStyle = 'rgba(92,70,40,0.85)'; for (const x of [w * 0.28, w * 0.72]) g.fillRect(x - 4, 0, 8, h);
    });
    // cliff rock: layered strata, cracks, snow caught in the ledges
    T.rock = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#857a7c'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += rr(14, 30)) { const c = ['#8f8486', '#7a6f72', '#958a88', '#6f6669', '#9a8e8a'][(rnd() * 5) | 0], hh = rr(10, 26); tiled(g, w, h, () => { g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + rr(-4, 4)); g.lineTo(w, y + hh); for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + hh + rr(-4, 4)); g.fill(); g.fillStyle = 'rgba(245,242,236,0.75)'; g.fillRect(0, y - 1, w, rr(1, 3)); }); }
      g.strokeStyle = 'rgba(50,40,45,0.5)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rr(-12, 12); y += rr(6, 20); g.lineTo(x, y); } g.stroke(); }
      wash(g, w, h, '#857a7c', 14, 60, 0.25);
    });
    // a cobbled road, painted flat (for the long paths across the plateau)
    T.road = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#6c5b67'; g.fillRect(0, 0, w, h);
      const cols = ['#a87a7a', '#957088', '#9a5f52', '#7d5d6e', '#b08b86', '#8a6f75', '#a2726a'];
      for (let r = 0, y = 0; y < h; r++, y += 32) for (let x = (r % 2) * -24; x < w; ) { const sw = rr(36, 58), c = cols[(rnd() * cols.length) | 0], xx = x, yy = y; tiled(g, w, h, () => { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(xx + 3, yy + 3, sw - 6, 26, 9) : g.rect(xx + 3, yy + 3, sw - 6, 26); g.fill(); g.fillStyle = tone(c, 0.3, 0.5); g.fillRect(xx + 8, yy + 6, sw * 0.35, 4); g.fillStyle = tone(c, -0.3, 0.5); g.fillRect(xx + 6, yy + 23, sw - 12, 3); }); x += sw; }
      g.fillStyle = 'rgba(245,240,234,0.6)'; for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(0.8, 3), 0, TAU); g.fill(); }
    });
    // frozen lake under the cliffs: pale ice, cracks, drifts
    T.ice = tex(512, 512, (g, w, h) => {
      g.fillStyle = '#cfdde6'; g.fillRect(0, 0, w, h); wash(g, w, h, '#b9ccd9', 18, 100, 0.45); wash(g, w, h, '#eef3f4', 14, 80, 0.5);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rr(-30, 30); y += rr(-30, 30); g.lineTo(x, y); } g.stroke(); }
      brush(g, w, h, '#ffffff', 50, 80, 8, 0.25, 0.1, 0.1);
    });
    // a clock face for the keep's tower
    T.clock = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#f3e7c4'; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill(); wash(g, w, h, '#f3e7c4', 8, 60, 0.3, false);
      g.strokeStyle = '#3a2e2a'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 116, 0, TAU); g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.lineWidth = i % 3 ? 5 : 9; g.beginPath(); g.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); g.lineTo(128 + Math.cos(a) * (i % 3 ? 84 : 76), 128 + Math.sin(a) * (i % 3 ? 84 : 76)); g.stroke(); }
      g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 44, 128 - 30); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 18, 128 - 80); g.stroke();
      g.fillStyle = '#3a2e2a'; g.beginPath(); g.arc(128, 128, 9, 0, TAU); g.fill();
    });
    // a bounce drum's skin: cream with a red ring and a big arrow
    T.drum = tex(256, 256, (g, w, h) => {
      g.fillStyle = '#efe2c2'; g.fillRect(0, 0, w, h); wash(g, w, h, '#efe2c2', 8, 50, 0.3, false);
      g.strokeStyle = '#b6403f'; g.lineWidth = 18; g.beginPath(); g.arc(128, 128, 104, 0, TAU); g.stroke();
      g.fillStyle = '#b6403f'; g.beginPath(); g.moveTo(128, 34); g.lineTo(196, 124); g.lineTo(152, 124); g.lineTo(152, 214); g.lineTo(104, 214); g.lineTo(104, 124); g.lineTo(60, 124); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(80,30,30,0.6)'; g.lineWidth = 4; g.stroke();
    });
    T.swirl = tex(128, 128, (g) => { g.translate(64, 64); for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let a = 0; a < 4.5; a += 0.1) { const r = 6 + a * 11; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); } });
    for (const k of ['barn', 'straw', 'rock', 'road', 'ice']) T[k].wrapS = T[k].wrapT = THREE.RepeatWrapping;
    for (const k of ['clock', 'drum', 'swirl']) T[k].wrapS = T[k].wrapT = THREE.ClampToEdgeWrapping;
  }
  function moreMaterials() {
    const L = (map, o = {}) => new THREE.MeshLambertMaterial({ map, color: '#ffffff', dithering: true, ...o });
    Object.assign(MAT, { barn: L(T.barn), straw: L(T.straw), rock: L(T.rock, { side: THREE.DoubleSide }), road: L(T.road), ice: L(T.ice), clock: L(T.clock), drum: L(T.drum), redPaint: L(T.plaster, { color: '#b6503f' }), creamPaint: L(T.plaster, { color: '#f3e7c4' }), trim: L(T.plaster, { color: '#f4ecdc' }) });
  }
  // walls lean and bow a little, but tops stay level so you stand on them where you see them
  const wob = v => { v.x += Math.sin(v.y * 0.9 + v.z * 0.37) * 0.04 * Math.min(1, v.y); v.z += Math.sin(v.x * 0.53 + v.y * 0.8) * 0.04 * Math.min(1, v.y); };
  // the four outward faces of a box: a frame on each (x along the face, y up, z out of it)
  const faces = b => [
    { axis: 'x', at: b.maxZ, out: 1, a0: b.minX, a1: b.maxX, nx: 0, nz: 1 }, { axis: 'x', at: b.minZ, out: -1, a0: b.minX, a1: b.maxX, nx: 0, nz: -1 },
    { axis: 'z', at: b.maxX, out: 1, a0: b.minZ, a1: b.maxZ, nx: 1, nz: 0 }, { axis: 'z', at: b.minX, out: -1, a0: b.minZ, a1: b.maxZ, nx: -1, nz: 0 },
  ];
  const placeW = (mat, g, m, uvs) => { g.applyMatrix4(m); if (uvs) planarUV(g, uvs); return put(mat, warp(g, wob)); };
  // a window on a wall: lit glass in a frame, glazing bars, a sill with snow on it, shutters left ajar
  function facadeWindow(m, w, h, shutters = true) {
    placeW(MAT.glass, new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.035), m);
    placeW(MAT.beam, boxG(-0.025, 0.025, 0, h, 0.03, 0.07), m, 2); placeW(MAT.beam, boxG(-w / 2, w / 2, h * 0.52, h * 0.58, 0.03, 0.07), m, 2);
    for (const [x0, x1, y0, y1] of [[-w / 2 - 0.1, -w / 2 + 0.02, -0.05, h + 0.08], [w / 2 - 0.02, w / 2 + 0.1, -0.05, h + 0.08], [-w / 2 - 0.12, w / 2 + 0.12, h - 0.02, h + 0.14]]) placeW(MAT.beam, boxG(x0, x1, y0, y1, 0, 0.1), m, 2);
    placeW(MAT.wood, boxG(-w / 2 - 0.16, w / 2 + 0.16, -0.12, 0, 0, 0.24), m, 2);
    placeW(MAT.snow, lumpG(0, 0.03, 0.12, w / 2 + 0.12, 0.08, 0.13, 6), m);
    if (shutters) for (const sd of [-1, 1]) { const sh = boxG(0, w / 2 + 0.04, 0, h, 0, 0.05), ang = sd * rr(0.25, 0.7); sh.applyMatrix4(new THREE.Matrix4().makeRotationY(sd > 0 ? -ang : ang + Math.PI).setPosition(sd * (w / 2 + 0.1), rr(-0.03, 0.03), 0.04)); placeW(MAT.shutter, sh, m); }
  }
  function facadeDoor(m, w, h, mat = MAT.door) {
    placeW(mat, boxG(-w / 2, w / 2, 0, h, 0, 0.07), m);
    for (const [x0, x1, y0, y1] of [[-w / 2 - 0.16, -w / 2, 0, h + 0.14], [w / 2, w / 2 + 0.16, 0, h + 0.14], [-w / 2 - 0.2, w / 2 + 0.2, h, h + 0.24]]) placeW(MAT.beam, boxG(x0, x1, y0, y1, 0, 0.12), m, 2);
    placeW(MAT.coal, new THREE.SphereGeometry(0.05, 8, 6).translate(w * 0.32, h * 0.48, 0.1), m);
    placeW(MAT.stone, boxG(-w / 2 - 0.25, w / 2 + 0.25, 0, 0.12, 0, 0.5), m, 0.8);
  }
  // windows along each face (and one door facing the middle of the map, for ground-floor pieces)
  function facades(b, y0, y1, o) {
    const H = y1 - y0; if (H < 1.6 || o.windows === false) return;
    const toMid = Math.atan2(-b.cz, -b.cx);
    let doorFace = -1; if (o.door && y0 === 0) { let best = -2; faces(b).forEach((f, i) => { const d = f.nx * Math.cos(toMid) + f.nz * Math.sin(toMid); if (f.a1 - f.a0 > 2.4 && d > best) { best = d; doorFace = i; } }); }
    faces(b).forEach((f, fi) => {
      const L = f.a1 - f.a0, n = Math.max(0, Math.floor((L - 0.6) / 2.7)), sp = L / Math.max(1, n);
      const wh = Math.min(1.05, H * 0.36), ww = Math.min(1.05, wh * 1.05), wy = y0 + Math.max(0.75, Math.min(1.3, H * 0.38));
      for (let i = 0; i < n; i++) {
        const along = f.a0 + sp * (i + 0.5);
        if (fi === doorFace && i === Math.floor(n / 2)) { facadeDoor(frameOn(f.axis, along, y0, f.at, f.out), 1.15, Math.min(2.1, H - 0.4), o.doorMat); continue; }
        facadeWindow(frameOn(f.axis, along, wy, f.at, f.out), ww, wh, o.shutters !== false);
        if (o.rows === 2 && H > 4.4) facadeWindow(frameOn(f.axis, along, y0 + H * 0.66, f.at, f.out), ww * 0.8, wh * 0.85, false);
      }
      if (fi === doorFace && n === 0) facadeDoor(frameOn(f.axis, (f.a0 + f.a1) / 2, y0, f.at, f.out), 1.15, Math.min(2.1, H - 0.4), o.doorMat);
    });
  }
  // half-timbering: corner posts, bands, braces
  function timber(b, y0, y1) {
    const H = y1 - y0, e = 0.03, bm = (a, c, w = 0.16) => put(MAT.beam, warp(planarUV(beamG(a, c, w, w), 1.2), wob));
    for (const [x, z] of [[b.minX, b.minZ], [b.maxX, b.minZ], [b.minX, b.maxZ], [b.maxX, b.maxZ]]) bm(V3(x, y0, z), V3(x, y1, z), 0.24);
    for (const f of faces(b)) {
      const P = (a, y) => f.axis === 'x' ? V3(a, y, f.at + f.out * e) : V3(f.at + f.out * e, y, a);
      bm(P(f.a0, y1 - 0.12), P(f.a1, y1 - 0.12)); bm(P(f.a0, y0 + 0.12), P(f.a1, y0 + 0.12));
      const L = f.a1 - f.a0; if (L > 2.5 && H > 1.8) { bm(P(f.a0 + 0.15, y0 + 0.2), P(f.a0 + Math.min(1.3, L * 0.25), y1 - 0.2)); bm(P(f.a1 - 0.15, y0 + 0.2), P(f.a1 - Math.min(1.3, L * 0.25), y1 - 0.2)); }
    }
  }
  // an eave of shingles round the top: curved, with snow on it and icicles at its edge
  function skirt(b, drop) {
    const y1 = b.top;
    for (const f of faces(b)) {
      const F = (u, v, o, lift = 0) => { const ext = 0.42 * v, a = f.a0 - ext + (f.a1 - f.a0 + ext * 2) * u, outD = 0.03 + v * 0.42, y = y1 - 0.12 - v * drop + 0.06 * Math.sin(Math.PI * v) + lift; return f.axis === 'x' ? o.set(a, y, f.at + f.out * outD) : o.set(f.at + f.out * outD, y, a); };
      put(MAT.shingles, warp(sheet((u, v, o) => F(u, v, o), Math.max(4, Math.round((f.a1 - f.a0) * 1.5)), 3, [(f.a1 - f.a0) / 2, 0.4]), wob));
      put(MAT.snow, warp(sheet((u, v, o) => F(u, v * 0.88, o, 0.09 * Math.sin(Math.PI * Math.min(1, v * 1.1)) * sstep(0, 0.04, u) * sstep(1, 0.96, u) + 0.02), Math.max(4, Math.round((f.a1 - f.a0) * 1.5)), 3, [(f.a1 - f.a0) / 3, 0.3]), wob));
      const p = V3(); const n = Math.round((f.a1 - f.a0) / 1.1);
      for (let i = 0; i < n; i++) { F(rr(0.06, 0.94), 1, p); wob(p); icicles.push([p.x, p.y - 0.02, p.z, rr(0.15, 0.55), rr(0.03, 0.055)]); }
    }
  }
  // snow on a flat top you can stand on: level with the top, a rolled lip over every edge
  function snowTop(b, lipR = 0.13) {
    put(MAT.snow, boxG(b.minX - 0.03, b.maxX + 0.03, b.top - 0.16, b.top + 0.025, b.minZ - 0.03, b.maxZ + 0.03));
    for (const f of faces(b)) {
      const pts = []; const nSeg = Math.max(4, Math.min(12, Math.round((f.a1 - f.a0) * 1.2))); for (let i = 0; i <= nSeg; i++) { const a = f.a0 + (f.a1 - f.a0) * i / nSeg; pts.push(f.axis === 'x' ? V3(a, b.top - 0.03, f.at + f.out * 0.05) : V3(f.at + f.out * 0.05, b.top - 0.03, a)); }
      put(MAT.snow, tubeG(pts, t => lipR * (0.75 + 0.25 * Math.sin(t * 19 + f.at)), 6, { lump: 0.15 }));
    }
  }
  function drifts(b) {
    for (const f of faces(b)) { const n = Math.max(1, Math.round((f.a1 - f.a0) / 2.6)); for (let i = 0; i < n; i++) { const a = rr(f.a0 + 0.3, f.a1 - 0.3), x = f.axis === 'x' ? a : f.at + f.out * 0.2, z = f.axis === 'x' ? f.at + f.out * 0.2 : a; put(MAT.snow, lumpG(x, 0.02, z, rr(0.5, 0.95), rr(0.25, 0.5), rr(0.4, 0.7))); } }
  }
  function block(b, o) {
    const y0 = b.bottom, y1 = b.top, H = y1 - y0;
    put(o.mat, warp(planarUV(boxG(b.minX, b.maxX, y0, y1, b.minZ, b.maxZ), o.uv || 0.5), wob));
    let wy0 = y0;
    if (o.base && y0 === 0) { put(MAT.stone, warp(planarUV(boxG(b.minX - 0.08, b.maxX + 0.08, 0, 0.5, b.minZ - 0.08, b.maxZ + 0.08), 0.6), wob)); wy0 = 0.5; }
    if (o.timber) timber(b, wy0, y1);
    facades(b, y0, y1, o);
    if (o.skirt !== false) skirt(b, o.drop || clamp(H * 0.22, 0.35, 0.75));
    snowTop(b);
    if (y0 === 0) { drifts(b); blob(b.cx, b.cz, b.w + 1.8, b.d + 1.8, 0.4); }
  }
  // the keep: stone, a buttress at each corner, a big door
  function keep(b) {
    block(b, { mat: MAT.stone, uv: 0.42, door: true, rows: 2, drop: 0.7 });
    for (const [x, z] of [[b.minX, b.minZ], [b.maxX, b.minZ], [b.minX, b.maxZ], [b.maxX, b.maxZ]]) {
      put(MAT.stone, warp(planarUV(boxG(x - 0.55, x + 0.55, 0, b.top - 0.5, z - 0.55, z + 0.55), 0.42), wob));
      put(MAT.snow, lumpG(x, b.top - 0.48, z, 0.62, 0.18, 0.62));
    }
  }
  // the clock tower on top of the keep: plaster and beams, a clock on every side
  function clockTower(b) {
    block(b, { mat: MAT.plaster, uv: 0.6, timber: true, windows: false, drop: 0.55 });
    for (const f of faces(b)) {
      const m = frameOn(f.axis, (f.a0 + f.a1) / 2, b.bottom + (b.top - b.bottom) * 0.5, f.at, f.out);
      placeW(MAT.clock, new THREE.CircleGeometry(1.15, 28).translate(0, 0, 0.06), m);
      placeW(MAT.beam, new THREE.TorusGeometry(1.18, 0.09, 6, 28).translate(0, 0, 0.06), m);
    }
  }
  function footbridge(b) {
    const alongX = b.w > b.d;
    put(MAT.planks, warp(planarUV(boxG(b.minX, b.maxX, b.bottom + 0.12, b.top, b.minZ, b.maxZ), 0.5), v => v));
    for (const sd of [-1, 1]) { const g = alongX ? boxG(b.minX - 0.1, b.maxX + 0.1, b.bottom - 0.05, b.bottom + 0.3, (sd < 0 ? b.minZ : b.maxZ) - 0.12, (sd < 0 ? b.minZ : b.maxZ) + 0.12) : boxG((sd < 0 ? b.minX : b.maxX) - 0.12, (sd < 0 ? b.minX : b.maxX) + 0.12, b.bottom - 0.05, b.bottom + 0.3, b.minZ - 0.1, b.maxZ + 0.1); put(MAT.beam, planarUV(g, 1)); }
    // legs on the outer half only (the sweeping log passes under the inner half)
    const ol = Math.hypot(b.cx, b.cz) || 1, ux = b.cx / ol, uz = b.cz / ol;
    for (const k of [1.95, 6.75]) for (const sd of [-1, 1]) {
      const x = b.cx + ux * k + (alongX ? 0 : sd * (b.w / 2 - 0.2)), z = b.cz + uz * k + (alongX ? sd * (b.d / 2 - 0.2) : 0);
      put(MAT.wood, tubeG([V3(x, -0.1, z), V3(x + rr(-0.05, 0.05), b.bottom, z + rr(-0.05, 0.05))], () => 0.16, 8, { ridge: 0.06, ridges: 4, vRep: 2 }));
      put(MAT.snow, lumpG(x, 0, z, 0.45, 0.22, 0.45, 8));
    }
    snowTop(b, 0.1);
    for (let i = 0; i < Math.round(Math.max(b.w, b.d) / 1.4); i++) { const a = rr(0.05, 0.95), sd = rnd() < 0.5 ? -1 : 1; const x = alongX ? b.minX + a * b.w : (sd < 0 ? b.minX : b.maxX) + sd * 0.1, z = alongX ? (sd < 0 ? b.minZ : b.maxZ) + sd * 0.1 : b.minZ + a * b.d; icicles.push([x, b.bottom - 0.02, z, rr(0.12, 0.45), rr(0.03, 0.05)]); }
    blob(b.cx, b.cz, b.w + 1, b.d + 1, 0.22);
  }
  // the plateau: snow on top, rock cliffs dropping to a frozen lake, hills and a village in the valley below
  const VALLEY = -10.5;
  const valleyH = (x, z) => { const o = Math.max(Math.abs(x), Math.abs(z)) - 95; return VALLEY + (o > 0 ? (Math.sin(x * 0.05) * Math.cos(z * 0.045) * 6 + 6) * sstep(0, 40, o) + o * 0.08 : 0); };
  function plateau(scene) {
    const E = HALF;
    { const g = new THREE.PlaneGeometry(E * 2, E * 2, 40, 40); g.rotateX(-Math.PI / 2); const U = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 9, P.getZ(i) / 9); g.computeVertexNormals(); const m = new THREE.Mesh(g, MAT.ground); m.receiveShadow = true; scene.add(m); }
    for (const f of [{ axis: 'x', at: E, out: 1 }, { axis: 'x', at: -E, out: -1 }, { axis: 'z', at: E, out: 1 }, { axis: 'z', at: -E, out: -1 }]) {
      const cliff = sheet((u, v, o) => { const a = -E + u * E * 2, y = -v * (-VALLEY + 0.3), d = (0.15 + 1.1 * Math.sin(a * 0.31 + v * 4) * Math.sin(a * 0.13 + v * 7) + 0.6 * v) * sstep(0, 0.12, v) * sstep(0, 0.02, u) * sstep(1, 0.98, u); return f.axis === 'x' ? o.set(a, y, f.at + f.out * d) : o.set(f.at + f.out * d, y, a); }, 80, 10, [E * 2 / 6, 2]);
      put(MAT.rock, cliff);
      const pts = []; for (let i = 0; i <= 60; i++) { const a = -E + i / 60 * E * 2; pts.push(f.axis === 'x' ? V3(a, -0.12, f.at + f.out * 0.18) : V3(f.at + f.out * 0.18, -0.12, a)); }
      put(MAT.snow, tubeG(pts, t => 0.38 * (0.8 + 0.2 * Math.sin(t * 61)), 9, { lump: 0.18 }));
      for (let i = 0; i < 46; i++) { const a = -E + rnd() * E * 2; icicles.push(f.axis === 'x' ? [a, -0.42, f.at + f.out * 0.32, rr(0.3, 1.1), rr(0.05, 0.09)] : [f.at + f.out * 0.32, -0.42, a, rr(0.3, 1.1), rr(0.05, 0.09)]); }
    }
    // the frozen lake right under the cliffs, then snowy hills
    { const g = new THREE.PlaneGeometry(220, 220); g.rotateX(-Math.PI / 2); g.translate(0, VALLEY + 0.05, 0); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 6, U.getY(i) * 6); const m = new THREE.Mesh(g, MAT.ice); m.receiveShadow = true; scene.add(m); }
    { const N = 90, size = 640, g = new THREE.PlaneGeometry(size, size, N, N); g.rotateX(-Math.PI / 2); const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, valleyH(x, z) - (Math.max(Math.abs(x), Math.abs(z)) < 110 ? 0.3 : 0)); U.setXY(i, x / 14, z / 14); } g.computeVertexNormals(); const m = new THREE.Mesh(g, MAT.ground); m.receiveShadow = true; scene.add(m); }
    // firs and little houses on the hills round the valley
    for (let i = 0; i < (LOWP ? 18 : 34); i++) { const a = rnd() * TAU, r = rr(118, 190), x = Math.cos(a) * r, z = Math.sin(a) * r, y = valleyH(x, z); const g0 = parts.size; fir({ cx: x, cz: z, s: rr(2.2, 3.6), far: true, y }); }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + rr(-0.15, 0.15), r = rr(122, 165), x = Math.cos(a) * r, z = Math.sin(a) * r, y = valleyH(x, z), s = rr(1.4, 2);
      if (PK.add('house.far', x, y - 0.3, z, PK.tall('house.far', 7.4 * s), -a + Math.PI / 2)) continue;
      const m = new THREE.Matrix4().compose(V3(x, y - 0.3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0)), V3(s, s, s));
      const bx = boxG(-3, 3, 0, 2.6, -2.2, 2.2); bx.applyMatrix4(m); put(rnd() < 0.4 ? MAT.barn : MAT.planks, planarUV(bx, 0.5 / s));
      for (const sd of [-1, 1]) { const rf = sheet((u, v, o) => o.set(-3.5 + u * 7, 2.5 + 2.2 * v - 0.15 * Math.sin(Math.PI * v), sd * 2.7 * (1 - v)), 6, 4, [3, 1.5]); rf.applyMatrix4(m); put(MAT.shingles, rf); const sn = sheet((u, v, o) => o.set(-3.5 + u * 7, 2.5 + 2.2 * v - 0.15 * Math.sin(Math.PI * v) + 0.25, sd * 2.7 * (1 - v)), 6, 4); sn.applyMatrix4(m); put(MAT.snow, sn); }
      for (const ox of [-1.4, 1.4]) { const gl = new THREE.PlaneGeometry(0.9, 0.8).translate(ox, 1.4, 2.21); gl.applyMatrix4(m); put(MAT.glass, gl); }
    }
  }
  // cobbled roads out from the keep along the four axes, and a cobbled square round it
  function roads(scene) {
    const list = [];
    for (let q = 0; q < 4; q++) { const g = new THREE.PlaneGeometry(3.2, 52, 1, 20); g.rotateX(-Math.PI / 2); g.translate(0, 0.012, -(9 + 26)); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + Math.sin(P.getZ(i) * 0.2) * 0.4); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 1.2, U.getY(i) * 20); g.rotateY(q * Math.PI / 2); list.push(g); }
    { const g = new THREE.RingGeometry(6.2, 10.5, 48, 2); g.rotateX(-Math.PI / 2); g.translate(0, 0.014, 0); const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 3.2, P.getZ(i) / 3.2); list.push(g); }
    const m = new THREE.Mesh(merge(list), MAT.road); m.receiveShadow = true; scene.add(m);
    for (let q = 0; q < 4; q++) for (let z = 11; z < 60; z += rr(2.2, 3.4)) for (const sd of [-1, 1]) { const [x, zz] = MAP.rq(sd * (1.9 + rr(0, 0.3)) + Math.sin(-z * 0.2) * 0.4, -z, q); if (MAP.boxes.some(b => x > b.minX - 0.6 && x < b.maxX + 0.6 && zz > b.minZ - 0.6 && zz < b.maxZ + 0.6 && b.bottom < 0.5)) continue; put(MAT.snow, lumpG(x, 0, zz, rr(0.45, 0.75), rr(0.16, 0.32), rr(0.6, 1.0), 7)); }
  }
  let LOWP = false;
  function buildPage(ctx) {
    const { scene, puff } = ctx; LOWP = !!ctx.LOW;
    LaneScene.puff = puff; S = 424242; timeU = ctx.timeU;
    makeTextures(); moreTextures(); makeMaterials(); moreMaterials();
    plateau(scene); roads(scene);
    for (const b of MAP.boxes) {
      if (b.kind === 'tower') keep(b);
      else if (b.kind === 'tower2') clockTower(b);
      else if (b.kind === 'book') block(b, b.bottom > 0 ? { mat: MAT.plaster, uv: 0.6, timber: true } : { mat: MAT.planks, base: true, door: true });
      else if (b.kind === 'notebook') block(b, b.bottom > 0 ? { mat: MAT.barn, timber: false } : { mat: MAT.barn, base: true, door: true, doorMat: MAT.door });
      else if (b.kind === 'cup') block(b, { mat: MAT.stone, uv: 0.42, rows: 2, door: true, drop: 0.6 });
      else if (b.kind === 'pbox') block(b, { mat: MAT.wood, door: true, base: true });
      else if (b.kind === 'book2' || b.kind === 'book3') block(b, { mat: MAT.stone, uv: 0.42, windows: false, skirt: false });
      else if (b.kind === 'bridge') footbridge(b);
      else if (PROP_H[b.kind]) marketPiece(b);
    }
    // banners on the keep: two on each face, up under the eaves
    { const K = MAP.boxes.find(b => b.kind === 'tower'); if (K) { const L = [], h = 1.9, w = h * 0.73, y = K.top * 0.66;
      for (const f of faces(K)) for (const u of [-0.31, 0.31]) { const a = (f.a0 + f.a1) / 2 + u * (f.a1 - f.a0), o = f.at + f.out * 0.09; L.push(f.axis === 'x' ? [a, y, o, f.out > 0 ? 0 : Math.PI, w, h] : [o, y, a, f.out > 0 ? Math.PI / 2 : -Math.PI / 2, w, h]); }
      banners(L); } }
    MAP.trees.forEach((t, i) => { if (t.lamp) lamp(t.x, t.z); else if (i % 3 === 1) fir({ cx: t.x, cz: t.z, s: t.s * 0.6 }); else oak({ x: t.x, z: t.z, r: t.r, s: t.s, f: t.s / 1.8 }); });
    finish(scene, ctx, [], () => 0, 280);
  }

  // ---- shared: merge the parts, icicles, cobbles, contact shadows, the sky, falling snow
  function finish(scene, ctx, stones, gH, skyR) {
    PK.flush(scene);
    for (const m of bannerQueue) scene.add(m); bannerQueue.length = 0;
    for (const [mat, list] of parts) {
      const mesh = new THREE.Mesh(merge(list), mat);
      const unlit = mat === MAT.glass || mat === MAT.lamp || mat === MAT.ice;
      // (snow rests on things that already cast the shadow; leaving it out of the shadow pass halves its cost)
      mesh.castShadow = !unlit && mat !== MAT.mortar && mat !== MAT.rock && mat !== MAT.snow; mesh.receiveShadow = !unlit;
      scene.add(mesh);
    }
    parts.clear();
    if (stones.length) {
      const g = roundedBox(0.28, [3, 1, 3]), mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: T.cobble, dithering: true }), stones.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
      stones.forEach((s, i) => { m4.compose(V3(s.x, s.y + s.h / 2 - 0.01, s.z), q.setFromEuler(new THREE.Euler(s.rx, s.ry, s.rz)), V3(s.w, s.h, s.d)); mesh.setMatrixAt(i, m4); c.set(s.c).offsetHSL(0, 0, s.k * 0.5); mesh.setColorAt(i, c); });
      mesh.castShadow = false; mesh.receiveShadow = true; scene.add(mesh);
    }
    {
      const g = new THREE.ConeGeometry(1, 1, 6); g.rotateX(Math.PI); g.translate(0, -0.5, 0);
      const mesh = new THREE.InstancedMesh(g, MAT.ice, icicles.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      icicles.forEach(([x, y, z, l, r], i) => { m4.compose(V3(x, y, z), q.setFromEuler(new THREE.Euler(rr(-0.06, 0.06), 0, rr(-0.06, 0.06))), V3(r, l, r)); mesh.setMatrixAt(i, m4); });
      scene.add(mesh);
    }
    if (blobs.length) {
      const list = blobs.map(([x, z, w, d, a, ry]) => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(-Math.PI / 2); p.rotateY(ry); p.translate(x, gH(x, z) + 0.025, z); return p; });
      const G = merge(list), al = new Float32Array(G.attributes.position.count);
      blobs.forEach((b, i) => al.fill(b[4], i * 6, i * 6 + 6));
      G.setAttribute('alpha', new THREE.BufferAttribute(al, 1));
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uMap: { value: T.blob } },
        vertexShader: 'attribute float alpha; varying vec2 vUv; varying float vA; void main() { vUv = uv; vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; varying float vA; void main() { gl_FragColor = vec4(0.25, 0.28, 0.42, texture2D(uMap, vUv).a * vA); }' });
      scene.add(new THREE.Mesh(G, mat));
    }
    { const m = new THREE.Mesh(new THREE.SphereGeometry(skyR, 32, 16), new THREE.MeshBasicMaterial({ map: T.sky, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; scene.add(m); skyMesh = m; }
    life(scene, ctx, gH);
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
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const c = T.sign.image; paintSign(c.getContext('2d'), c.width, c.height); T.sign.needsUpdate = true; });
  }
  function update(dt, camera, view) {
    updateLife(dt, camera, view);
    if (camera) PK.lodUpdate(camera.position);
    if (snowPts) { snowPts.material.uniforms.uCam.value.copy(camera.position); snowPts.material.uniforms.uScale.value = innerHeight / 800; }
    // wood smoke curling out of the chimneys
    if (smokers.length && (smokeT -= dt) <= 0 && LaneScene.puff) { smokeT = 0.32 / smokers.length; const c = smokers[(rnd() * smokers.length) | 0]; LaneScene.puff(c.x + rr(-0.1, 0.1), c.y, c.z + rr(-0.1, 0.1), { vx: rr(0.15, 0.4), vy: rr(0.6, 0.9), vz: rr(-0.1, 0.1), c: '#ddd6cc', s0: 0.22, s1: 0.85, life: 3, drag: 0.3 }); }
  }
  // ---- the moving pieces, painted (the graphics module animates them)
  // a lift: a wooden column that rises and sinks, a plank platform with snow on top
  function liftMesh(l) {
    const g = new THREE.Group(); g.position.set(l.cx, 0, l.cz);
    const colG = boxG(-l.w / 2 + 0.06, l.w / 2 - 0.06, 0, 1, -l.d / 2 + 0.06, l.d / 2 - 0.06); planarUV(colG, 0.6);
    const col = new THREE.Group(); col.add(new THREE.Mesh(colG, MAT.planks));
    // a timber frame round it: corner posts and a cross-brace on each side (it all rises and sinks together)
    const fr = [], hx = l.w / 2, hz = l.d / 2;
    for (const [x, z] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) fr.push(boxG(x - 0.1, x + 0.1, 0, 1, z - 0.1, z + 0.1));
    for (const [a, c] of [[V3(-hx, 0.05, hz + 0.03), V3(hx, 0.95, hz + 0.03)], [V3(hx, 0.05, -hz - 0.03), V3(-hx, 0.95, -hz - 0.03)], [V3(hx + 0.03, 0.05, -hz), V3(hx + 0.03, 0.95, hz)], [V3(-hx - 0.03, 0.05, hz), V3(-hx - 0.03, 0.95, -hz)]]) fr.push(beamG(a, c, 0.14, 0.06));
    col.add(new THREE.Mesh(merge(fr.map(g => planarUV(g, 1))), MAT.beam));
    col.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const plat = new THREE.Group();
    const top = new THREE.Mesh(planarUV(boxG(-l.w / 2, l.w / 2, -0.18, -0.02, -l.d / 2, l.d / 2), 0.5), MAT.planks); top.castShadow = top.receiveShadow = true;
    const sn = new THREE.Mesh(boxG(-l.w / 2 + 0.02, l.w / 2 - 0.02, -0.04, 0.02, -l.d / 2 + 0.02, l.d / 2 - 0.02), MAT.snow);
    const lip = new THREE.Mesh(merge(faces({ minX: -l.w / 2, maxX: l.w / 2, minZ: -l.d / 2, maxZ: l.d / 2 }).map(f => { const pts = []; for (let i = 0; i <= 8; i++) { const a = f.a0 + (f.a1 - f.a0) * i / 8; pts.push(f.axis === 'x' ? V3(a, -0.03, f.at + f.out * 0.04) : V3(f.at + f.out * 0.04, -0.03, a)); } return tubeG(pts, () => 0.08, 6, { lump: 0.2 }); })), MAT.snow);
    plat.add(top, sn, lip); g.add(col, plat);
    g.userData.set = h => { col.scale.y = Math.max(0.01, h); plat.position.y = h; };
    return g;
  }
  // a bounce pad: a drum with a big arrow on its skin
  function drumMesh(b) {
    const g = new THREE.Group(); g.position.set(b.cx, b.bottom, b.cz);
    const pr = b.w / 2, body = new THREE.Mesh(new THREE.CylinderGeometry(pr * 0.98, pr, 0.18, 26, 1, true), MAT.redPaint); body.position.y = 0.09;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(pr * 0.98, 0.045, 6, 28).rotateX(Math.PI / 2), MAT.creamPaint); rim.position.y = 0.18;
    const base = new THREE.Mesh(new THREE.TorusGeometry(pr, 0.04, 6, 28).rotateX(Math.PI / 2), MAT.creamPaint); base.position.y = 0.02;
    const top = new THREE.Mesh(new THREE.CircleGeometry(pr * 0.96, 26).rotateX(-Math.PI / 2), MAT.drum); top.position.y = 0.185;
    top.rotation.y = Math.atan2(-b.cx, -b.cz) + Math.PI;
    for (const m of [body, rim, base, top]) { m.castShadow = true; m.receiveShadow = true; }
    g.add(body, rim, base, top);
    return { g, top, t: 0, q: b.q };
  }
  // a teleporter: a stone well glowing with its colour, two posts and a beam over it
  function wellMesh(tp, color) {
    const g = new THREE.Group(); g.position.set(tp.x, 0, tp.z); g.scale.setScalar(tp.r / 0.75);
    const ring = new THREE.LatheGeometry([new THREE.Vector2(0.62, 0), new THREE.Vector2(0.86, 0), new THREE.Vector2(0.88, 0.32), new THREE.Vector2(0.8, 0.38), new THREE.Vector2(0.64, 0.38), new THREE.Vector2(0.62, 0.1)], 22);
    { const P = ring.attributes.position, U = ring.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, Math.atan2(P.getZ(i), P.getX(i)) / TAU * 4, P.getY(i) * 1.5); }
    ring.computeVertexNormals();
    const stones = new THREE.Mesh(ring, MAT.stone); stones.castShadow = stones.receiveShadow = true;
    const snow = new THREE.Mesh(tubeG(Array.from({ length: 25 }, (_, i) => V3(Math.cos(i / 24 * TAU) * 0.75, 0.4, Math.sin(i / 24 * TAU) * 0.75)), () => 0.1, 8, { flatY: 0.55, lump: 0.25 }), MAT.snow);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.05, 8, 32), new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.6) })); glowRing.rotation.x = -Math.PI / 2;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), new THREE.MeshBasicMaterial({ map: T.swirl, color, transparent: true, opacity: 0.9, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.26;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35) })); pool.position.y = 0.22;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 2.2, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 1.3;
    const posts = new THREE.Mesh(merge([tubeG([V3(-1.0, 0, 0), V3(-1.02, 2.2, 0.02)], () => 0.08, 6), tubeG([V3(1.0, 0, 0), V3(1.02, 2.2, -0.02)], () => 0.08, 6), tubeG(curve([[-1.15, 2.1, 0], [0, 2.35, 0], [1.15, 2.1, 0]], 8), () => 0.07, 6)]), MAT.wood);
    posts.castShadow = true;
    const cap = new THREE.Mesh(tubeG(curve([[-1.15, 2.19, 0], [0, 2.44, 0], [1.15, 2.19, 0]], 10), t => 0.07 * sstep(0, 0.1, t) * sstep(1, 0.9, t) + 0.01, 6, { flatY: 0.7, lump: 0.25 }), MAT.snow);
    g.add(stones, snow, pool, disc, glowRing, beam, posts, cap);
    return { g, disc, ring: glowRing, ringY: 0.42, color, x: tp.x, z: tp.z };
  }
  // the big erasers are hay bales now: two layers, two bales each, twine, snow on top
  function baleGroup(b) {
    if (PK.has('bale')) {
      // two generated bales side by side along the long side, each turned a different way
      const g = new THREE.Group(), long = b.w > b.d, L = long ? b.w : b.d, Sx = long ? b.d : b.w, sz = PK.geo.bale.userData.size;
      for (let i = 0; i < 2; i++) {
        const m = new THREE.Mesh(PK.geo.bale, PK.material('bale')), c = -L / 4 + i * L / 2;
        m.scale.set((L / 2 - 0.05) / sz.x, b.top / sz.y, Sx / sz.z);
        m.rotation.y = (long ? 0 : Math.PI / 2) + (i ? Math.PI : 0) + rr(-0.04, 0.04);
        m.position.set(long ? c : 0, 0, long ? 0 : c);
        m.castShadow = m.receiveShadow = true; g.add(m);
      }
      return g;
    }
    const g = new THREE.Group(), long = b.w > b.d, L = long ? b.w : b.d, Sx = long ? b.d : b.w, h = b.top, geo = roundedBox(0.16);
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(geo, MAT.straw), bl = L / 2 - 0.04, bh = h / 2 - 0.02, c = -L / 4 + i * L / 2 + rr(-0.04, 0.04);
      m.scale.set(long ? bl : Sx * rr(0.94, 1), bh, long ? Sx * rr(0.94, 1) : bl); m.position.set(long ? c : 0, bh / 2 + layer * (bh + 0.02), long ? 0 : c); m.rotation.y = rr(-0.05, 0.05);
      m.castShadow = m.receiveShadow = true; g.add(m);
    }
    const sn = new THREE.Mesh(lumpG(0, h, 0, (long ? L : Sx) * 0.46, 0.12, (long ? Sx : L) * 0.46), MAT.snow); sn.castShadow = true; g.add(sn);
    return g;
  }
  // the sweeping hazard: a great log rolling round the keep, snow along its top
  function logArm(arm, r0, r1) {
    const R = 0.42, pts = []; for (let i = 0; i <= 12; i++) pts.push(V3(r0 + (r1 - r0) * i / 12, 0.45 + Math.sin(i * 0.7) * 0.03, 0));
    const log = new THREE.Mesh(tubeG(pts, () => R, 12, { ridge: 0.06, ridges: 7, spiral: 9, uRep: 1, vRep: 4 }), MAT.bark); log.castShadow = true;
    const ends = new THREE.Mesh(merge([new THREE.CircleGeometry(R, 14).rotateY(-Math.PI / 2).translate(r0, 0.45, 0), new THREE.CircleGeometry(R, 14).rotateY(Math.PI / 2).translate(r1, 0.45, 0)]), MAT.wood);
    const sn = new THREE.Mesh(tubeG(pts.map(p => p.clone().add(V3(0, R * 0.85, 0))), t => R * 0.55 * sstep(0, 0.06, t) * sstep(1, 0.94, t) + 0.02, 8, { flatY: 0.55, lump: 0.25 }), MAT.snow); sn.castShadow = true;
    const twigs = new THREE.Mesh(merge([2.5, 4.5, 6].map(k => tubeG(curve([[r0 + k, 0.7, 0.2], [r0 + k + 0.2, 1.2, 0.35], [r0 + k + 0.1, 1.5, 0.3]], 6), t => 0.06 * (1 - t) + 0.01, 5))), MAT.bark);
    arm.add(log, ends, sn, twigs);
  }
  // the crates here are painted wood with snow on top
  let crateMat = null;
  const crateMaterial = () => crateMat || (crateMat = new THREE.MeshLambertMaterial({ map: T.crate, dithering: true }));
  return { build, buildPage, update, life: () => ({ robins, birds, glows, wind: windU.value }), crateMaterial, liftMesh, drumMesh, wellMesh, baleGroup, logArm, get mats() { return MAT; }, models: PK.any(), hasModel: k => PK.has(k), model: PK.model, image: PK.image };
})();
