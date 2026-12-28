// Shared by the plant models: leaf cards, leaf textures, crowns and field tiles.
import * as THREE from 'three';
import { mat, canvasTex, normalTex, loft, paint, part, rng } from './kit.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = c => new THREE.Color(c);
export const lerp = (a, b, t) => a + (b - a) * t;
const UP = V(0, 1, 0);
export const rdir = R => { const y = R() * 2 - 1, a = R() * 6.2832, r = Math.sqrt(1 - y * y); return V(Math.cos(a) * r, y, Math.sin(a) * r); };

// ---------- textures ----------
// leaf atlas: grid × grid cells, each drawn by cells[i](ctx, cellSize, random) with y down.
export function leafMat(name, size, grid, cells) {
  const map = canvasTex(name, size, (g, s, R) => cells.forEach((f, i) => {
    const c = s / grid; g.save(); g.translate((i % grid) * c, Math.floor(i / grid) * c); g.beginPath(); g.rect(0, 0, c, c); g.clip(); g.lineCap = 'round'; f(g, c, R); g.restore();
  }));
  // FrontSide on purpose: a DoubleSide material turns the normal round on back faces, which spoils the soft crown.
  // Cards seen from both sides carry a second, reversed set of triangles instead (see patch).
  return mat(name, { map, alphaTest: 0.42, vertexColors: true, roughness: 0.92 });
}
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
// faint leaf colour behind the leaves (below alphaTest): no dark fringes, and distant cards fill up instead of thinning out
export function haze(g, s, col, { x = 0.5, y = 0.5, r = 0.46, a = 0.2 } = {}) {
  const d = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s); d.addColorStop(0, col(a)); d.addColorStop(0.8, col(a)); d.addColorStop(1, col(0)); g.fillStyle = d; g.fillRect(0, 0, s, s);
}
// one leaf from its stalk (x, y) along angle a: two tones and a midrib. belly: where it is widest
export function leaf(g, x, y, len, wid, a, lit, dark, { rib = null, belly = 0.4, bend = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(a); const b = len * belly, k = bend * len;
  for (const [sgn, col] of [[1, dark], [-1, lit]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(b * 0.4, sgn * wid * 0.62, b * 1.5, sgn * wid * 0.62 + k * 0.5, len, k); g.quadraticCurveTo(b, k * 0.2, 0, 0); g.fill(); }
  if (rib) { g.strokeStyle = rib; g.lineWidth = Math.max(0.7, wid * 0.07); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(b, k * 0.2, len * 0.94, k * 0.9); g.stroke(); }
  g.restore();
}
// a round spray of leaves, dark at the back and light in front
export const spray = ({ n = 130, len = 0.12, wid = 0.075, h = 84, s = 34, l = [17, 42], belly = 0.4, r = 0.4, twig = '#4b3d2c', dh = 12 }) => (g, c, R) => {
  haze(g, c, a => hsl(h, s, lerp(l[0], l[1], 0.5), a), { r: r + len * 0.6 });
  g.strokeStyle = twig; g.lineWidth = c * 0.008; for (let i = 0; i < 7; i++) { const a = R() * 6.28; g.beginPath(); g.moveTo(c / 2, c / 2); g.quadraticCurveTo(c / 2 + Math.cos(a + 0.4) * c * 0.2, c / 2 + Math.sin(a + 0.4) * c * 0.2, c / 2 + Math.cos(a) * c * r, c / 2 + Math.sin(a) * c * r); g.stroke(); }
  for (let i = 0; i < n; i++) {
    const t = i / n, a = R() * 6.2832, q = Math.sqrt(R()) * r * lerp(1, 0.8, t) * (0.82 + 0.18 * Math.sin(a * 5 + 1)), L = len * (0.7 + R() * 0.6), ll = lerp(l[0], l[1], t) + (R() - 0.5) * 7, hh = h + (R() - 0.5) * dh;
    leaf(g, c * (0.5 + Math.cos(a) * q), c * (0.5 + Math.sin(a) * q), c * L, c * wid * (0.8 + R() * 0.4), a + (R() - 0.5) * 2.2, hsl(hh, s, ll), hsl(hh + 3, s, ll * 0.82), { rib: hsl(hh - 8, s * 0.8, ll + 9, 0.7), belly });
  }
};
// grey bark, tinted by the vertex colours
export function barkMat() {
  const map = canvasTex('bark', 256, (g, s, R) => {
    g.fillStyle = '#c9c4bc'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 520; i++) { const x = R() * s, y = R() * s, h = 10 + R() * 42, v = R(); g.strokeStyle = v < 0.6 ? `rgba(48,40,32,${0.25 + R() * 0.45})` : `rgba(244,238,226,${0.2 + R() * 0.3})`; g.lineWidth = 1 + R() * 3.4;
      for (const o of [-s, 0, s]) { g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + (R() - 0.5) * 9, y + o + h / 2, x + (R() - 0.5) * 7, y + o + h); g.stroke(); } }
  });
  return mat('bark', { map, normalMap: normalTex('bark-n', map, 2.5), vertexColors: true, roughness: 0.95 });
}

