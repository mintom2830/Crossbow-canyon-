// Renders every item and building model to a crisp little picture for the interface.
import * as THREE from 'three';
import { ITEMS } from './items.js';
const cache = {}, SZ = 192; let rt, sc, cam, mat, buf;
function setup() {
  rt = new THREE.WebGLRenderTarget(SZ, SZ, { samples: 4 }); buf = new Uint8Array(SZ * SZ * 4); sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, vertexShader: 'varying vec3 vC,vN,vV; void main(){ vC=color; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'varying vec3 vC,vN,vV; void main(){ vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.),v=normalize(vV),l=normalize(vec3(-.5,.8,.6)); float d=dot(n,l); float s=smoothstep(-.25,.75,d); vec3 c=vC*(vec3(.38,.42,.55)+vec3(1.25,1.12,.88)*s); c+=pow(max(dot(n,normalize(l+v)),0.),26.)*.35; float r=pow(1.-max(dot(n,v),0.),3.); c+=vec3(1.,.9,.65)*r*.35*(.3+s); c=c/(1.+c*.22); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }' });
}
export function snap(r, geo, o = {}) {
  if (!rt) setup(); if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(0.7), 3));
  const m = new THREE.Mesh(geo, mat); m.rotation.set(o.rx ?? 0.35, o.ry ?? -0.6, o.rz ?? 0); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m, true), c = b.getCenter(new THREE.Vector3()), s = b.getBoundingSphere(new THREE.Sphere()).radius; sc.add(m); cam.position.set(c.x, c.y, c.z + (o.fit ?? 0.98) * s / Math.sin(Math.PI * 12 / 180)); cam.lookAt(c); { const q = cam.position.distanceTo(c); cam.near = Math.max(0.05, q - s * 1.6); cam.far = q + s * 1.6; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  const pt = r.getRenderTarget(), pc = r.getClearAlpha(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, SZ, SZ, buf); r.setRenderTarget(pt); r.setClearColor(cc, pc); r.autoClear = ac; sc.remove(m); geo.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = SZ; const x = cv.getContext('2d'), im = x.createImageData(SZ, SZ); for (let y = 0; y < SZ; y++) im.data.set(buf.subarray((SZ - 1 - y) * SZ * 4, (SZ - y) * SZ * 4), y * SZ * 4); x.putImageData(im, 0, 0); let a0 = SZ, a1 = 0, b0 = SZ, b1 = 0; for (let y = 0; y < SZ; y++) for (let q = 0; q < SZ; q++) if (im.data[(y * SZ + q) * 4 + 3] > 24) { if (q < a0) a0 = q; if (q > a1) a1 = q; if (y < b0) b0 = y; if (y > b1) b1 = y; } if (a1 <= a0) return cv.toDataURL(); const w = Math.max(a1 - a0, b1 - b0) + 6, cx = (a0 + a1) / 2, cy = (b0 + b1) / 2, c2 = document.createElement('canvas'); c2.width = c2.height = 144; const y2 = c2.getContext('2d'); y2.imageSmoothingQuality = 'high'; y2.drawImage(cv, cx - w / 2, cy - w / 2, w, w, 0, 0, 144, 144); return c2.toDataURL('image/png');
}
const VIEW = { staff: { rz: -0.72, ry: 0, rx: 0, fit: 0.86 }, cstaff: { rz: -0.72, ry: 0, rx: 0, fit: 0.86 }, hammer: { rz: -0.6, ry: 0.3, rx: 0.1, fit: 0.9 }, axe: { rz: -0.5, ry: 0, rx: 0, fit: 0.9 }, shovel: { rz: 0.6, ry: 0.5, rx: 0, fit: 0.88 }, glider: { rx: -0.25, ry: 0.75, rz: 0.12, fit: 0.86 }, rope: { rx: 0.7 }, leaf: { rx: 0.9 }, fiber: { rx: 0.9, ry: 0.7 }, petal: { rx: 0.9 }, wood: { rx: 0.5, ry: 0.6 } };
let R = null; export const iconInit = (r) => { R = r; };
export const icon = (id) => cache[id] || (cache[id] = ITEMS[id] ? snap(R, ITEMS[id].m(), VIEW[id]) : '');
export const iconOf = (key, f, o) => cache[key] || (cache[key] = snap(R, f(), o));
