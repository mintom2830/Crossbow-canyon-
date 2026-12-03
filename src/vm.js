// ===================================================================== first person: your settings, the camera at your eyes, your own hands and weapon
const SET = (() => {
  const D = { view: 'fp', fov: 90, vmFov: 52, sens: 1, invert: false, motion: 1, shake: 1, assist: true, lockTurn: true, movie: true };
  const R = { fov: [70, 110], vmFov: [45, 80], sens: [0.2, 3], motion: [0, 1], shake: [0, 1] };
  const s = { ...D };
  try { const j = JSON.parse(localStorage.getItem('dp.settings') || '{}'); for (const k in D) if (typeof j[k] === typeof D[k]) s[k] = R[k] ? clamp(j[k], R[k][0], R[k][1]) : j[k]; } catch { /* first visit */ }
  if (s.view !== 'fp' && s.view !== 'tp') s.view = 'fp';
  Object.defineProperty(s, 'save', { value() { try { localStorage.setItem('dp.settings', JSON.stringify(s)); } catch { /* private window */ } } });
  Object.defineProperty(s, 'range', { value: R });
  return s;
})();

const VM = (() => {
  const { renderer, camera: wcam, toon, sun, ray, puff } = GFX.fp;
  const INK = '#1e1d2b', GLOVE = '#fbfbf6', CUFF = '#c9cfdc';
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const Q = () => new THREE.Quaternion();
  const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const seg = (t, a, b) => smooth((t - a) / (b - a));                     // 0 before a, 1 after b, eased between
  const env = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));       // rises a→b, holds, falls c→d
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);                    // frame-rate independent approach
  const hfovToV = (h, aspect) => 2 * Math.atan(Math.tan(h * Math.PI / 360) / aspect) * 180 / Math.PI;

  // ---- the viewmodel scene: drawn after the world, over a cleared depth buffer, so it never pokes into walls
  const scene = new THREE.Scene();
  const vcam = new THREE.PerspectiveCamera(58, 1, 0.01, 4);
  const hemi = new THREE.HemisphereLight('#ffffff', '#e4dac4', 0.82);
  const key = new THREE.DirectionalLight('#fff1d8', 0.6);
  scene.add(hemi, key, key.target);
  const root = new THREE.Group(); scene.add(root);

  // ---- building toon meshes with ink outlines out of simple round parts (one draw for the colours, one for the ink)
  const lathe = (prof, n = 12) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), n);
  function capsule(L, r0, r1 = r0, n = 12, k = 4) {   // along +y from 0 to L, round at both ends
    const p = [];
    for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + i / k * Math.PI / 2; p.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    for (let i = 0; i <= k; i++) { const a = i / k * Math.PI / 2; p.push([Math.cos(a) * r1, L + Math.sin(a) * r1]); }
    return lathe(p, n);
  }
  const ball = (rx, ry = rx, rz = rx, n = 14) => new THREE.SphereGeometry(1, n, Math.max(6, n - 4)).scale(rx, ry, rz);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const toZ = g => g.rotateX(Math.PI / 2);    // +y becomes +z
  const toNZ = g => g.rotateX(-Math.PI / 2);  // +y becomes -z (forward)
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), Q().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(1, 1, 1));
  const _c = new THREE.Color();
  // parts: { g: geometry in its own frame, c: colour, m: where it goes, b: bone, fat: 'n' along normals (round parts) or 's' scaled (boxes, prisms) }
  function merge(parts, w, skinned) {
    const list = parts.map(pt => { const g = pt.g.index ? pt.g.toNonIndexed() : pt.g; if (!g.attributes.normal) g.computeVertexNormals(); return [pt, g]; });
    let n = 0; for (const [, g] of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fat = new Float32Array(n * 3), mask = new Uint8Array(n);
    const si = skinned ? new Uint16Array(n * 4) : null, sw = skinned ? new Float32Array(n * 4) : null;
    const v = V3(), nn = V3(), f = V3(), nm = new THREE.Matrix3(), bb = new THREE.Box3(), ctr = V3(), sz = V3();
    let o = 0;
    for (const [pt, g] of list) {
      const P = g.attributes.position, N = g.attributes.normal, m = pt.m || new THREE.Matrix4();
      nm.getNormalMatrix(m); _c.set(pt.c);
      if (pt.fat === 's') { bb.setFromBufferAttribute(P); bb.getCenter(ctr); bb.getSize(sz); }
      const ww = w * (pt.wk ?? 1);
      for (let i = 0; i < P.count; i++, o++) {
        v.fromBufferAttribute(P, i); nn.fromBufferAttribute(N, i);
        if (pt.fat === 's') f.set(ctr.x + (v.x - ctr.x) * (1 + 2 * ww / Math.max(sz.x, 0.004)), ctr.y + (v.y - ctr.y) * (1 + 2 * ww / Math.max(sz.y, 0.004)), ctr.z + (v.z - ctr.z) * (1 + 2 * ww / Math.max(sz.z, 0.004)));
        else f.copy(v).addScaledVector(nn, ww);
        v.applyMatrix4(m); f.applyMatrix4(m); nn.applyMatrix3(nm).normalize();
        pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z;
        nor[o * 3] = nn.x; nor[o * 3 + 1] = nn.y; nor[o * 3 + 2] = nn.z;
        fat[o * 3] = f.x; fat[o * 3 + 1] = f.y; fat[o * 3 + 2] = f.z;
        col[o * 3] = _c.r; col[o * 3 + 1] = _c.g; col[o * 3 + 2] = _c.b; mask[o] = pt.tag || 0;
        if (skinned) { si[o * 4] = pt.b || 0; sw[o * 4] = 1; }
      }
    }
    const G = new THREE.BufferGeometry(), F = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3));
    F.setAttribute('position', new THREE.BufferAttribute(fat, 3));
    if (skinned) for (const X of [G, F]) { X.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); X.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    G.userData.mask = mask;
    return [G, F];
  }
  // the hands and weapons here have their own materials (the world's have fog; these don't)
  // a softer toon ramp for the hands (they're close, and lit from wherever you look)
  const vmRamp = (() => { const t = new THREE.DataTexture(new Uint8Array([150, 196, 236, 255]), 4, 1, THREE.LuminanceFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const vcMat = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: vmRamp, vertexColors: true }), vcSkin = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: vmRamp, vertexColors: true, skinning: true });
  const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), inkSkin = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, skinning: true });
  const worldMat = toon('#ffffff', { vertexColors: true }), worldInk = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  function solid(parts, w, world) {
    const [G, F] = merge(parts, w, false), g = new THREE.Group();
    const a = new THREE.Mesh(G, world ? worldMat : vcMat), b = new THREE.Mesh(F, world ? worldInk : inkMat);
    a.castShadow = !!world; b.raycast = a.raycast = () => {};
    g.add(a, b); return g;
  }

  // ---- hands: a cartoon glove on a sleeve, one skinned mesh per arm (upper arm, forearm, hand, three fingers and a thumb)
  // Hand frame: the wrist at 0, fingers along +z, the back of the hand +y, the thumb on +x for the right hand and -x for the left.
  const UP_L = 0.3, FO_L = 0.29, KN_Z = 0.088, P_L = 0.034, D_L = 0.028;
  const POSES = {  // curl of each finger [index, middle, ring, thumb] x [base, tip], radians
    open: [0.2, 0.15, 0.25, 0.2, 0.3, 0.25, 0.15, 0.1],
    grip: [1.35, 1.25, 1.5, 1.35, 1.6, 1.4, 0.7, 0.5],
    trigger: [0.75, 0.85, 1.5, 1.35, 1.6, 1.4, 0.7, 0.5],
    point: [0, 0.02, 1.65, 1.55, 1.7, 1.55, -0.05, 0],
    hammer: [0, 0.02, 1.65, 1.55, 1.7, 1.55, 0.75, 0.5],
    cup: [0.85, 0.75, 1.0, 0.85, 1.15, 0.9, 0.35, 0.25],
    hold: [1.05, 0.95, 1.2, 1.05, 1.35, 1.1, 0.45, 0.4],
    pinch: [0.95, 0.7, 1.15, 0.9, 1.35, 1.1, 0.85, 0.45],
    flat: [0.05, 0.05, 0.05, 0.05, 0.1, 0.05, 0.1, 0.05],
  };
  const _q = Q(), _q2 = Q(), _v = V3(), _v2 = V3(), _v3 = V3(), _m = new THREE.Matrix4(), X_AX = V3(1, 0, 0), Y_AX = V3(0, 1, 0), Z_AX = V3(0, 0, 1);
  function basis(f, u, out) {  // a quaternion whose +z is f and +y is (as near as possible) u
    const z = _v.copy(f).normalize(), y = _v2.copy(u).addScaledVector(z, -u.dot(z)).normalize(), x = _v3.crossVectors(y, z);
    _m.makeBasis(x, y, z); return out.setFromRotationMatrix(_m);
  }
  class Arm {
    constructor(side) {
      this.side = side;
      const B = Array.from({ length: 11 }, () => new THREE.Bone());
      const [up, fo, ha, i0, i1, m0, m1, r0, r1, t0, t1] = B;
      this.B = B; this.up = up; this.fo = fo; this.ha = ha;
      this.fingers = [[i0, i1], [m0, m1], [r0, r1], [t0, t1]];
      const fx = [0.026 * side, 0, -0.026 * side];
      [[i0, i1], [m0, m1], [r0, r1]].forEach(([a, b], k) => { ha.add(a); a.add(b); a.position.set(fx[k], 0.003, KN_Z - Math.abs(k - 1) * 0.004); b.position.set(0, 0, P_L); a.quaternion.setFromAxisAngle(Y_AX, (1 - k) * 0.07 * side); });
      ha.add(t0); t0.add(t1); t0.position.set(0.036 * side, -0.008, 0.03); t1.position.set(0, 0, 0.03);
      const td = V3(0.62 * side, -0.3, 0.72), bend = V3(-side, -0.55, 0.35);
      basis(td, bend.clone().multiplyScalar(-1), t0.quaternion);
      this.rest = B.map(b => b.quaternion.clone());
      this.curl = POSES.open.slice();
      const holder = new THREE.Group(); holder.add(up, fo, ha); holder.updateMatrixWorld(true);
      const W = (b) => b.matrixWorld.clone();
      const parts = [
        { g: capsule(UP_L, 0.044, 0.04), c: '#3b7bff', b: 0, m: W(up), tag: 1 },
        { g: capsule(FO_L, 0.04, 0.032), c: '#3b7bff', b: 1, m: W(fo), tag: 1 },
        { g: toZ(lathe([[0, -0.034], [0.036, -0.034], [0.047, -0.016], [0.051, -0.003], [0.043, 0.012], [0, 0.012]], 14)), c: CUFF, b: 2, m: W(ha) },
        { g: ball(0.044, 0.025, 0.049), c: GLOVE, b: 2, m: W(ha).multiply(M(0, 0.001, 0.048)), fat: 's' },
      ];
      const fb = [3, 4, 5, 6, 7, 8, 9, 10];
      [[i0, i1], [m0, m1], [r0, r1], [t0, t1]].forEach(([a, b], k) => {
        const th = k === 3, r = th ? 0.0138 : 0.0128;
        parts.push({ g: toZ(capsule(th ? 0.03 : P_L, r, r * 0.95, 10, 3)), c: GLOVE, b: fb[k * 2], m: W(a) });
        parts.push({ g: toZ(capsule(th ? 0.024 : D_L, r * 0.95, r * 0.9, 10, 3)), c: GLOVE, b: fb[k * 2 + 1], m: W(b) });
      });
      const [G, F] = merge(parts, 0.0042, true);
      this.geo = G;
      this.mesh = new THREE.SkinnedMesh(G, vcSkin); this.ink = new THREE.SkinnedMesh(F, inkSkin);
      this.mesh.add(up, fo, ha); root.add(this.mesh, this.ink);
      this.mesh.updateMatrixWorld(true);
      const sk = new THREE.Skeleton(B);
      this.mesh.bind(sk); this.ink.bind(sk, this.mesh.matrixWorld);
      this.mesh.frustumCulled = this.ink.frustumCulled = false;
      this.S = V3(); this.E = V3();
    }
    color(hex) { _c.set(hex); const C = this.geo.attributes.color, mk = this.geo.userData.mask; for (let i = 0; i < mk.length; i++) if (mk[i] === 1) C.setXYZ(i, _c.r, _c.g, _c.b); C.needsUpdate = true; }
    // place the hand (wrist position + orientation), bend the elbow to reach it, and pose the fingers
    pose(S, Wp, Qh, pole, dt, target) {
      const c = this.curl, k = ease(18, dt);
      for (let i = 0; i < 8; i++) c[i] += (target[i] - c[i]) * k;
      const d = _v.subVectors(Wp, S); let L = d.length();
      // out of comfortable reach: the shoulder (off screen) comes forward so the elbow keeps a bend and the hand never lets go
      const max = (UP_L + FO_L) * 0.9;
      const sh = this.S.copy(S);
      if (L > max) { sh.addScaledVector(d, (L - max) / L); L = max; }
      if (L < 0.12) L = 0.12;
      const dir = _v.subVectors(Wp, sh).normalize();
      const ca = clamp((UP_L * UP_L + L * L - FO_L * FO_L) / (2 * UP_L * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
      const pl = _v2.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
      const E = this.E.copy(sh).addScaledVector(dir, UP_L * ca).addScaledVector(pl, UP_L * sa);
      this.up.position.copy(sh); this.up.quaternion.setFromUnitVectors(Y_AX, _v3.subVectors(E, sh).normalize());
      this.fo.position.copy(E); this.fo.quaternion.setFromUnitVectors(Y_AX, _v3.subVectors(Wp, E).normalize());
      this.ha.position.copy(Wp); this.ha.quaternion.copy(Qh);
      this.fingers.forEach(([a, b], f) => {
        a.quaternion.copy(this.rest[3 + f * 2]).multiply(_q.setFromAxisAngle(X_AX, c[f * 2]));
        b.quaternion.copy(this.rest[4 + f * 2]).multiply(_q.setFromAxisAngle(X_AX, c[f * 2 + 1]));
      });
    }
  }
  const armR = new Arm(1), armL = new Arm(-1);

  // ---- weapons. Weapon frame: forward -z, up +y, the right hand's grip near 0.
  const PINK = '#f7a8bb', BLUE = '#3b6ff0', STEEL = '#b9c0cf', DARK = '#3a3c5a', PAPER = '#f6f3ea', YEL = '#ffcf3a', WOOD = '#e9c08a';
  function penParts() {
    return [
      { g: toNZ(capsule(0.3, 0.026, 0.026, 16)), c: PAPER, m: M(0, 0, 0.11) },
      { g: toNZ(lathe([[0.0262, 0], [0.024, 0.02], [0.016, 0.05], [0.011, 0.066], [0, 0.07]], 16)), c: STEEL, m: M(0, 0, -0.185) },
      { g: toNZ(lathe([[0, 0], [0.0285, 0.004], [0.0285, 0.05], [0, 0.054]], 16)), c: BLUE, m: M(0, 0, -0.1) },
      { g: box(0.012, 0.009, 0.17), c: BLUE, m: M(0, 0.03, -0.005), fat: 's' },
      { g: box(0.007, 0.036, 0.009), c: BLUE, m: M(0, 0.048, -0.082), fat: 's' },
      { g: ball(0.0055), c: '#ff4d5e', m: M(0, 0.067, -0.082) },
      { g: box(0.008, 0.034, 0.01), c: BLUE, m: M(-0.008, 0.049, 0.07), fat: 's' },
      { g: box(0.008, 0.034, 0.01), c: BLUE, m: M(0.008, 0.049, 0.07), fat: 's' },
      { g: box(0.032, 0.095, 0.04), c: PINK, m: M(0, -0.068, 0.032, -0.25), fat: 's' },
      { g: box(0.008, 0.024, 0.009), c: DARK, m: M(0, -0.036, -0.006, 0.3), fat: 's' },
      { g: toNZ(lathe([[0.03, 0], [0.03, 0.006], [0.0, 0.007]], 16)), c: BLUE, m: M(0, 0, 0.115) },
    ];
  }
  function penMag() { return [{ g: capsule(0.07, 0.012, 0.012, 12, 3), c: '#5b8def', m: M(0, -0.07, 0) }, { g: lathe([[0, 0], [0.0135, 0], [0.0135, 0.012], [0, 0.013]], 12), c: PAPER, m: M(0, -0.082, 0) }]; }
  function penButton() { return [{ g: toZ(capsule(0.022, 0.012, 0.011, 12, 3)), c: BLUE, m: M(0, 0, 0) }]; }
  function pencilParts() {
    const hex = new THREE.CylinderGeometry(0.022, 0.022, 0.6, 6, 1); hex.rotateX(Math.PI / 2); hex.rotateZ(Math.PI / 6);
    return [
      { g: hex, c: YEL, m: M(0, 0, -0.1), fat: 's' },
      { g: toNZ(lathe([[0.022, 0], [0.014, 0.04], [0.007, 0.075], [0, 0.077]], 12)), c: WOOD, m: M(0, 0, -0.4) },
      { g: toNZ(lathe([[0.0075, 0], [0.004, 0.012], [0, 0.02]], 10)), c: DARK, m: M(0, 0, -0.472) },
      { g: toNZ(lathe([[0, 0], [0.0242, 0.002], [0.0242, 0.036], [0, 0.038]], 14)), c: STEEL, m: M(0, 0, 0.236) },
      { g: toZ(capsule(0.03, 0.023, 0.026, 14)), c: PINK, m: M(0, 0, 0.24) },
      { g: ball(0.03, 0.05, 0.028), c: PINK, m: M(0, -0.012, 0.29), fat: 's' },
      { g: toNZ(lathe([[0, 0], [0.019, 0.002], [0.019, 0.19], [0, 0.192]], 16)), c: '#5b8def', m: M(0, 0.055, 0.075) },
      { g: toNZ(lathe([[0, 0], [0.0225, 0], [0.0225, 0.022], [0, 0.023]], 16)), c: BLUE, m: M(0, 0.055, 0.08) },
      { g: toNZ(lathe([[0, 0], [0.0225, 0], [0.0225, 0.022], [0, 0.023]], 16)), c: BLUE, m: M(0, 0.055, -0.1) },
      { g: toNZ(lathe([[0, 0], [0.016, 0.001], [0, 0.002]], 14)), c: '#cdefff', m: M(0, 0.055, -0.123) },
      { g: box(0.012, 0.026, 0.05), c: DARK, m: M(0, 0.033, -0.01), fat: 's' },
      { g: box(0.03, 0.095, 0.04), c: DARK, m: M(0, -0.066, 0.11, -0.25), fat: 's' },
      { g: box(0.008, 0.024, 0.009), c: STEEL, m: M(0, -0.034, 0.072, 0.3), fat: 's' },
    ];
  }
  // the sharpener crank on the left side works the action: an arm that turns about the x axis, a pink knob for the left hand
  function crankParts() { return [{ g: box(0.006, 0.05, 0.009), c: STEEL, m: M(-0.008, -0.025, 0), fat: 's' }, { g: ball(0.011), c: PINK, m: M(-0.016, -0.05, 0) }, { g: capsule(0.012, 0.008, 0.008, 10, 2).rotateZ(Math.PI / 2), c: STEEL, m: M(0.004, 0, 0) }]; }
  // grips: where a hand's anchor point (hand frame) lands on the weapon, which way the fingers point (f) and the back of the hand faces (u)
  const PALM = V3(0, -0.026, 0.047), KNUCK = V3(0.026, 0.003, KN_Z);
  const WDEF = [
    { // the finger gun: the right hand is the gun, the left hand cups under it
      hip: [0.36, -0.5, 0.52], ads: { sight: V3(0, 0.024, -0.06), dist: 0.62 }, adsRate: 8, muzzle: V3(0, 0.004, -0.074),
      R: { at: V3(0, 0, 0), anchor: KNUCK, f: V3(0, 0.08, -1), u: V3(1, 0.2, 0), pose: 'point' },
      L: { at: V3(-0.004, -0.05, 0.05), anchor: PALM, f: V3(0.75, 0.15, -0.55), u: V3(-0.25, -1, -0.15), pose: 'cup' },
      kick: { z: 0.045, rx: 0.3, ry: 0.03, rz: 0.04, cam: 0.009 }, flash: 0.045, sprint: 1,
    },
    { // the pen blaster: pistol grip, the left hand under the blue band
      hip: [0.4, -0.52, 0.6], ads: { sight: V3(0, 0.066, 0.07), dist: 0.44 }, adsRate: 7, muzzle: V3(0, 0, -0.26),
      R: { at: V3(0.018, -0.062, 0.03), anchor: PALM, f: V3(0, -0.25, -0.97), u: V3(1, 0, 0), pose: 'trigger' },
      L: { at: V3(0, -0.028, -0.125), anchor: PALM, f: V3(0.5, 0.05, -0.85), u: V3(-0.2, -1, 0), pose: 'hold' },
      kick: { z: 0.028, rx: 0.07, ry: 0.025, rz: 0.03, cam: 0.0055 }, flash: 0.05, sprint: 1,
      magAt: V3(0, -0.026, -0.072), buttonAt: V3(0, 0, 0.118),
    },
    { // the pencil rifle: a long pencil with a scope, the sharpener crank works the action
      hip: [0.38, -0.5, 0.66], ads: { sight: V3(0, 0.055, 0.09), dist: 0.14 }, adsRate: 4.5, muzzle: V3(0, 0, -0.495),
      R: { at: V3(0.018, -0.06, 0.108), anchor: PALM, f: V3(0, -0.25, -0.97), u: V3(1, 0, 0), pose: 'trigger' },
      L: { at: V3(0, -0.024, -0.2), anchor: PALM, f: V3(0.5, 0.05, -0.85), u: V3(-0.2, -1, 0), pose: 'hold' },
      kick: { z: 0.07, rx: 0.2, ry: 0.04, rz: 0.06, cam: 0.03 }, flash: 0.08, sprint: 1,
      crankAt: V3(-0.022, 0.0, 0.17), scope: true,
    },
  ];
  // the pen blaster and pencil rifle from your reference (generated models), fitted so the tip sits on the drawn one's
  // muzzle and the handle on its grip: the hands, sights, flash and recoil all stay where they were
  function modelGun(i, world) {
    const src = LaneScene.model && LaneScene.model(i === 1 ? 'pen' : 'pencil'); if (!src) return null;
    const D = WDEF[i], G0 = src.geo, P0 = G0.attributes.position, bb = new THREE.Box3().setFromBufferAttribute(P0), len = bb.max.z - bb.min.z;
    let ty = 0, tn = 0; for (let j = 0; j < P0.count; j++) if (P0.getZ(j) < bb.min.z + len * 0.06) { ty += P0.getY(j); tn++; }
    ty /= Math.max(1, tn);   // the barrel's middle, at the tip
    const s = (D.R.at.z - D.muzzle.z) / (src.foot[1] - bb.min.z);
    const g = G0.clone(); g.translate(0, -ty, -bb.min.z); g.scale(s, s, s); g.translate(0, 0, D.muzzle.z);
    const P = g.attributes.position, N = g.attributes.normal, w = world ? 0.006 : 0.0032, fat = new Float32Array(P.count * 3);
    for (let j = 0; j < P.count; j++) { fat[j * 3] = P.getX(j) + N.getX(j) * w; fat[j * 3 + 1] = P.getY(j) + N.getY(j) * w; fat[j * 3 + 2] = P.getZ(j) + N.getZ(j) * w; }
    const F = new THREE.BufferGeometry(); F.setAttribute('position', new THREE.BufferAttribute(fat, 3)); F.setIndex(g.index);
    const mat = world ? toon('#ffffff', { map: src.map }) : new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: vmRamp, map: src.map });
    const a = new THREE.Mesh(g, mat), ink = new THREE.Mesh(F, world ? worldInk : inkMat); a.castShadow = !!world; a.raycast = ink.raycast = () => {};
    const out = new THREE.Group(); out.add(a, ink);
    if (!world && !D.scope) {   // the sight just over the top of the new body, so aiming down the sights looks over all of it
      let top = -1; for (let j = 0; j < P.count; j++) top = Math.max(top, P.getY(j));
      if (top > D.ads.sight.y - 0.01) D.ads.sight.y = top + 0.01;
    }
    return out;
  }
  const MODEL_GUNS = [false, false, false];
  const guns = [null, ...[1, 2].map(i => { const m = modelGun(i, false); MODEL_GUNS[i] = !!m; return m || solid(i === 1 ? penParts() : pencilParts(), 0.0034); })];
  const mag = solid(penMag(), 0.003), button = solid(penButton(), 0.003), crank = solid(crankParts(), 0.003);
  for (const g of [guns[1], guns[2], mag, button, crank]) { g.visible = false; root.add(g); }
  // the cartoon muzzle flash: an inked yellow star
  const star = (r0, r1, n) => { const s = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? r1 : r0; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); } return new THREE.ShapeGeometry(s); };
  const flash = new THREE.Group();
  const flashInk = new THREE.Mesh(star(1.18, 0.5, 7), new THREE.MeshBasicMaterial({ color: INK, depthWrite: false, transparent: true }));
  const flashCol = new THREE.Mesh(star(1, 0.42, 7), new THREE.MeshBasicMaterial({ color: '#ffd93d', depthWrite: false, transparent: true }));
  const flashCore = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), new THREE.MeshBasicMaterial({ color: '#fffdf4', depthWrite: false, transparent: true }));
  flashCol.position.z = 0.001; flashCore.position.z = 0.002; flash.add(flashInk, flashCol, flashCore); flash.renderOrder = 10; flash.visible = false; root.add(flash);
  // the same weapons for everyone else's doodles out in the world
  function weaponMesh(i) {
    if (MODEL_GUNS[i]) return modelGun(i, true);
    if (i === 1) { const g = solid([...penParts(), ...penMag().map(p => ({ ...p, m: M(0, -0.026, -0.072).multiply(p.m) }))], 0.006, true); return g; }
    if (i === 2) return solid([...pencilParts(), ...crankParts().map(p => ({ ...p, m: M(-0.022, 0, 0.17, 0.6).multiply(p.m) }))], 0.006, true);
    return null;
  }

  // ---- springs, stepped at a fixed rate so the motion is the same at any frame rate
  class Spr {
    constructor(k, z) { this.k = k; this.d = 2 * z * Math.sqrt(k); this.x = V3(); this.v = V3(); }
    step(t, h) { const x = this.x, v = this.v, k = this.k, d = this.d; v.x += (k * (t.x - x.x) - d * v.x) * h; v.y += (k * (t.y - x.y) - d * v.y) * h; v.z += (k * (t.z - x.z) - d * v.z) * h; x.addScaledVector(v, h); }
    reset() { this.x.set(0, 0, 0); this.v.set(0, 0, 0); }
  }
  const S = {
    swayR: new Spr(110, 0.72), swayP: new Spr(110, 0.72),       // weapon lag behind your look (rotation and position)
    kickP: new Spr(240, 0.5), kickR: new Spr(200, 0.48),        // recoil (position and rotation)
    bounce: new Spr(160, 0.55),                                 // jumping, falling and landing (weapon)
    head: new Spr(120, 0.6), punch: new Spr(170, 0.5),          // landing dip and hit/shot punches (camera)
  };
  const ZERO = V3(), _t1 = V3(), _t2 = V3();
  let acc = 0;

  // ---- state
  const st = {
    on: false, pitch: 0, kick: 0, eyeH: EYE, camY: 0, snap: true, bobT: 0, bobA: 0, wasGround: true, minVy: 0, t: 0,
    ads: 0, adsT: 0, sprint: 0, crouch: 0, wall: 0, wp: 0, sw: null, act: null, lastYaw: 0, lastPitch: 0, lvY: 0, lvP: 0,
    fov: 90, flashT: 0, shake: 0, shakeT: 0, slot: -1, friction: 1, assistT: null, onTarget: false, scope: false, crankA: 0, magHand: false, btn: 0, lastShot: 0,
  };
  const look = V3(), eye = V3(), fwd = V3(), right = V3(), camQ = Q(), invQ = Q();
  const gunPos = V3(), gunQ = Q(), hipPos = V3(), hipQ = Q(), adsPos = V3(), offR = new THREE.Euler(0, 0, 0, 'YXZ'), offQ = Q();
  const muzzle = V3(), muzzleW = V3();

  function dirOf(yaw, pitch, out) { const cp = Math.cos(pitch); return out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp); }
  function lookDelta(dx, dy) {  // dx, dy in mouse pixels (other inputs scale to the same units)
    if (!st.on || (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01)) return;   // (a captured mouse can report moves of nothing)
    const W = WEAPONS[st.wp], zoom = 1 + (W.zoom - 1) * st.ads;
    const k = 0.0022 * SET.sens * st.friction / Math.pow(zoom, 0.85);
    GFX.cam.yaw -= dx * k;
    st.pitch = clamp(st.pitch - dy * k * (SET.invert ? -1 : 1), -1.45, 1.45);
    if (Math.abs(dx) + Math.abs(dy) > 1.5) GFX.cam.manualT = performance.now();   // a real turn of your own pauses the lock-on's turning for a moment
    if (Math.abs(dx) + Math.abs(dy) > 0.3) AA.lookT = performance.now();           // (and lets the aim assist know you're aiming yourself,
    AA.manY -= dx * k; AA.manP -= dy * k;                                          //  and how hard: a nudge or a flick)
  }
  function face(x, y, z, me, rate) {  // turn toward a point (the lock-on and quick shot)
    const ey = me.y + st.eyeH, dx = x - me.x, dz = z - me.z;
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(y - ey, Math.hypot(dx, dz));
    GFX.cam.yaw += angDiff(GFX.cam.yaw, yaw) * rate; st.pitch += (clamp(pitch, -1.45, 1.45) - st.pitch) * rate;
  }
  // where your shots go: along the crosshair (recoil climb included)
  function aimPoint(me, out) {
    const ey = me.y + (me.crouch ? EYE_CROUCH : EYE);
    dirOf(GFX.cam.yaw, st.pitch + st.kick, _t1);
    return out.set(me.x + _t1.x * 40, ey + _t1.y * 40, me.z + _t1.z * 40);
  }
  function setActive(on, me) {
    if (on === st.on) return;
    st.on = on;
    resetAssist();
    if (on) { st.snap = true; for (const k in S) S[k].reset(); st.ads = st.adsT = 0; st.sw = null; st.act = null; st.kick = 0; if (me) st.wp = me.wp | 0; st.pitch = clamp(st.pitch, -0.6, 0.6); }
    else { GFX.cam.init = false; HUD && HUD.scope(false); }
  }
  function resetAssist() { TL.x = TL.y = 0; AA.yv = AA.pv = 0; AA.eng = 0; AA.slot = -1; AA.hist = false; AA.pullT = 0; AA.manY = AA.manP = 0; AA.flick = 0; AA.lockW = 1; }
  function reset(me) { resetAssist(); st.snap = true; st.pitch = 0; st.kick = 0; st.act = null; st.sw = null; for (const k in S) S[k].reset(); if (me) st.wp = me.wp | 0; }
  // the local doodle fired (offline and on the host from the shot event; on a client straight from your input)
  function fire(wp) {
    const W = WDEF[wp] || WDEF[0], K = W.kick, side = Math.random() < 0.5 ? -1 : 1;
    SFX.play(['shot', 'pen', 'rifle'][wp] || 'shot', 1, 0.95 + Math.random() * 0.1);
    if (!st.on) return;
    const ads = 1 - st.ads * 0.55, mo = 0.5 + SET.motion * 0.5;
    S.kickP.v.z += K.z * 30 * ads; S.kickP.v.y += K.z * 4 * ads;
    S.kickR.v.x += K.rx * 28 * ads * mo; S.kickR.v.y += K.ry * 30 * side * mo; S.kickR.v.z += K.rz * 30 * side * mo;
    st.kick += K.cam * (st.crouch > 0.5 ? 0.6 : 1);
    S.punch.v.x += K.cam * 30 * SET.shake;
    st.flashT = 0.055; flash.rotation.z = Math.random() * TAU; const fs = W.flash * (0.85 + Math.random() * 0.3); flash.scale.set(fs, fs, fs);
    st.btn = 1; if (st.act && st.act.kind === 'inspect') st.act = null;
    st.lastShot = performance.now();
  }
  function startSwitch(to) {
    if (!st.on) { st.wp = to; return; }
    const from = st.sw ? st.sw.to : st.wp;
    if (to === from) return;
    st.sw = { t: 0, from: st.sw ? st.sw.from : st.wp, to }; st.act = null;
    SFX.play('swap', 0.7);
  }
  function startReload(wp) { if (!st.on || !WEAPONS[wp].mag) return; st.act = { kind: 'reload', wp, t: 0, dur: WEAPONS[wp].reload, s1: false, s2: false }; }
  function inspect() { if (!st.on || st.sw || (st.act && st.act.kind === 'reload')) return; st.act = { kind: 'inspect', wp: st.wp, t: 0, dur: st.wp === 0 ? 2 : 2.4 }; }
  function hurt(fromX, fromZ, me, amt) {
    if (!st.on || !me) return;
    const a = Math.atan2(fromX - me.x, fromZ - me.z), rel = angDiff(Math.atan2(-Math.sin(GFX.cam.yaw), -Math.cos(GFX.cam.yaw)), a);
    const k = (0.6 + amt / 30) * SET.shake;
    S.punch.v.z += Math.sin(rel) * 1.4 * k; S.punch.v.x -= Math.cos(rel) * 0.9 * k;
    S.swayR.v.z += Math.sin(rel) * 2 * k;
  }
  function onEvent(e, view) {
    const [, type] = e, a = e.slice(2), me = view.players[view.localSlot];
    if (a[0] !== view.localSlot) return;
    if (type === 'reload') startReload(a[1]);
    else if (type === 'switch' && st.on && (st.sw ? st.sw.to : st.wp) !== a[1]) startSwitch(a[1]);
    else if (type === 'spawn') reset(me);
    else if (type === 'jump' || type === 'jump2') { S.bounce.v.y -= 0.5; S.head.v.y += 0.25 * SET.motion; }
  }

  // ---- every frame in first person: the camera, then the hands and weapon
  // touch look, smoothed: finger moves arrive unevenly (60 to 240 a second, never in step with the screen), so they're
  // gathered and fed in over about 30 ms, and a quick swipe turns further than a slow drag (precise aim, fast 180s)
  const TL = { x: 0, y: 0 };
  function touchLook(dx, dy) { TL.x += dx; TL.y += dy; }
  function flushTouch(dt) {
    if (!TL.x && !TL.y) return;
    const k = Math.abs(TL.x) + Math.abs(TL.y) < 0.4 ? 1 : 1 - Math.exp(-dt / 0.03);
    const ax = TL.x * k, ay = TL.y * k; TL.x -= ax; TL.y -= ay;
    const sp = Math.hypot(ax, ay) / Math.max(dt, 1e-3), g = 0.85 + 0.75 * smooth((sp - 350) / 1600);
    lookDelta(ax * g, ay * g);
  }
  function place(me, view, dt) {
    st.t += dt;
    flushTouch(dt);
    const W = WEAPONS[st.wp], D = WDEF[st.wp];
    const aspect = innerWidth / innerHeight;
    // eyes: crouch lowers them smoothly; steps up and lifts are eased, falls and jumps are exact
    const crouching = !!me.crouch;
    st.eyeH += ((crouching ? EYE_CROUCH : EYE) - st.eyeH) * ease(14, dt);
    const ty = me.y + st.eyeH;
    if (st.snap || Math.abs(ty - st.camY) > 1.2 || !me.ground) st.camY = ty; else st.camY += (ty - st.camY) * ease(24, dt);
    // landing: the bigger the fall, the deeper the dip
    if (!me.ground) st.minVy = Math.min(st.minVy, me.vy);
    if (me.ground && !st.wasGround && !st.snap) { const imp = clamp(-st.minVy / 14, 0, 1.2); S.head.v.y -= imp * 1.6 * SET.motion; S.bounce.v.y -= imp * 1.2; }
    if (me.ground) st.minVy = 0;
    st.wasGround = me.ground;
    // walking bob: a figure eight timed to your real speed
    const sp = Math.hypot(me.vx, me.vz), sprinting = !!me.sprinting && me.ground;
    st.sprint += ((sprinting ? 1 : 0) - st.sprint) * ease(9, dt);
    st.crouch += ((crouching ? 1 : 0) - st.crouch) * ease(10, dt);
    st.bobT += dt * TAU * (0.2 * sp + 0.15) * (me.ground ? 1 : 0.3);
    st.bobA += ((me.ground ? clamp(sp / RUN, 0, 1.4) : 0) - st.bobA) * ease(8, dt);
    // aiming down the sights
    const wantAds = Input.ads && !sprinting && !st.sw && !(st.act && st.act.kind === 'reload') && !me.stun;
    st.adsT = clamp(st.adsT + dt * D.adsRate * (wantAds ? 1 : -1.3), 0, 1); st.ads = smooth(st.adsT);
    // look speed (for the sway)
    const dYaw = angDiff(st.lastYaw, GFX.cam.yaw), dPit = st.pitch - st.lastPitch; st.lastYaw = GFX.cam.yaw; st.lastPitch = st.pitch;
    if (dt > 0) { st.lvY += (clamp(dYaw / dt, -12, 12) - st.lvY) * ease(22, dt); st.lvP += (clamp(dPit / dt, -12, 12) - st.lvP) * ease(22, dt); }
    st.kick *= Math.exp(-dt * 6.5);
    // the camera
    const mo = SET.motion, bob = st.bobA * mo * (1 - st.ads * 0.8) * (1 + st.sprint * 0.5) * (1 - st.crouch * 0.4);
    const bx = Math.sin(st.bobT) * 0.018 * bob, by = (Math.cos(st.bobT * 2) - 1) * 0.5 * 0.03 * bob;
    let shk = 0;
    if (GFX.cam.shake > 0) { shk = GFX.cam.shake * SET.shake; GFX.cam.shake = Math.max(0, GFX.cam.shake - dt * 1.5); }
    if (REDUCED) shk = 0;
    const T = st.t, sx = (Math.sin(T * 47) + Math.sin(T * 71 + 1.3)) * 0.5 * shk * 0.12, sy = (Math.sin(T * 53 + 2.1) + Math.sin(T * 89)) * 0.5 * shk * 0.12;
    // step the springs
    acc += Math.min(dt, 0.1);
    const breathe = Math.sin(T * 1.7) * (1 - st.ads * 0.7);
    while (acc >= 1 / 240) {
      const h = 1 / 240;
      S.head.step(ZERO, h); S.punch.step(ZERO, h); S.kickP.step(ZERO, h); S.kickR.step(ZERO, h); S.bounce.step(_t1.set(0, clamp(me.ground ? 0 : -me.vy * 0.004, -0.045, 0.04), 0), h);
      const sw = (1 - st.ads * 0.75) * (0.4 + mo * 0.6);
      S.swayR.step(_t2.set(clamp(st.lvP * 0.03, -0.2, 0.2) * sw, clamp(st.lvY * 0.035, -0.25, 0.25) * sw, clamp(st.lvY * 0.02, -0.12, 0.12) * sw), h);
      S.swayP.step(_t2.set(clamp(-st.lvY * 0.006, -0.03, 0.03) * sw, clamp(-st.lvP * 0.005, -0.025, 0.025) * sw, 0), h);
      acc -= h;
    }
    dirOf(GFX.cam.yaw, 0, fwd); right.set(-fwd.z, 0, fwd.x);
    const vr = me.vx * right.x + me.vz * right.z, vf = me.vx * fwd.x + me.vz * fwd.z;
    const roll = clamp(-vr * 0.004, -0.03, 0.03) * mo + S.punch.x.z * 0.05 + Math.sin(st.bobT) * 0.004 * bob + sx * 0.3;
    eye.set(me.x, st.camY, me.z).addScaledVector(right, bx).add(_t1.set(0, by + S.head.x.y * 0.06, 0));
    wcam.position.copy(eye);
    offR.set(st.pitch + st.kick + S.punch.x.x * 0.04 + breathe * 0.0018 + sy, GFX.cam.yaw, roll, 'YXZ');
    wcam.quaternion.setFromEuler(offR);
    camQ.copy(wcam.quaternion); invQ.copy(camQ).invert();
    // lens: your field of view, wider when sprinting, zoomed by the sights
    const zoom = 1 + (W.zoom - 1) * st.ads, hf = SET.fov * (1 + st.sprint * 0.06);
    const v = Math.min(hfovToV(hf, aspect), 100), fov = 2 * Math.atan(Math.tan(v * Math.PI / 360) / zoom) * 180 / Math.PI;
    if (Math.abs(wcam.fov - fov) > 0.01 || wcam.near !== 0.09 || wcam.aspect !== aspect) { wcam.fov = fov; wcam.near = 0.09; wcam.aspect = aspect; wcam.updateProjectionMatrix(); }   // (your hands have their own camera; a deeper near plane keeps the far depth precise)
    const vf2 = Math.min(SET.vmFov, 85) * (1 - st.ads * 0.06);
    if (vcam.fov !== vf2 || vcam.aspect !== aspect) { vcam.fov = vf2; vcam.aspect = aspect; vcam.updateProjectionMatrix(); }
    // the scene's light, seen from where you look, so the hands are lit like the world around them
    key.position.copy(sun.position).sub(sun.target.position).normalize().applyQuaternion(invQ);
    hemi.position.set(0, 1, 0).applyQuaternion(invQ);
    // keep the gun down when you're right up against a wall
    dirOf(GFX.cam.yaw, st.pitch, look);
    const wd = ray(eye.x, eye.y, eye.z, look.x, look.y, look.z, 1.0);
    st.wall += ((wd < 1 ? clamp(1 - (wd - 0.35) / 0.55, 0, 1) : 0) - st.wall) * ease(10, dt);
    // aim assist for touch and controllers: a little stickiness near rivals in sight
    assist(me, view, dt);
    // weapon switching: down, swap, up
    if (st.sw) { st.sw.t += dt / SWITCH_T; if (st.sw.t >= 0.5 && st.wp !== st.sw.to) { st.wp = st.sw.to; st.act = null; } if (st.sw.t >= 1) st.sw = null; }
    else if ((me.wp | 0) !== st.wp && (me.switchT || 0) <= 0) st.wp = me.wp | 0;   // the host says otherwise: follow it
    if (st.act) { st.act.t += dt / st.act.dur; if (st.act.t >= 1 || (st.act.kind === 'reload' && st.act.wp !== st.wp)) st.act = null; }
    if (st.act && st.act.kind === 'reload' && me.reloadT <= 0 && st.act.t > 0.25 && !(App.net && App.net.role === 'client')) st.act = null;
    pose(me, dt, W);
    // the muzzle flash
    if (st.flashT > 0) { st.flashT -= dt; flash.visible = st.flashT > 0 && !st.scope; flash.position.copy(muzzle).addScaledVector(Z_AX, -0.01); flash.quaternion.identity(); }
    else flash.visible = false;
    st.scope = !!D.scope && st.ads > 0.93 && !st.sw;
    root.visible = !st.scope;
    HUD.scope(st.scope);
  }
  // ---- aim assist, the way console shooters do it on touch and controllers: it helps you stay on a rival, it never
  // aims for you. Every part fades in and out smoothly, needs a clear line of sight and weakens with distance.
  //   slowdown  the view turns slower while your crosshair is on or near a rival, so you don't overshoot them
  //   tracking  while you move, look or shoot, the view follows the rival's movement across your screen
  //   pull      pressing aim glides the crosshair onto the rival nearest it (a quarter of a second, never a jump)
  //   magnet    a shot from a crosshair on their body bends to where they'll be when it gets there (the ink is
  //             slow, so the assist keeps you on the body and the shot does the leading)
  //   lock-on   a rival who shoots you, or whom you shoot, is turned toward on a spring (it speeds up and settles)
  //             and kept in the middle of the view; small corrections of your own don't break it, a real turn
  //             away from them does, and it eases back in once you stop
  // Mouse aim gets a lighter version; Settings > Aim assist turns it all off, Settings > Lock-on the turning.
  const AA = { slot: -1, eng: 0, yv: 0, pv: 0, prevYaw: 0, prevPitch: 0, hist: false, pullT: 0, wasAim: false, lookT: -1e9, lockW: 1, manY: 0, manP: 0, flick: 0 };
  const AA_PROFILE = {
    touch: { slow: 0.45, track: 0.95, pull: 1, magnet: 1, lock: 1 },
    pad: { slow: 0.4, track: 0.9, pull: 1, magnet: 1, lock: 1 },
    mouse: { slow: 0.2, track: 0.4, pull: 0.6, magnet: 0.6, lock: 0.9 },
  };
  const _tp = V3(), _ap = V3();
  const aaProfile = () => TOUCH ? AA_PROFILE.touch : Input.padActive ? AA_PROFILE.pad : AA_PROFILE.mouse;
  // a rival's chest (where the assist keeps your crosshair)
  const aimSpot = (p, out) => out.set(p.x, p.y + (p.crouch ? 0.6 : 0.95), p.z);
  // where a shot fired now meets them: the chest, led for the flight time (a dash is too short to lead: capped at running speed)
  function leadSpot(p, out) {
    const d = Math.hypot(p.x - eye.x, p.z - eye.z), lead = d / WEAPONS[st.wp].speed, vx = p.vx || 0, vz = p.vz || 0, sp = Math.hypot(vx, vz), k = sp > RUN ? RUN / sp : 1;
    return out.set(p.x + vx * k * lead, p.y + (p.crouch ? 0.6 : 0.95), p.z + vz * k * lead);
  }
  function clearShot(at) { _tp.copy(at).sub(eye); const d = _tp.length(); return d > 0.01 && ray(eye.x, eye.y, eye.z, _tp.x / d, _tp.y / d, _tp.z / d, d) >= d - 0.25; }
  const yawTo = at => Math.atan2(-(at.x - eye.x), -(at.z - eye.z));
  const pitchTo = at => clamp(Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)), -1.45, 1.45);

  function assist(me, view, dt) {
    st.friction = 1; st.onTarget = false;
    dirOf(GFX.cam.yaw, st.pitch, look);
    const now = performance.now(), prof = aaProfile(), L = App.lock, locked = L ? view.players[L.slot] : null;
    // the rival to help with: nearest the crosshair inside a cone round it, kept while it stays in (no flicking between two)
    let best = null, bestS = 1e9, bestZone = 1, bestAng = 0, bestD = 0;
    for (const p of view.players) {
      if (p.slot === view.localSlot || !p.alive || p.out) continue;
      aimSpot(p, _ap); _tp.copy(_ap).sub(eye);
      const d = _tp.length(); if (d > 60 || d < 0.6) continue;
      const ang = Math.acos(clamp(_tp.dot(look) / d, -1, 1)), seen = clearShot(_ap);
      if (seen && ang < Math.atan(0.42 / d) * 1.15) st.onTarget = true;   // (the crosshair turns red)
      let zone = Math.atan(1.5 / d) + 0.035;
      if (p.slot === AA.slot) zone *= 1.3;
      if (locked && p.slot === L.slot) zone *= 1.5;
      if (ang > zone || !seen) continue;
      const sc = ang / zone + d / 150 - (p.slot === AA.slot ? 0.2 : 0) - (locked && p.slot === L.slot ? 0.4 : 0);
      if (sc < bestS) { bestS = sc; best = p; bestZone = zone; bestAng = ang; bestD = d; }
    }
    const manY = AA.manY, manP = AA.manP; AA.manY = AA.manP = 0;
    if (!SET.assist) { AA.eng = 0; AA.slot = -1; AA.hist = false; AA.yv = AA.pv = 0; return; }
    const moving = Math.hypot(me.vx, me.vz) > 0.8, looking = now - AA.lookT < 160, firing = Input.firing, busy = moving || looking || firing;
    // aim just pressed with a rival near the crosshair: a short, strong pull
    const aimNow = !!Input.ads;
    if (aimNow && !AA.wasAim && best) AA.pullT = 0.3;
    AA.wasAim = aimNow;
    if (AA.pullT > 0) AA.pullT -= dt;
    // how much help: full in the middle of the cone, none at its edge, less far away
    let want = 0;
    if (best) {
      if (best.slot !== AA.slot) { AA.slot = best.slot; AA.hist = false; }
      const far = bestD < 20 ? 1 : 1 - 0.55 * clamp((bestD - 20) / 40, 0, 1);
      want = (1 - smooth((bestAng / bestZone - 0.3) / 0.7)) * far;
    } else AA.hist = false;
    AA.eng += (want - AA.eng) * ease(want > AA.eng ? 8 : 5, dt);
    if (AA.eng < 0.01 && !best) AA.slot = -1;
    st.friction = 1 - prof.slow * AA.eng;                       // slowdown

    let yawT = GFX.cam.yaw, pitchT = st.pitch, K = 0;
    if (best) {
      aimSpot(best, _ap); const y = yawTo(_ap), pt = pitchTo(_ap);
      if (AA.hist && busy) {                                   // tracking (it includes your own strafing)
        const lim = 4 * dt;
        GFX.cam.yaw += clamp(angDiff(AA.prevYaw, y), -lim, lim) * prof.track * AA.eng;
        st.pitch = clamp(st.pitch + clamp(pt - AA.prevPitch, -lim, lim) * prof.track * AA.eng, -1.45, 1.45);
      }
      AA.prevYaw = y; AA.prevPitch = pt; AA.hist = true;
      yawT = y; pitchT = pt;
      if (AA.pullT > 0) K = 150 * prof.pull;                   // pull, just after aiming (lands within a degree in 0.3 s)
      else if (busy) K = (firing ? 16 : 8) * prof.magnet * AA.eng;  // a gentle centring while you're busy with them
    }
    // lock-on: a rival who shot you, or whom you shot, is turned toward and kept in the middle of the view
    let lockOn = false;
    if (locked && locked.alive && !locked.out && SET.lockTurn) {
      aimSpot(locked, _ap);
      if (clearShot(_ap)) { yawT = yawTo(_ap); pitchT = pitchTo(_ap); lockOn = true; }
    }
    // your own aiming: a small correction (under ~0.7 rad/s) or a turn toward the rival leaves the help on;
    // a real turn away from them (a flick, over ~2.5 rad/s) wins, and the help eases back in once you stop
    const away = !(best || lockOn) || (manY * angDiff(GFX.cam.yaw, yawT) + manP * (pitchT - st.pitch)) < 0;
    const rate = dt > 0 ? Math.hypot(manY, manP) / dt : 0;
    AA.flick += ((away ? smooth((rate - 0.7) / 1.8) : 0) - AA.flick) * ease(rate > 0.7 ? 14 : 3, dt);
    AA.lockW += ((1 - 0.85 * AA.flick) - AA.lockW) * ease(12, dt);
    if (lockOn) K = Math.max(K, 80 * prof.lock * AA.lockW);         // (settles in about half a second)
    if (AA.pullT <= 0) K *= 1 - 0.65 * AA.flick;
    // the turn: a critically damped spring on the view (small steps, so it's the same at any frame rate)
    // (never less damping than this: with nothing to pull toward, the turn stops at once instead of drifting on)
    const C = Math.max(2 * Math.sqrt(K), 14), n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
    for (let i = 0; i < n; i++) {
      AA.yv += (K * angDiff(GFX.cam.yaw, yawT) - C * AA.yv) * h;
      AA.pv += (K * (pitchT - st.pitch) - C * AA.pv) * h;
      AA.yv = clamp(AA.yv, -6, 6); AA.pv = clamp(AA.pv, -6, 6);
      GFX.cam.yaw += AA.yv * h; st.pitch = clamp(st.pitch + AA.pv * h, -1.45, 1.45);
    }
  }
  // a shot from a crosshair on the assisted rival's body goes to where they'll be when it gets there
  function magnet(me, out) {
    if (!SET.assist || AA.slot < 0 || AA.eng < 0.05) return out;
    const v = App.lastView, p = v && v.players[AA.slot];
    if (!p || !p.alive || p.out) return out;
    aimSpot(p, _ap); _tp.copy(_ap).sub(eye);
    const d = _tp.length(); if (d < 0.5) return out;
    dirOf(GFX.cam.yaw, st.pitch + st.kick, _t1);
    const ang = Math.acos(clamp(_tp.dot(_t1) / d, -1, 1));
    if (ang < Math.atan(0.5 / d) * aaProfile().magnet) { leadSpot(p, _ap); if (clearShot(_ap)) out.copy(_ap); }
    return out;
  }

  // ---- the weapon's pose in camera space, then the hands on it
  const hipE = new THREE.Euler(), tmpQ = Q(), gripQ = Q(), wristP = V3(), shoulderR = V3(0.21, -0.36, -0.02), shoulderL = V3(-0.21, -0.36, -0.06);
  const poleR = V3(0.8, -1, 0.15), poleL = V3(-0.8, -1, 0.15), _a = V3(), _b = V3();
  const lCurl = POSES.open.slice(), rCurl = POSES.open.slice();
  function mixPose(out, a, b, k) { const A = POSES[a], B = POSES[b]; for (let i = 0; i < 8; i++) out[i] = A[i] + (B[i] - A[i]) * k; return out; }
  function pose(me, dt, Wd) {
    const D = WDEF[st.wp], aspect = vcam.aspect, th = Math.tan(vcam.fov * Math.PI / 360);
    // hip: a point low and to the right of the screen, at a fixed depth (so it sits in the same place on any screen)
    const [nx0, ny, dz] = D.hip, nx = nx0 - (TOUCH ? 0.13 : 0);   // on phones a little toward the middle, clear of the thumb buttons
    hipPos.set(nx * th * aspect * dz, ny * th * dz, -dz);
    hipQ.setFromEuler(hipE.set(0.03, 0.02, -0.025));
    // aiming: the sight sits exactly on the line through the crosshair
    adsPos.set(0, 0, -D.ads.dist).sub(D.ads.sight);
    gunPos.lerpVectors(hipPos, adsPos, st.ads); gunQ.copy(hipQ).slerp(tmpQ.identity(), st.ads);
    // the procedural layers: bob, breathing, sway, recoil, jumps and landings, sprint, crouch, walls, switching, actions
    const mo = SET.motion, bob = st.bobA * mo * (1 - st.ads * 0.85) * (1 + st.sprint * 0.7);
    const t = st.t, br = (1 - st.ads * 0.8) * (0.6 + 0.4 * mo);
    let px = Math.sin(st.bobT) * 0.011 * bob + S.swayP.x.x + S.kickP.x.x;
    let py = -Math.abs(Math.sin(st.bobT)) * 0.012 * bob + Math.sin(t * 1.7) * 0.0022 * br + S.swayP.x.y + S.bounce.x.y + S.kickP.x.y - S.head.x.y * 0.012;
    let pz = S.kickP.x.z * (1 - st.ads * 0.4);
    let rx = Math.cos(st.bobT * 2) * 0.012 * bob + Math.sin(t * 1.7 + 0.6) * 0.006 * br + S.swayR.x.x + S.kickR.x.x - S.bounce.x.y * 1.4;
    let ry = Math.sin(st.bobT) * 0.012 * bob + S.swayR.x.y + S.kickR.x.y;
    let rz = Math.sin(st.bobT) * 0.02 * bob + S.swayR.x.z + S.kickR.x.z;
    dirOf(GFX.cam.yaw, 0, fwd); right.set(-fwd.z, 0, fwd.x);
    const vr = me.vx * right.x + me.vz * right.z;
    rz += clamp(-vr * 0.012, -0.08, 0.08) * mo * (1 - st.ads * 0.7); px += clamp(-vr * 0.0025, -0.015, 0.015) * mo;
    const spw = st.sprint * (1 - st.ads);
    rx += -0.38 * spw; ry += 0.28 * spw * D.sprint; rz += 0.3 * spw; px += -0.02 * spw; py += -0.06 * spw; pz += 0.03 * spw;
    rz += -0.07 * st.crouch * (1 - st.ads); py += -0.008 * st.crouch;
    const ww = st.wall * (1 - st.ads * 0.5);
    rx += -0.75 * ww; ry += 0.25 * ww; py += -0.07 * ww; pz += 0.1 * ww;
    if (st.sw) { const s = st.sw.t < 0.5 ? smooth(st.sw.t * 2) : 1 - smooth((st.sw.t - 0.5) * 2); rx += -1.0 * s; py += -0.24 * s; px += 0.04 * s; }
    // actions: reloading and inspecting
    let lOverride = null; st.magHand = false; st.crankA = 0;
    const A = st.act;
    if (A) {
      const k = A.t;
      if (A.kind === 'reload' && A.wp === 1) {
        const w = env(k, 0, 0.12, 0.85, 1); rz += -0.55 * w; rx += 0.05 * w; px += -0.045 * w; py += -0.01 * w; ry += 0.1 * w;
        const hit = env(k, 0.7, 0.75, 0.75, 0.85); rx += 0.08 * hit; py += 0.012 * hit;
        lOverride = penReload(k);
        if (!A.s1 && k > 0.24) { A.s1 = true; SFX.play('magout'); }
        if (!A.s2 && k > 0.74) { A.s2 = true; SFX.play('magin'); }
      } else if (A.kind === 'reload' && A.wp === 2) {
        const w = env(k, 0, 0.14, 0.86, 1); rz += -0.45 * w; rx += 0.04 * w; px += -0.06 * w; py += 0.01 * w; ry += 0.14 * w;
        const turn = seg(k, 0.2, 0.78); st.crankA = turn * TAU * 2;
        lOverride = 'crank';
        if (!A.s1 && k > 0.22) { A.s1 = true; SFX.play('crank'); A.c = 1; }
        if (A.c && Math.floor(turn * 6) >= A.c && A.c < 6) { A.c++; SFX.play('crank', 0.7); }
        if (!A.s2 && k > 0.82) { A.s2 = true; SFX.play('magin', 0.8, 0.8); }
      } else if (A.kind === 'inspect') {
        const a1 = env(k, 0.05, 0.3, 0.5, 0.65), a2 = env(k, 0.5, 0.65, 0.85, 1);
        ry += 0.95 * a1 - 0.55 * a2; rz += 0.55 * a1 - 0.25 * a2; rx += 0.25 * a1 + 0.15 * a2; px += -0.1 * a1 - 0.06 * a2; py += 0.06 * a1 + 0.05 * a2; pz += -0.02 * a1;
        if (st.wp === 0) { rx += 0.6 * a2; ry += -0.5 * a2; }
      }
    }
    offQ.setFromEuler(offR.set(rx, ry, rz, 'YXZ'));
    gunQ.premultiply(offQ); gunPos.x += px; gunPos.y += py; gunPos.z += pz;
    // show the right weapon
    for (let i = 1; i < 3; i++) if (guns[i]) guns[i].visible = st.wp === i;
    const G = guns[st.wp];
    if (G) { G.position.copy(gunPos); G.quaternion.copy(gunQ); }
    // the pen blaster's click button and ink cartridge, the rifle's crank
    button.visible = st.wp === 1 && !MODEL_GUNS[1]; crank.visible = st.wp === 2;   // (the generated pen has its own knob at the back)
    st.btn = Math.max(0, st.btn - dt * 14);
    if (st.wp === 1) { _a.copy(D.buttonAt).add(_b.set(0, 0, -0.012 * st.btn)).applyQuaternion(gunQ).add(gunPos); button.position.copy(_a); button.quaternion.copy(gunQ); }
    if (st.wp === 2) { _a.copy(D.crankAt).applyQuaternion(gunQ).add(gunPos); crank.position.copy(_a); crank.quaternion.copy(gunQ).multiply(tmpQ.setFromAxisAngle(X_AX, 0.6 + st.crankA)); }
    muzzle.copy(D.muzzle).applyQuaternion(gunQ).add(gunPos);
    // hands
    const fireAge = (performance.now() - st.lastShot) / 1000;
    // right hand: on the grip (or it is the finger gun)
    const R = D.R;
    basis(_a.copy(R.f), _b.copy(R.u), gripQ); gripQ.premultiply(gunQ);
    wristP.copy(R.anchor).applyQuaternion(gripQ).negate().add(_a.copy(R.at).applyQuaternion(gunQ).add(gunPos));
    if (st.wp === 0) mixPose(rCurl, 'point', 'hammer', fireAge < 0.12 ? 1 - fireAge / 0.12 : A && A.kind === 'inspect' ? env(A.t, 0.7, 0.8, 0.9, 1) : 0);
    else mixPose(rCurl, R.pose, 'grip', st.sprint * 0.7);
    armR.pose(shoulderR, wristP, gripQ, poleR, dt, rCurl);
    // left hand: on the front, or busy with a reload
    const L = D.L;
    basis(_a.copy(L.f), _b.copy(L.u), gripQ); gripQ.premultiply(gunQ);
    wristP.copy(L.anchor).applyQuaternion(gripQ).negate().add(_a.copy(L.at).applyQuaternion(gunQ).add(gunPos));
    let lp = L.pose;
    if (lOverride === 'crank') {
      const k = A.t, toK = env(k, 0.04, 0.2, 0.8, 0.96);
      // the palm on the knob as it goes round, fingers forward, the back of the hand to the left
      _a.set(-0.016, -0.05, 0).applyAxisAngle(X_AX, 0.6 + st.crankA).add(D.crankAt).add(_b.set(-0.014, 0, 0)).applyQuaternion(gunQ).add(gunPos);
      basis(_b.set(0.05, -0.1, -1).applyQuaternion(gunQ), _v3.set(-1, 0.15, 0).applyQuaternion(gunQ), tmpQ);
      _b.copy(PALM).applyQuaternion(tmpQ); _a.sub(_b);
      wristP.lerp(_a, toK); gripQ.slerp(tmpQ, toK); lp = toK > 0.5 ? 'pinch' : L.pose;
    } else if (lOverride) {
      wristP.lerp(lOverride.p, lOverride.k); gripQ.slerp(lOverride.q, lOverride.k); lp = lOverride.pose;
    }
    armL.pose(shoulderL, wristP, gripQ, poleL, dt, lp === L.pose && st.sprint > 0.5 ? POSES.grip : POSES[lp]);
    // the ink cartridge: in the gun, or in your left hand while you reload
    mag.visible = st.wp === 1 && !(lOverride && lOverride.hidden);
    if (st.wp === 1) {
      if (lOverride && lOverride.inHand) { _a.set(0, -0.11, 0.05).applyQuaternion(armL.ha.quaternion).add(armL.ha.position); mag.position.copy(_a); mag.quaternion.copy(armL.ha.quaternion).multiply(tmpQ.setFromAxisAngle(X_AX, Math.PI)); }
      else { mag.position.copy(D.magAt).applyQuaternion(gunQ).add(gunPos); mag.quaternion.copy(gunQ); }
    }
  }
  // the pen blaster's reload, for the left hand: grab the cartridge, pull it out, bring a fresh one, push it in, slap it, back to the band
  const RL = { p: V3(), q: Q(), k: 0, pose: 'hold', inHand: false, hidden: false };
  function penReload(k) {
    const D = WDEF[1];
    const magBottom = _a.copy(D.magAt).add(_b.set(0, -0.085, 0));
    const away = V3(-0.06, -0.32, 0.05);
    let p, pose = 'pinch', inHand = false, hidden = false, w = 1;
    if (k < 0.14) { p = magBottom.clone(); w = seg(k, 0, 0.14); pose = k > 0.08 ? 'pinch' : 'hold'; }
    else if (k < 0.36) { inHand = true; p = magBottom.clone().lerp(away, seg(k, 0.17, 0.36)); }
    else if (k < 0.5) { hidden = true; p = away.clone(); }
    else if (k < 0.7) { inHand = true; p = away.clone().lerp(magBottom, seg(k, 0.5, 0.7)).add(_b.set(0, -0.02 * (1 - seg(k, 0.62, 0.7)), 0)); }
    else if (k < 0.78) { inHand = true; p = magBottom.clone(); pose = 'flat'; }
    else { p = magBottom.clone(); w = 1 - seg(k, 0.78, 1); pose = k > 0.86 ? 'hold' : 'flat'; }
    // the palm comes up under the cartridge, fingers forward
    basis(_b.set(0.35, 0.2, -0.9), _v3.set(-0.1, -1, 0.1), RL.q); RL.q.premultiply(gunQ);
    RL.p.copy(p).applyQuaternion(gunQ).add(gunPos).sub(_b.copy(PALM).applyQuaternion(RL.q)).sub(_v3.set(0, 0.012, 0).applyQuaternion(RL.q));
    if (k >= 0.36 && k < 0.7) { const d = k < 0.5 ? 1 : 1 - seg(k, 0.5, 0.7); RL.p.y -= 0.05 * d; }
    RL.k = w; RL.pose = pose; RL.inHand = inHand; RL.hidden = hidden;
    return RL;
  }
  function render() {
    if (!st.on || !root.visible) return;
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, vcam); renderer.autoClear = true;
  }
  // the muzzle, seen in the world (for the ink shot leaving it and the smoke)
  function muzzleWorld(out) {
    _v.copy(muzzle).applyMatrix4(vcam.projectionMatrix);
    const tw = Math.tan(wcam.fov * Math.PI / 360);
    _v2.set(_v.x * tw * wcam.aspect, _v.y * tw, -1).normalize().multiplyScalar(0.7).applyQuaternion(camQ);
    return out.copy(wcam.position).add(_v2);
  }
  function setSlot(slot) { if (slot === st.slot || slot < 0) return; st.slot = slot; armR.color(COLORS[slot].hex); armL.color(COLORS[slot].hex); }
  return {
    st, SET, place, render, fire, magnet, startSwitch, startReload, inspect, hurt, onEvent, setActive, reset, lookDelta, touchLook, face, aimPoint, muzzleWorld, weaponMesh, setSlot,
    get active() { return st.on; }, get ads() { return st.ads; }, get pitch() { return st.pitch; }, set pitch(v) { st.pitch = v; },
    get wp() { return st.sw ? st.sw.to : st.wp; }, puffAt: puff,
    dbg: { guns, armL, armR, mag, crank, scene, vcam, root, WDEF, S, AA, resetAssist },
  };
})();