// ---------- geometry ----------
export class Cards {
  constructor(grid = 1) { this.g = grid; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // sheet of nu × nv quads: P(u, v) → point, N(p, u, v) → normal, K(p, u, v) → colour. both: also seen from behind
  patch(cell, nu, nv, P, N, K, { both = true, flip = false, turn = 0 } = {}) {
    const o = this.p.length / 3, cx = cell % this.g, cy = Math.floor(cell / this.g), pad = 0.006;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = P(u, v), n = N(p, u, v).normalize(), k = K(p, u, v); let a = flip ? 1 - u : u, b = v;
      for (let t = 0; t < turn; t++) [a, b] = [b, 1 - a];
      this.p.push(p.x, Math.max(0.02, p.y), p.z); // nothing below the ground
      this.n.push(n.x, n.y, n.z); this.c.push(k.r, k.g, k.b);
      this.u.push((cx + pad + a * (1 - 2 * pad)) / this.g, 1 - (cy + 1 - pad - b * (1 - 2 * pad)) / this.g);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; this.i.push(a, b, d, a, d, c); if (both) this.i.push(a, d, b, a, c, d); }
  }
  // flat card. face: the way it looks, up: its top edge direction, foot: 0 = `at` is the centre, 1 = the bottom edge, −1 = the top edge
  card(cell, at, face, up, w, h, N, K, { foot = 0, ...o } = {}) {
    const X = V().crossVectors(up, face).normalize(), Y = V().crossVectors(face, X).normalize();
    this.patch(cell, 1, 1, (u, v) => at.clone().addScaledVector(X, (u - 0.5) * w).addScaledVector(Y, (v - 0.5 + foot / 2) * h), N, K, o);
  }
  geo() { const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); g.setIndex(this.i); return g; }
}

// branch or trunk through [x, y, z, radius] points
export function limb(group, pts, material, color, { steps = 8, radial = 7, uv = [1, 4] } = {}) {
  const a = pts[0], b = pts[pts.length - 1], side = Math.abs(b[0] - a[0]) < Math.abs(b[2] - a[2]) ? [1, 0, 0] : [0, 0, 1];
  const g = loft(pts.map(q => ({ p: [q[0], q[1], q[2]], r: [q[3], q[3]] })), { steps, radial, side, cap: false }), t = g.attributes.uv;
  for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * uv[0], t.getY(i) * uv[1]);
  part(group, paint(g, color), material);
}

