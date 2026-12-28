// Golden paddy: a tipped heap, a raked drying layer (12 × 12 ft, tiles without a seam) and a long windrow.
import * as THREE from 'three';
import { mat, canvasTex, normalTex, finish, paint } from './kit.js';
import { noise, shade, fromTris } from './_steel.js';
export const variants = ['heap', 'spread', 'windrow'];
const grains = (bg, col) => (c, n, r) => { c.fillStyle = bg; c.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const x = r() * n, y = r() * n, a = r() * 3.14, k = r(); c.fillStyle = col(k, i / 9000); for (const [p, q] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { if (x + p < -9 || x + p > n + 9 || y + q < -9 || y + q > n + 9) continue; c.beginPath(); c.ellipse(x + p, y + q, 6.5, 2.1, a, 0, 7); c.fill(); } } };
const paddy = () => mat('mill-paddy', { vertexColors: true, roughness: .88, map: canvasTex('paddy', 512, grains('#8a6426', (k, d) => { const v = .62 + .3 * d + k * .16; return k > .97 ? '#e9d9a8' : k < .03 ? '#6d4c1e' : `rgb(${222 * v},${172 * v},${84 * v})`; })), normalMap: normalTex('paddy-n', canvasTex('paddy-h', 512, grains('#000', (k, d) => { const v = 70 + d * 150 + k * 30; return `rgb(${v},${v},${v})`; }), { data: true }), 1.7) });
const TILE = 1.5;                                                              // ft per texture tile: grains read at close range
function field(X, Z, f, { uvK = TILE, tone, map = p => p, skirt } = {}) {                     // height field with exact normals
  const pos = [], nor = [], uv = [], col = [], e = .05, c = new THREE.Color(), n = new THREE.Vector3(), v = ([x, z]) => { const y = f(x, z); pos.push(x, y, z); n.set(f(x - e, z) - f(x + e, z), 2 * e, f(x, z - e) - f(x, z + e)).normalize(); nor.push(n.x, n.y, n.z); uv.push(x / uvK, -z / uvK); c.copy(tone(x, y, z)); col.push(c.r, c.g, c.b); };
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const a = map([X[i], Z[j]]), b = map([X[i + 1], Z[j]]), q = map([X[i], Z[j + 1]]), d = map([X[i + 1], Z[j + 1]]); [a, q, b, b, q, d].forEach(v); }
  if (skirt) { const E = [X.map(x => [x, Z[Z.length - 1]]), Z.map(z => [X[X.length - 1], z]).reverse(), X.map(x => [x, Z[0]]).reverse(), Z.map(z => [X[0], z])]; E.forEach((e, k) => { const m = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]][k], w = ([x, z], d) => { const y = d ? 0 : f(x, z); pos.push(x, y, z); nor.push(...m); uv.push((m[0] ? z : x) / uvK, y / uvK); c.copy(tone(x, y, z)); col.push(c.r, c.g, c.b); }; for (let i = 0; i < e.length - 1; i++) { const a = e[i], b = e[i + 1]; w(a, 1); w(b, 1); w(b); w(a, 1); w(b); w(a); } }); }   // closed down to the floor
  const g = fromTris(pos, uv, nor); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const lin = (a, b, n) => [...Array(n + 1)].map((_, i) => a + (b - a) * i / n);
