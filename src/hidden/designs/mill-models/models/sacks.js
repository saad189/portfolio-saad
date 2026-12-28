// Full 50 kg sacks: woven polypropylene and jute. Every sack settles on whatever lies under it, so piles slump and overlap.
import * as THREE from 'three';
import { mat, canvasTex, normalTex, paint } from './kit.js';
import { yard, C, noise, roughMat, shade } from './_steel.js';
// jute = plain brown bags (paddy, wheat); flour = the same white bag with the flour print; without a word in front: basmati
export const variants = ['pallet stack', 'small pile', 'single', 'jute pallet stack', 'jute small pile', 'jute single', 'flour pallet stack', 'flour small pile', 'flour single'];

// atlas: lower half white PP with print, upper half jute. u runs along the sack, v around it (top side = middle of the band)
const cloth = (flour = false) => {
  const map = canvasTex(flour ? 'sack-cloth-flour' : 'sack-cloth', 1024, (c, n, r) => {
    const h = n / 2; c.fillStyle = '#eeeae0'; c.fillRect(0, h, n, h); c.fillStyle = '#b08d5c'; c.fillRect(0, 0, n, h);
    for (let i = 0; i < 420; i++) { const x = r() * n, y = r() * n, R = 20 + r() * 80, g = c.createRadialGradient(x, y, 0, x, y, R), k = y > h ? '146,122,84' : r() < .5 ? '80,54,26' : '222,186,130'; g.addColorStop(0, `rgba(${k},${.03 + r() * .1})`); g.addColorStop(1, `rgba(${k},0)`); c.save(); c.beginPath(); c.rect(0, y > h ? h : 0, n, h); c.clip(); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); c.restore(); }
    // print, on the middle half of the PP band
    if (flour) { c.save(); c.translate(n / 2, h * 1.5); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c4622d'; c.fillRect(-330, -112, 660, 40); c.fillRect(-330, 80, 660, 34); c.fillStyle = '#f4ecd8'; c.font = 'bold 28px Arial, sans-serif'; c.fillText('AL-SADIQ FLOUR MILLS', 0, -91);
      c.fillStyle = '#9c2f22'; c.font = 'bold 74px Arial, sans-serif'; c.fillText('آٹا', -215, 0); c.fillStyle = '#7a4a1c'; c.font = 'bold 56px Arial, sans-serif'; c.fillText('WHEAT FLOUR', 85, -22); c.fillStyle = '#2b3b52'; c.font = 'bold 32px Arial, sans-serif'; c.fillText('NET WT 50 KG', 85, 38); c.restore(); }
    else { c.save(); c.translate(n / 2, h * 1.5); c.fillStyle = '#4b8763'; c.fillRect(-330, -112, 660, 26); c.fillRect(-330, 88, 660, 26); c.fillStyle = '#bf5b50'; c.fillRect(-330, -80, 660, 8); c.fillRect(-330, 72, 660, 8);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#b8322a'; c.font = 'bold 66px Arial, sans-serif'; c.fillText('چاول', -205, -10); c.fillStyle = '#33704c'; c.font = 'bold 52px Arial, sans-serif'; c.fillText('BASMATI RICE', 95, -26); c.font = 'bold 34px Arial, sans-serif'; c.fillStyle = '#2b3b52'; c.fillText('NET WT 50 KG', 95, 32); c.beginPath(); c.ellipse(-205, 44, 62, 9, 0, 0, 7); c.fillStyle = '#d6a12a'; c.fill(); c.restore(); }
    // weave
    for (let y = h; y < n; y += 4) for (let x = 0; x < n; x += 8) { c.fillStyle = (x / 8 + y / 4) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(92,80,58,.03)'; c.fillRect(x, y, 8, 4); }
    for (let y = 0; y < h; y += 4) for (let x = 0; x < n; x += 4) { c.fillStyle = (x / 4 + y / 4) % 2 ? `rgba(240,212,162,${r() * .26})` : `rgba(70,46,22,${.06 + r() * .16})`; c.fillRect(x, y, 4, 4); }
  });
  const ht = canvasTex('sack-cloth-h', 1024, (c, n, r) => {
    const h = n / 2; c.fillStyle = '#808080'; c.fillRect(0, 0, n, n); c.lineCap = 'round';
    for (let i = 0; i < 150; i++) { const x = (r() < .5 ? r() * .3 : 1 - r() * .3) * n, y = r() * n, a = (r() - .5) * 1.3, l = 40 + r() * 150, w = 8 + r() * 22; for (let k = 0; k < 5; k++) { c.strokeStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.05)`; c.lineWidth = w * (1 - k / 6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2 + 12, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }
    for (let y = h; y < n; y += 4) for (let x = 0; x < n; x += 8) if ((x / 8 + y / 4) % 2) { c.fillStyle = 'rgba(255,255,255,.045)'; c.fillRect(x, y, 8, 4); }
    for (let y = 0; y < h; y += 4) for (let x = 0; x < n; x += 4) if ((x / 4 + y / 4) % 2) { c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x, y, 4, 4); }
  }, { data: true });
  return mat(flour ? 'mill-sackcloth-flour' : 'mill-sackcloth', { vertexColors: true, map, normalMap: normalTex('sack-cloth-n', ht, 4), roughness: .8 });
};
const L = 1.5, W = .88, T = .74;   // half length, half width, full thickness
// ground: height of whatever lies there already
class Pile {
  constructor(f = () => 0) { this.c = .15; this.n = 80; this.h = new Float32Array(this.n ** 2); for (let i = 0; i < this.n; i++) for (let j = 0; j < this.n; j++) this.h[i * this.n + j] = f((i - this.n / 2) * this.c, (j - this.n / 2) * this.c); }
  at(x, z) { const i = Math.round(x / this.c + this.n / 2), j = Math.round(z / this.c + this.n / 2); return this.h[Math.max(0, Math.min(this.n - 1, i)) * this.n + Math.max(0, Math.min(this.n - 1, j))]; }
  soft(x, z) { let a = this.at(x, z) * 2, k = 2; for (let i = 0; i < 12; i++) { const q = i * 1.047, R = i < 6 ? .28 : .6; a += this.at(x + Math.cos(q) * R, z + Math.sin(q) * R); k++; } return a / k; }
  top(x, z, y) { const i = Math.round(x / this.c + this.n / 2), j = Math.round(z / this.c + this.n / 2), k = i * this.n + j; if (k >= 0 && k < this.h.length && y > this.h[k]) this.h[k] = y; }
}
// top of a lying sack over its own mat, for x, z in −1…1
const full = x => Math.max(.004, (1 - Math.abs(x) ** 9) ** .48);
export function layGeo(pile, { x = 0, z = 0, yaw = 0, jute = false, seed = 1, radial = 12, steps = 8, tone = 1, press = 0, pinch = 1, size = 1, flat, droop = .34 } = {}) {
  const pos = [], uv = [], idx = [], co = Math.cos(yaw), si = Math.sin(yaw), R = radial + 1, v0 = jute ? .5 : 0, sz = seed * 3.7, tops = [];
  const place = (lx, lz) => [x + lx * co + lz * si, z - lx * si + lz * co];
  // the mat follows what is below, but a full sack is stiff: it drops at most `droop` under its middle
  let ref = 0, cnt = 0; for (let a = -.5; a <= .5; a += .25) for (let b = -.5; b <= .5; b += .5) { ref += pile.soft(...place(a * L, b * W)); cnt++; } ref /= cnt; const under = (X, Z) => { if (flat !== undefined) return flat + (noise(X * 1.3 + sz, Z * 1.3) - .5) * .07 - .1 * Math.max(0, Math.max(Math.abs(X) - 1.7, Math.abs(Z) - 2)); const d = pile.soft(X, Z) - ref; return ref + (d < 0 ? -droop * (1 - Math.exp(d / droop)) : Math.min(d, .5)); };
  for (let i = 0; i <= steps; i++) {
    const t = -Math.cos(i / steps * Math.PI) * .75 + (i / steps * 2 - 1) * .25, f = full(t);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), sq = (v, e) => Math.sign(v) * Math.abs(v) ** e;       // a = −90° is the underside
      const w = W * size * (.9 + .1 * f) * (1 + .05 * (noise(t * 2 + sz, 3) - .5)), ln = .5 + .5 * f, zz = sq(ca, .62 + .3 * (1 - f)) * w * (sa > 0 ? .985 : 1);
      const ear = (1 - f) * .13 * Math.abs(zz / w) ** 2 * pinch, lx = t * L * size * (1 - .03 * ca * ca) + Math.sign(t) * ear * Math.min(1, Math.abs(t));
      const bump = (noise(lx * 2.1 + sz, zz * 2.3, sa + 2) - .5) * .13 * f, y = (sa > 0 ? sq(sa, .72) : sq(sa, .5)) * .5 + .5; const th = T * size * f * (1 - press * .12);
      const [X, Z] = place(lx, zz + (noise(lx * 1.5 + sz, 9) - .5) * .06), base = under(X, Z), lift = flat !== undefined ? (1 - f) * T * .4 : (1 - f) * T * size * .3 * (1 - Math.min(1, Math.max(0, pile.at(x, z) - base) * 2)); pos.push(X, base + lift + y * th + bump * y, Z); uv.push(.03 + (t * .5 + .5) * .94, v0 + .02 + (j / radial) * .46);
    }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < radial; j++) { const a = i * R + j, b = a + 1, c = a + R, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, p = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i <= steps; i++) { const a = i * R, b = a + radial; p.fromBufferAttribute(N, a).add(q.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, p.x, p.y, p.z); N.setXYZ(b, p.x, p.y, p.z); }
  for (let a = -1; a <= 1.001; a += .06) for (let b = -.96; b <= .97; b += .08) { const [X, Z] = place(a * L * size, b * W * size); tops.push([X, Z, under(X, Z) + T * size * full(a) * (.5 + .5 * (1 - Math.abs(b) ** 3.2) ** .72)]); } tops.forEach(q => pile.top(q[0], q[2 - 1], q[2]));
  let k = 0; const col = shade(0xffffff, tone); return paint(g, () => { const i = k++, j = i % R, dn = Math.abs(j / radial - .5) * 2; return col.clone().multiplyScalar(1 - .34 * dn ** 2.2); });
}
const PAT = [[-.88, -1.77, 0], [-.88, 0, 0], [-.88, 1.77, 0], [1.52, -1.5, 1], [1.52, 1.5, 1]];

function standing(s, x, z, sd) { // open sack, rolled rim, paddy inside
  const n = s.hi ? 20 : 7, P = [[.78, 0], [.9, .12], [.95, .7], [.9, 1.4], [.8, 1.85], [.84, 2.02], [.93, 2.0], [.95, 1.86], [.88, 1.78]], R = n + 1, pos = [], uv = [], idx = [];
  (s.hi ? P : [P[0], P[2], P[5]]).forEach(([r, y], i, A) => { for (let j = 0; j <= n; j++) { const a = j / n * 6.2832, w = 1 + .1 * (noise(Math.cos(a) * 1.6 + sd, y * 1.5, Math.sin(a) * 1.6) - .5) * 2; pos.push(x + Math.cos(a) * r * w * 1.05, y * (1 + .04 * Math.sin(a * 2 + sd)), z + Math.sin(a) * r * w * .88); uv.push(.04 + .9 * i / (A.length - 1), .52 + .46 * j / n); } });
  for (let i = 0; i < pos.length / 3 / R - 1; i++) for (let j = 0; j < n; j++) { const a = i * R + j, b = a + 1, c = a + R, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); s.add(paint(g, p => shade(0xffffff, .72 + .2 * Math.min(1, p.y))), null, cloth());
  s.lathe([[.7, 1.74], [.46, 1.95], [0, 2.06]], 18, p => shade(0xcf9f45, .82 + .3 * noise(p.x * 9, p.y * 9, p.z * 9)), { m: roughMat(), at: [x, 0, z] });
}
export function build({ variant: name = variants[0], lod = 0, seed = 1 } = {}) {
  const flour = name.startsWith('flour'), jute = name.startsWith('jute'), variant = name.replace(/^(flour|jute) /, '');
  const s = yard(lod, seed), { hi, R } = s, M = cloth(flour), put = (pile, o) => s.add(layGeo(pile, { jute, seed: seed * 31 + R() * 90, tone: .9 + R() * .12, ...o }), null, M);
  if (variant === 'single') { put(new Pile(), hi ? { yaw: Math.PI, radial: 26, steps: 26 } : { radial: 8, steps: 6 }); if (hi) [-1, 1].forEach(k => { const q = [...Array(9)].map((_, i) => { const z = (i / 8 * 2 - 1) * W * .8; return [k * (L - .03 + .12 * (z / W) ** 2), T * .3 + .008 * Math.sin(i * 2), z]; }); s.add(ribbon(q, .1, k), 0xd8d2c2, roughMat()); }); }
  if (variant === 'small pile') { const p = new Pile(), S = [[-1.72, -1.0, 3.24], [-1.7, .95, -.12], [1.5, -1.05, 3.06], [1.55, .9, .14], [-1.55, 2.85, .05, 1], [-.1, -.1, 1.5], [-1.5, .2, .3, 1], [1.4, 0, 2.95], [.05, .15, 3.3]]; (hi ? S : S.slice(0, 9)).forEach(([x, z, yaw, brown], i) => { if (!hi && i === 5) return; put(p, { x, z, yaw, jute: !flour && (jute || !!brown), ...(hi ? { radial: 15, steps: 13 } : { radial: 4, steps: 3 }) }); }); if (!flour) standing(s, 1.3, 2.9, 4); }
  if (variant === 'pallet stack') {
    const PH = .46, px = 2.42, pz = 2.7; if (hi) { [-1, 0, 1].forEach(k => { s.box(-px, 0, k * 2.45 - .2, px, .08, k * 2.45 + .2, C.wood, { m: roughMat() }); [-1, 0, 1].forEach(e => s.box(e * 2.15 - .24, .08, k * 2.45 - .2, e * 2.15 + .24, .34, k * 2.45 + .2, shade(C.wood, .85), { m: roughMat() })); }); for (let i = 0; i < 8; i++) { const z = -pz + .25 + i * (2 * pz - .5) / 7; s.box(-px, .34, z - .23, px, PH, z + .23, shade(C.wood, .85 + R() * .3), { m: roughMat() }); } } else s.box(-px, 0, -pz, px, PH, pz, C.wood, { m: roughMat() });
    const layers = 6;
    if (hi) { const p = new Pile((x, z) => Math.abs(x) < px + .1 && Math.abs(z) < pz + .1 ? PH : 0); for (let k = 0; k < layers; k++) { const f = k % 2 ? -1 : 1, g = k % 4 > 1 ? -1 : 1; PAT.forEach(([x, z, q]) => put(p, { x: x * f + (R() - .5) * .16, z: z * g + (R() - .5) * .16, yaw: q * Math.PI / 2 + (q ? (x * f > 0 ? Math.PI : 0) : z * g < 0 ? Math.PI : 0) + (R() - .5) * .15, press: layers - k > 2 ? 1 : 0, radial: 10, steps: 6, flat: PH - .01 + k * .575, tone: .84 + R() * .16 })); } }
    else { // one bulging band per layer
      const pos = [], uv = [], col = [], h = .59, O = [[-2.35, -2.62], [0, -2.75], [2.35, -2.62], [2.5, 0], [2.35, 2.62], [0, 2.75], [-2.35, 2.62], [-2.5, 0]], add = (P, c, u) => { pos.push(...P); col.push(c, c, c * .97); uv.push(u[0], u[1] + (jute ? .5 : 0)); };
      for (let k = 0; k < layers; k++) O.forEach((a, i) => { const b = O[(i + 1) % 8], y = PH + k * h, q = (p, r, Y) => [p[0] * r, Y, p[1] * r]; [[.93, y, .55, 1, y + h * .5, .95], [1, y + h * .5, .95, .93, y + h, .6]].forEach(([r0, y0, c0, r1, y1, c1]) => { const A = [q(a, r0, y0), c0, [.02, .02]], B = [q(b, r0, y0), c0, [.12, .02]], D = [q(a, r1, y1), c1, [.02, .07]], E = [q(b, r1, y1), c1, [.12, .07]]; [A, D, B, B, D, E].forEach(v => add(...v)); }); });
      O.forEach((a, i) => { const b = O[(i + 1) % 8], y = PH + layers * h; add([a[0] * .93, y, a[1] * .93], .75, [.02, .02]); add([0, y + .16, 0], .98, [.07, .1]); add([b[0] * .93, y, b[1] * .93], .75, [.12, .02]); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); s.add(g, undefined, M);
    }
  }
  return s.done('sacks', { dust: .8, amount: .35, wear: .1 });
}
function ribbon(q, w, k) { const pos = [], t = (...v) => v.forEach(p => pos.push(...p)); for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], o = p => [p[0] + k * w, p[1] - .015, p[2]], A = o(a), B = o(b); t(a, b, A, A, b, B, a, A, b, A, B, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