// a crown made of leafy masses: blobs [{ c: Vector3, r: Vector3 }]. The crown is lit as one soft volume, each mass a little on its own.
export function crown(cards, blobs, R, { n, size, cells, light = '#fff', dark = '#85866c', both = true, hang = false, tilt = 0.75, inner = 0.2, aspect = 1, own = 0.75, reach = [0.76, 1.08] }) {
  const box = new THREE.Box3(); blobs.forEach(b => { box.expandByPoint(b.c.clone().add(b.r)); box.expandByPoint(b.c.clone().sub(b.r)); });
  const mid = box.getCenter(V()), half = box.getSize(V()).multiplyScalar(0.5), core = V(mid.x, mid.y - half.y * 0.25, mid.z), area = blobs.map(b => b.r.x * b.r.y + b.r.x * b.r.z), sum = area.reduce((a, b) => a + b), L = C(light), D = C(dark);
  blobs.forEach((b, bi) => {
    const m = Math.max(4, Math.round(n * area[bi] / sum)), tint = C().setHSL(0.17 + R() * 0.1, 0.25, 0.9), off = R() * 6.28;
    for (let i = 0; i < m; i++) {
      const y = 1 - (i + 0.5) / m * 2, a = off + i * 2.39996 + (R() - 0.5) * 0.5, q = Math.sqrt(1 - y * y), d = V(Math.cos(a) * q, y + (R() - 0.5) * 0.15, Math.sin(a) * q), deep = R() < inner, k = deep ? 0.45 + R() * 0.25 : lerp(reach[0], reach[1], R()), p = b.c.clone().add(d.clone().multiply(b.r).multiplyScalar(k));
      if (blobs.some(o => o !== b && p.clone().sub(o.c).divide(o.r).length() < 0.68)) continue;                 // hidden inside a neighbour
      const e = p.clone().sub(core).divide(half), N = d.clone().multiplyScalar(own).add(e.clone().multiplyScalar(0.7)); N.y += 0.22; N.normalize();
      const face = N.clone().add(rdir(R).multiplyScalar(tilt)); if (hang) face.y *= 0.15; face.normalize();
      const up = hang ? V((R() - 0.5) * 0.35, 1, (R() - 0.5) * 0.35) : rdir(R), w = size * (0.75 + R() * 0.5), j = 0.86 + R() * 0.28;
      const shade = P => { const s = 0.42 * (0.5 + 0.5 * (P.y - b.c.y) / b.r.y) + 0.33 * (0.5 + 0.5 * (P.y - mid.y) / half.y) + 0.25 * Math.min(1, Math.hypot((P.x - mid.x) / half.x, (P.z - mid.z) / half.z)); return D.clone().lerp(L, THREE.MathUtils.clamp(s * 1.25 - 0.12, 0, 1) * (deep ? 0.45 : 1)).multiply(tint).multiplyScalar(j); };
      cards.card(cells[Math.floor(R() * cells.length)], p, face, up, w, w * aspect, P => N.clone().addScaledVector(P.clone().sub(p), 0.55 / w), shade, { both, flip: R() < 0.5 });
    }
  });
}
// stretch blobs so the crown fills this box: y0…y1 high, width across
export function fitBlobs(blobs, y0, y1, width) {
  const box = new THREE.Box3(); blobs.forEach(b => { box.expandByPoint(b.c.clone().add(b.r)); box.expandByPoint(b.c.clone().sub(b.r)); });
  const s = box.getSize(V()), m = box.getCenter(V()), k = V(width / s.x, (y1 - y0) / s.y, width / s.z);
  blobs.forEach(b => { b.c.sub(m).multiply(k); b.c.y += (y0 + y1) / 2; b.r.multiply(k); }); return blobs;
}