export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const g = new THREE.Group(), hi = !lod, sd = seed * 13.7, M = paddy(), add = q => g.add(new THREE.Mesh(q, M));
  if (variant === 'spread') { // whole furrows and whole periods, so tiles meet
    const w = Math.PI * 2 / 12, f = (x, z) => { const q = x + .11 * Math.sin(z * w * 2 + 1) + .05 * Math.sin(z * w * 5), t = .5 + .5 * Math.cos(q * Math.PI * 2); return .09 + .2 * t ** .8 * (1 + .16 * Math.sin(z * w * 3 + Math.floor(q + .5) * 2.4) * 1) + .012 * Math.sin(z * w * 24 + x * w * 12); };
    const F = (x, z) => { return f(x > 5.9 ? x - 12 : x, z); };
    add(hi ? field(lin(-6, 6, 84), lin(-6, 6, 18), F, { skirt: true, tone: (x, y) => shade(0xffffff, .72 + 1.05 * Math.min(.3, y)) }) : field(lin(-6, 6, 24), [-6, 0, 6], (x, z) => .09 + .2 * (.5 + .5 * Math.cos(x * Math.PI * 2)), { skirt: true, tone: (x, y) => shade(0xffffff, .8 * (.72 + 1.05 * y)) }));
    return finish(g, 'paddyheap');
  }
  const wind = variant === 'windrow';
  const crest = x => .16 * Math.sin(x * .9 + sd), wide = x => 1.75 + .22 * (noise(x * .8 + sd, 2) - .5) * 2, over = x => Math.max(0, Math.abs(x) - 4.5) * 1.1;   // windrow: centre line, half width, rounding of the ends
  const tip = k => { let x = 4.5; while (over(x) < wide(k * x)) x += .01; return k * x; };
  const H = wind ? (x, z) => { const d = 1 - Math.hypot(z - crest(x), over(x)) / wide(x); return d > 0 ? 1.32 * Math.min(d * 1.12, 1) * (1 - .32 * d * d) * 1.25 * (.93 + .14 * noise(x * 1.1 + sd, z * 1.1)) + .05 * (noise(x * 3, z * 3 + sd) - .5) * Math.min(1, d * 4) : d * .4; }
    : (x, z) => { const r = Math.hypot(x * .95, z), a = Math.atan2(z, x), rim = 7 + Math.min(1, r / 5) ** 2 * (.5 * Math.sin(a * 2 + sd) + .35 * Math.sin(a * 3 + 1.3 * sd) + .2 * Math.sin(a * 7 + sd)), d = Math.max(rim - Math.hypot(r, .95) + .06, 4.3 - Math.hypot(x - 3.5, z + 2, .9)); let y = d * .66; y += (noise(x * .9 + sd, z * .9) - .5) * .32 * Math.min(1, Math.max(0, d)) + (noise(x * 2.6, z * 2.6 + sd) - .5) * .09 * Math.min(1, Math.max(0, d)); if (d < 1.4 && d > 0) y *= .55 + .45 * d / 1.4; return y; };
  const tone = (x, y, z) => shade(0xffffff, .78 + .2 * Math.min(1, y / (wind ? .9 : 2.4)) + .12 * (noise(x * 1.3 + sd, z * 1.3) - .5));
  const clip = f => (x, z) => Math.max(0, f(x, z));
  add(wind ? field(lin(tip(-1), tip(1), hi ? 60 : 12), lin(-1, 1, hi ? 22 : 6), clip(H), { tone, map: ([x, t]) => [x, crest(x) + t * Math.sqrt(Math.max(.002, wide(x) ** 2 - over(x) ** 2))] }) : polar(hi ? 64 : 14, hi ? 28 : 5, clip(H), H, tone));
  if (hi) { // stray grains and small spills round the foot
    const pos = [], col = [], rr = k => { const v = Math.sin(k * 91.7 + sd) * 4375.5; return v - Math.floor(v); }, c = new THREE.Color(); let n = 0;
    for (let i = 0; i < 2600 && n < 330; i++) { const x = (rr(i) * 2 - 1) * (wind ? 6.6 : 8.4), z = (rr(i + 5000) * 2 - 1) * (wind ? 2.5 : 8.4), h = H(x, z); if (h > 0 || h < (wind ? -.12 : -.75) * rr(i + 900) ** 1.6) continue; n++; const a = rr(i + 77) * 6.28, l = .06, w = .022, u = [Math.cos(a) * l, Math.sin(a) * l], v = [-Math.sin(a) * w, Math.cos(a) * w]; const P = [[x - u[0], .012, z - u[1]], [x + v[0], .03, z + v[1]], [x + u[0], .012, z + u[1]], [x - v[0], .03, z - v[1]]]; [0, 1, 2, 0, 2, 3].forEach(k => pos.push(...P[k])); c.set(0xffffff).multiplyScalar(.85 + rr(i + 3) * .3); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
    const q = fromTris(pos); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); add(q);
  }
  return finish(g, 'paddyheap');
}
function polar(N, K, f, raw, tone) {                                           // rings that follow the uneven foot of the heap
  const foot = [...Array(N)].map((_, j) => { const a = j / N * 6.28318; let lo = 4, hi = 10; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; raw(Math.cos(a) * m, Math.sin(a) * m) > 0 ? lo = m : hi = m; } return hi; });
  const pos = [], nor = [], uv = [], col = [], e = .06, n = new THREE.Vector3(), c = new THREE.Color(), v = (i, j) => { const a = j % N / N * 6.28318, r = foot[j % N] * i / K, x = Math.cos(a) * r, z = Math.sin(a) * r, y = i === K ? 0 : f(x, z); pos.push(x, y, z); n.set(raw(x - e, z) - raw(x + e, z), 2 * e, raw(x, z - e) - raw(x, z + e)).normalize(); nor.push(n.x, n.y, n.z); uv.push(x / TILE, -z / TILE); c.copy(tone(x, y, z)); col.push(c.r, c.g, c.b); };
  for (let i = 0; i < K; i++) for (let j = 0; j < N; j++) { v(i, j); v(i + 1, j + 1); v(i + 1, j); if (i) { v(i, j); v(i, j + 1); v(i + 1, j + 1); } }
  const g = fromTris(pos, uv, nor); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
