// Shared helpers for the model catalogue. Every model file imports from here; see ../README.md for the rules.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const mats = new Map(), texs = new Map();
// one material per name, shared by every model, so copies can be merged and instanced
export function mat(name, params = {}) {
  if (!mats.has(name)) { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...params }); m.name = name; mats.set(name, m); }
  return mats.get(name);
}
// the default: colour comes from the vertices (see paint)
export const matte = () => mat('matte', { vertexColors: true });

// one canvas texture per name; draw(ctx, size, random). data: true for roughness / bump maps
export function canvasTex(name, size, draw, { repeat = [1, 1], data = false } = {}) {
  if (!texs.has(name)) {
    const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size, rng(name.length * 97 + 7));
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
    t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.name = name; texs.set(name, t);
  }
  return texs.get(name);
}
// normal map from a height canvas texture (white = high)
export function normalTex(name, heightTex, strength = 2) {
  if (!texs.has(name)) {
    const src = heightTex.image, n = src.width, h = src.getContext('2d').getImageData(0, 0, n, n).data;
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), out = g.createImageData(n, n);
    const H = (x, y) => h[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255, v = new THREE.Vector3();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      v.set((H(x - 1, y) - H(x + 1, y)) * strength, (H(x, y + 1) - H(x, y - 1)) * strength, 1).normalize();
      const i = (y * n + x) * 4; out.data[i] = (v.x * .5 + .5) * 255; out.data[i + 1] = (v.y * .5 + .5) * 255; out.data[i + 2] = (v.z * .5 + .5) * 255; out.data[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(heightTex.repeat); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.name = name; texs.set(name, t);
  }
  return texs.get(name);
}

// vertex colours: a colour, or (position, normal) => colour, for hides, shading and dirt
export function paint(geo, color) {
  const p = geo.attributes.position, nn = geo.attributes.normal, a = new Float32Array(p.count * 3), c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { c.set(typeof color === 'function' ? color(v.fromBufferAttribute(p, i), nn ? n.fromBufferAttribute(nn, i) : n) : color); c.toArray(a, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}

// smooth organic body through sections: [{ p: [x, y, z], r: [halfWidth, halfHeight] }, …] → closed geometry.
// Bodies, necks, limbs, trunks, cloth. halfWidth runs along `side` (x by default), halfHeight across it.
export function loft(sections, { steps = 24, radial = 14, side = [1, 0, 0], cap = true } = {}) {
  const pos = new THREE.CatmullRomCurve3(sections.map(s => new THREE.Vector3(...s.p)), false, 'centripetal');
  const n = sections.length - 1, pts = [], idx = [], uv = [], S0 = new THREE.Vector3(...side);
  const r = (t, k) => { const f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, g = j => sections[Math.max(0, Math.min(n, j))].r[k]; // Catmull-Rom on the radii
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return Math.max(0.001, 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)); };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, c = pos.getPoint(t), T = pos.getTangent(t), X = S0.clone().addScaledVector(T, -S0.dot(T)).normalize(), Y = new THREE.Vector3().crossVectors(T, X), w = r(t, 0), h = r(t, 1);
    for (let j = 0; j <= radial; j++) { const a = j / radial * Math.PI * 2, q = c.clone().addScaledVector(X, Math.cos(a) * w).addScaledVector(Y, Math.sin(a) * h); pts.push(q.x, q.y, q.z); uv.push(j / radial, t); }
  }
  const R = radial + 1;
  for (let i = 0; i < steps; i++) for (let j = 0; j < radial; j++) { const a = i * R + j, b = a + 1, c = a + R, d = c + 1; idx.push(a, b, c, b, d, c); }
  if (cap) [0, 1].forEach(e => { const c = pos.getPoint(e), k = pts.length / 3, o = e * steps * R; pts.push(c.x, c.y, c.z); uv.push(.5, e); for (let j = 0; j < radial; j++) e ? idx.push(k, o + j, o + j + 1) : idx.push(k, o + j + 1, o + j); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();                                        // close the seam
  for (let i = 0; i <= steps; i++) { const a = i * R, b = a + radial; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

// add a part to a group: geometry + material + place
export function part(group, geo, material = matte(), { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, color } = {}) {
  if (color !== undefined) paint(geo, color);
  const m = new THREE.Mesh(geo, material); m.position.set(...at); m.rotation.set(...rot); Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale); group.add(m); return m;
}

// last step of every build(): one mesh per material, transforms baked in, shadows on
export function finish(group, name = '') {
  group.updateMatrixWorld(true); const by = new Map();
  group.traverse(o => {
    if (!o.isMesh) return; let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(o.matrixWorld);
    const n = g.attributes.position.count, flip = o.matrixWorld.determinant() < 0;
    Object.keys(g.attributes).forEach(k => { if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); });
    if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (o.material.vertexColors) { if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); } else g.deleteAttribute('color');
    if (flip) for (const a of Object.values(g.attributes)) for (let i = 0; i < n; i += 3) for (let k = 0; k < a.itemSize; k++) { const x = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, x); }
    if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g);
  });
  const out = new THREE.Group(); out.name = name;
  by.forEach((gs, m) => { const o = new THREE.Mesh(mergeGeometries(gs), m); o.name = m.name; o.castShadow = !m.transparent; o.receiveShadow = true; out.add(o); });
  return out;
}