// ---------- 10 × 10 ft field tiles ----------
// the sheet that stands for a dense crop seen from afar: random bumps that wrap, so tiles join
export function canopy(cards, R, n, h, color, cell) {
  const b = Array.from({ length: n * n }, () => R()), i = v => ((Math.round((v + 5) / 10 * n) % n) + n) % n, at = (x, z) => b[i(x) * n + i(z)];
  ground(cards, n, n, (x, z) => h(x, z) * (0.94 + at(x, z) * 0.12), (x, z) => color(x, z).multiplyScalar(0.78 + at(x, z) * 0.44), { cell, R });
}
// smooth noise that repeats every 10 ft, so tiles join (−1…1)
export const wave = (x, z) => { const k = Math.PI / 5; return (Math.sin(k * (x + 2 * z) + 1) + Math.sin(k * (3 * x - z) + 4) * 0.8 + Math.sin(k * (4 * z + 2 * x) + 2) * 0.6 + Math.sin(k * (7 * x + 5 * z)) * 0.35 + Math.sin(k * (6 * z - 8 * x) + 3) * 0.35) / 3.1; };
// ground sheet: height(x, z), colour(x, z). cell: textured, whole cell on every quad
export function ground(cards, nx, nz, height, color, { cell, R, skirt = false } = {}) {
  const N = p => V((height(p.x - 0.05, p.z) - height(p.x + 0.05, p.z)) * 10, 1, (height(p.x, p.z - 0.05) - height(p.x, p.z + 0.05)) * 10), at = (x, z) => V(x, height(x, z), z), K = p => color(p.x, p.z);
  if (cell === undefined) cards.patch(0, nx, nz, (u, v) => at(u * 10 - 5, 5 - v * 10), N, K, { both: false });
  else for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) cards.patch(cell, 1, 1, (u, v) => at((i + u) * 10 / nx - 5, 5 - (j + v) * 10 / nz), N, K, { both: false, turn: Math.floor(R() * 4), flip: R() < 0.5 });
  if (skirt) for (const s of [1, -1]) cards.patch(0, nx, 1, (u, v) => { const x = (u * 10 - 5) * s; return V(x, v * height(x, 5 * s), 5 * s); }, () => V(0, 0, s), K, { both: false });
}
// n × n standing cards, evenly jittered (per: cards in each clump). h(x, z): height; shade at the foot, 1 at the tip
export function crop(cards, R, n, { w, h, cells, tint = () => C('#fff'), foot = 0.25, lean = 0.3, both = true, y = 0.05, jitter = 0.9, per = 1 }) {
  const s = 10 / n, F = C('#fff').multiplyScalar(foot);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let q = 0, ox = (R() - 0.5) * jitter, oz = (R() - 0.5) * jitter; q < per; q++) {
    const k = q && 0.16, x = (i + 0.5 + ox + (R() - 0.5) * k) * s - 5, z = (j + 0.5 + oz + (R() - 0.5) * k) * s - 5, a = R() * 6.2832, H = h(x, z) * (0.86 + R() * 0.26), t = tint(x, z, R).multiplyScalar(0.88 + R() * 0.24);
    const face = V(Math.cos(a), 0, Math.sin(a)), up = V((R() - 0.5) * lean * 2, 1, (R() - 0.5) * lean * 2); face.addScaledVector(up, -face.dot(up) / up.lengthSq()).normalize();
    cards.card(cells[Math.floor(R() * cells.length)], V(x, y, z), face, up, w * (0.85 + R() * 0.3), H, (p, u, v) => V((p.x - x) * 0.35 + up.x * 0.6, 1, (p.z - z) * 0.35 + up.z * 0.6), (p, u, v) => v ? t : t.clone().multiply(F), { foot: 1, both, flip: R() < 0.5 });
  }
}
// outward cards along the four edges, so a far tile has sides
export function edges(cards, R, m, { w, h, cells, tint, foot = 0.3 }) {
  for (let s = 0; s < 4; s++) for (let i = 0; i < m; i++) { const a = s * Math.PI / 2, f = V(Math.cos(a), 0, Math.sin(a)), t = (i + 0.5) * 10 / m - 5, p = V(f.x * 4.75 - f.z * t, 0.05, f.z * 4.75 + f.x * t), c = tint(p.x, p.z, R); cards.card(cells[Math.floor(R() * cells.length)], p, f, UP.clone(), w, h, () => V(f.x * 0.35, 1, f.z * 0.35), (q, u, v) => v ? c : c.clone().multiplyScalar(foot), { foot: 1, both: false, flip: R() < 0.5 }); }
}
