// 10 × 10 ft of vegetables on four raised rows; copies sit edge to edge.
import * as THREE from 'three';
import { rng, finish, part, matte, paint, mat, canvasTex } from './kit.js';
import { V, C, Cards, leafMat, haze, leaf, spray, hsl, lerp, ground, wave, rdir } from './_foliage.js';

export const variants = ['cabbage', 'tomato', 'okra', 'seedlings'];

const cabbageLeaf = (g, s, R) => { // round, wavy rim, white veins; stalk at the bottom
  const o = []; for (let i = 0; i <= 60; i++) { const a = -Math.PI / 2 + (i / 60 - 0.5) * 5.5, r = s * (0.45 + 0.018 * Math.sin(i * 1.3) + 0.012 * Math.sin(i * 2.9)); o.push([s / 2 + Math.cos(a) * r, s * 0.49 + Math.sin(a) * r]); }
  const d = g.createRadialGradient(s / 2, s * 0.85, 0, s / 2, s * 0.5, s * 0.55); d.addColorStop(0, hsl(80, 28, 74)); d.addColorStop(0.45, hsl(88, 24, 52)); d.addColorStop(1, hsl(96, 22, 45)); g.fillStyle = d; g.beginPath(); g.moveTo(s * 0.5, s); o.forEach(p => g.lineTo(...p)); g.fill();
  g.strokeStyle = hsl(82, 26, 80, 0.85); const vein = (x, y, a, L, w) => { if (w < s * 0.003) return; const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); vein(ex, ey, a + (R() - 0.5) * 0.2, L * 0.8, w * 0.66); for (const q of [-1, 1]) vein(ex, ey, a + q * (0.55 + R() * 0.2), L * 0.7, w * 0.45); }; vein(s / 2, s, -Math.PI / 2, s * 0.21, s * 0.034);
};
const rosette = (g, s, R) => { for (const [n, r, l, w] of [[8, 0.29, 37, 0.4], [6, 0.2, 48, 0.36], [4, 0.1, 60, 0.3]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r * 9, x = s * (0.5 + Math.cos(a) * r), y = s * (0.5 + Math.sin(a) * r), d = g.createRadialGradient(s / 2, s / 2, s * r * 0.3, x, y, s * w * 0.5); d.addColorStop(0, hsl(88, 26, l - 16)); d.addColorStop(1, hsl(100, 21, l + 8)); g.fillStyle = d; g.beginPath(); g.arc(x, y, s * w * 0.46, 0, 7); g.fill(); g.strokeStyle = hsl(82, 24, 76, 0.7); g.lineWidth = s * 0.008; g.beginPath(); g.moveTo(lerp(s / 2, x, 0.5), lerp(s / 2, y, 0.5)); g.lineTo(x + Math.cos(a) * s * 0.12, y + Math.sin(a) * s * 0.12); g.stroke(); } };
const okraLeaf = (g, s, R) => { haze(g, s, a => hsl(90, 30, 38, a), { r: 0.4 }); for (const [a, L] of [[-2.6, 0.4], [-0.54, 0.4], [-2.05, 0.6], [-1.09, 0.6], [-1.57, 0.74]]) leaf(g, s / 2, s * 0.8, s * L, s * 0.34, a, hsl(90, 32, 43), hsl(93, 32, 35), { rib: hsl(76, 32, 60, 0.85), belly: 0.5 }); g.strokeStyle = hsl(70, 30, 50); g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(s / 2, s); g.lineTo(s / 2, s * 0.8); g.stroke(); };
const tomatoes = (g, s, R) => { spray({ n: 210, len: 0.1, wid: 0.06, h: 94, s: 32, l: [20, 43], r: 0.41 })(g, s, R); };
const seedling = (g, s, R) => { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.3 + (R() - 0.5) * 0.2, L = s * (0.6 + R() * 0.32) * (1 - Math.abs(i / 8 - 0.5) * 0.3), l = 36 + R() * 14; g.strokeStyle = hsl(80, 32, l); g.lineWidth = s * 0.018; g.beginPath(); g.moveTo(s / 2, s); g.lineTo(s / 2 + Math.cos(a) * L * 0.5, s + Math.sin(a) * L * 0.5); g.stroke(); leaf(g, s / 2 + Math.cos(a) * L * 0.4, s + Math.sin(a) * L * 0.4, L * 0.6, L * 0.27, a, hsl(88, 34, l + 4), hsl(90, 34, l - 3), { rib: hsl(76, 32, l + 16, 0.8), belly: 0.5 }); } };
// whole plants from the side, for the far version. The cell is k times taller than wide
const tall = (k, f) => (g, s, R) => { g.scale(1, 1 / k); f(g, s, s * k, R); };
const tomatoPlant = (g, s, H, R) => { for (let i = 0; i < 560; i++) { const f = i / 560, y = 0.04 + R() * 0.92, w = lerp(0.27, 0.42, y), x = 0.5 + (R() + R() - 1) * w * lerp(1.1, 0.85, f), l = lerp(16, 41, f) * lerp(1.1, 0.72, y); leaf(g, s * x, H * y, s * 0.1, s * 0.065, R() * 6.28, hsl(94, 32, l), hsl(97, 32, l * 0.82), { rib: hsl(86, 26, l + 9, 0.6) }); } for (let i = 0; i < 10; i++) { const y = 0.25 + R() * 0.65; g.fillStyle = hsl(9, 60, 40); g.beginPath(); g.arc(s * (0.5 + (R() - 0.5) * 0.55), H * y, s * 0.05, 0, 7); g.fill(); } };
const okraPlant = (g, s, H, R) => { g.strokeStyle = hsl(62, 28, 40); g.lineWidth = s * 0.035; g.beginPath(); g.moveTo(s / 2, H); g.lineTo(s / 2, H * 0.08); g.stroke(); for (let i = 0; i < 13; i++) { const t = i / 12, y = H * (lerp(0.8, 0.06, t) + (R() - 0.5) * 0.03), d = i % 2 ? 1 : -1, r = s * lerp(0.44, 0.2, t) * (0.75 + R() * 0.25), l = lerp(25, 45, t), a = d > 0 ? 0.5 : Math.PI - 0.5, x = s / 2 + d * r * 0.3; g.lineWidth = s * 0.016; g.beginPath(); g.moveTo(s / 2, y + r * 0.2); g.lineTo(x, y); g.stroke(); for (const o of [-0.75, 0.75, 0]) leaf(g, x, y, r * 0.72, r * 0.44, a + o * d, hsl(90, 32, l + 3), hsl(93, 32, l - 4), { rib: hsl(76, 30, l + 14, 0.7), belly: 0.5 }); } };
const leaves = () => leafMat('leaf-veg', 1536, 3, [cabbageLeaf, rosette, tomatoes, okraLeaf, seedling, tall(4.1 / 1.75, tomatoPlant), tall(3.9 / 1.9, okraPlant)]);
// crumbly earth, 10 ft across, joins on all sides
const earth = () => mat('earth', { vertexColors: true, roughness: 1, map: canvasTex('earth', 1024, (g, s, R) => { g.fillStyle = '#cfc6ba'; g.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const x = R() * s, y = R() * s, r = 1.5 + R() ** 3 * 11, l = 58 + R() * 34; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { if (x + ox < -14 || x + ox > s + 14 || y + oy < -14 || y + oy > s + 14) continue; g.fillStyle = hsl(30, 12, l - 26, 0.5); g.beginPath(); g.ellipse(x + ox + r * 0.25, y + oy + r * 0.3, r, r * 0.8, i, 0, 7); g.fill(); g.fillStyle = hsl(32, 14, l, 0.8); g.beginPath(); g.ellipse(x + ox, y + oy, r * 0.9, r * 0.7, i, 0, 7); g.fill(); } } }) });
const ROWS = [-3.75, -1.25, 1.25, 3.75], WHITE = () => C('#fff');

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const R = rng(seed * 227 + 23), G = new THREE.Group(), cards = new Cards(3), soil = new Cards(1), far = !!lod;
  const top = 0.52, ridge = (x, z) => { const c = 0.5 + 0.5 * Math.cos((x - 1.25) * 2 * Math.PI / 2.5), s = c * c * (3 - 2 * c); return 0.08 + (top - 0.08) * s + (far ? 0 : wave(x * 3, z * 2) * 0.018); };
  ground(soil, far ? 8 : 32, far ? 1 : 10, ridge, (x, z) => C('#7a5f45').lerp(C('#a58763'), THREE.MathUtils.clamp((ridge(x, z) - 0.05) * 2 + wave(x * 2, z * 4) * 0.25, 0, 1)), { skirt: true });
  const each = (n, f) => ROWS.forEach((x0, r) => { for (let i = 0; i < n; i++) f(V(x0 + (R() - 0.5) * 0.16, top - 0.02, (i + 0.5 + (R() - 0.5) * 0.24) * 10 / n - 5), i + r); });
  const ball = (at, r, col, d = 1) => part(G, paint(new THREE.IcosahedronGeometry(r, d).deleteAttribute('uv'), col), matte(), { at: at.toArray(), scale: [1, 0.88, 1] });

  // a whole plant as two crossed cards
  const upright = (cell, p, w, h) => { const a = R() * 3.14; for (const b of [a, a + 1.571]) cards.card(cell, V(p.x, top - 0.1, p.z), V(Math.cos(b), 0, Math.sin(b)), V(0, 1, 0), w, h, o => V((o.x - p.x) * 0.9, 0.7, (o.z - p.z) * 0.9), (o, u, v) => WHITE().multiplyScalar(lerp(0.7, 1.1, v)), { foot: 1, flip: R() < 0.5 }); };
  if (variant === 'cabbage') each(6, p => {
    const s = 0.86 + R() * 0.26, a0 = R() * 6.28, tint = WHITE().lerp(C('#dfe6c4'), R() * 0.6).multiplyScalar(0.92 + R() * 0.16);
    if (far) { // a low dome with the plant seen from above
      const K = 5, rim = i => { const a = a0 + i / K * 6.283; return V(Math.cos(a), 0, Math.sin(a)); };
      cards.patch(1, 2, 2, (u, v) => { const x = (u - 0.5) * 2, z = (0.5 - v) * 2, m = Math.max(Math.abs(x), Math.abs(z)); return p.clone().add(V(x * 0.86 * s, 0.62 * s * (1 - m * 0.7), z * 0.86 * s)); }, (q) => q.clone().sub(p).add(V(0, 0.35, 0)), () => tint, { both: false }); return; }
    const head = p.clone().add(V(0, 0.42 * s, 0));
    for (let i = 0; i < 10; i++) { // outer leaves lie open, inner ones wrap the head
      const t = i / 9, a = a0 + i * 2.39996, el = lerp(0.18, 1.12, t), L = lerp(1.04, 0.72, t) * s, W = lerp(1.06, 0.84, t) * s, curl = lerp(-0.75, 1.75, t), d = V(Math.cos(a), 0, Math.sin(a)), sd = V(d.z, 0, -d.x), base = p.clone().addScaledVector(d, lerp(0.1, 0.17, t) * s).add(V(0, 0.08, 0)), pts = [base]; let e = el, q = base; for (let j = 0; j < 3; j++) { q = q.clone().add(V(d.x * Math.cos(e), Math.sin(e), d.z * Math.cos(e)).multiplyScalar(L / 3)); pts.push(q); e += curl / 3; }
      cards.patch(0, 2, 3, (u, v) => { const x = (u - 0.5) * 2, o = pts[Math.round(v * 3)]; return o.clone().addScaledVector(sd, x * W / 2).addScaledVector(d, -x * x * lerp(0.02, 0.2, t)).add(V(0, x * x * 0.1, 0)); }, (o, u) => o.clone().sub(head).multiplyScalar(t > 0.4 ? 1.4 : 0.6).add(V(0, 0.45, 0)).addScaledVector(d, 0.1), (o, u, v) => tint.clone().multiplyScalar(lerp(0.5, 1, Math.min(1, v * 1.5 + t * 0.4)) * lerp(0.86, 1.12, t)), { both: i === 1 });
    }
    part(G, paint(new THREE.SphereGeometry(0.38 * s, 7, 3, 0, 6.2832, 0, 1.7), q => C('#8fa468').lerp(C('#c3cf9a'), Math.max(0, q.y / 0.36))), matte(), { at: head.toArray() });
  });
  if (variant === 'tomato') each(4, p => {
    const H = 3.5 + R() * 0.5, stake = new THREE.CylinderGeometry(0.035, 0.05, 4.7, far ? 3 : 6, 1, true); part(G, stake, matte(), { at: [p.x + 0.1, 2.7, p.z], rot: [(R() - 0.5) * 0.09, 0, (R() - 0.5) * 0.09], color: '#b79a63' });
    const n = 32; if (far) return upright(5, p, 1.95, 4.1);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.39996 + R(), wide = lerp(0.62, 0.3, t), k = Math.sqrt(R()), q = V(p.x + Math.cos(a) * wide * k, top + 0.25 + H * t * 0.92, p.z + Math.sin(a) * wide * k), N = q.clone().sub(V(p.x, q.y - 0.22, p.z)).normalize(), f = V(Math.cos(a), 0.3, Math.sin(a)).add(rdir(R).multiplyScalar(0.6)).normalize(), w = 0.95 + R() * 0.3, sh = lerp(0.52, 1, t) * lerp(0.7, 1.05, k);
      cards.card(2, q, f, V((R() - 0.5), 1, (R() - 0.5)), w, w, o => N.clone().addScaledVector(o.clone().sub(q), 0.6), o => WHITE().multiplyScalar(sh * (0.8 + 0.35 * (o.y - q.y) / w + 0.1)), { flip: R() < 0.5 }); }
    for (let i = 0; i < 6; i++) { const t = 0.08 + i / 6 * 0.62 + R() * 0.08, a = i * 2.4 + R(), wide = lerp(0.72, 0.45, t); ball(V(p.x + Math.cos(a) * wide, top + 0.25 + H * t, p.z + Math.sin(a) * wide), 0.1 + R() * 0.035, C(R() < 0.72 ? '#a83a28' : R() < 0.5 ? '#c0773a' : '#9aa84c'), 0); }
  });
  if (variant === 'okra') each(5, p => {
    const H = 2.9 + R() * 0.9, tip = V(p.x + (R() - 0.5) * 0.25, top + H, p.z + (R() - 0.5) * 0.25), n = 11; if (far) return upright(6, p, 1.9, H + 0.4);
    part(G, new THREE.CylinderGeometry(0.03, 0.055, H, 5, 1, true).rotateZ((p.x - tip.x) / H).rotateX((tip.z - p.z) / H), matte(), { at: [(p.x + tip.x) / 2, top + H / 2, (p.z + tip.z) / 2], color: '#7c7a48' });
    for (let i = 0; i < n; i++) { // big hand-shaped leaves on long stalks
      const t = i / (n - 1), a = i * 2.39996 + R() * 0.5, q = p.clone().lerp(tip, 0.12 + t * 0.84), L = lerp(1.35, 0.6, t * t) * (0.85 + R() * 0.3), el = lerp(0.35, 1, t), d = V(Math.cos(a), 0, Math.sin(a)), s = V(d.z, 0, -d.x), k = lerp(0.6, 1.08, t) * (0.9 + R() * 0.2);
      cards.patch(3, 2, 2, (u, v) => { const x = (u - 0.5) * L, e = el - v * 0.95; return q.clone().addScaledVector(d, L * v * Math.cos(e)).addScaledVector(s, x).add(V(0, L * v * Math.sin(e) + Math.abs(x) * 0.25, 0)); }, (o, u, v) => V(d.x * (0.2 + v * 0.7), 1, d.z * (0.2 + v * 0.7)), (o, u, v) => WHITE().multiplyScalar(k * lerp(0.6, 1, v))); }
    for (let i = 0; i < 3; i++) { const t = 0.55 + i * 0.13, a = i * 2.4 + R() * 2, q = p.clone().lerp(tip, t), pod = new THREE.ConeGeometry(0.045, 0.42, 5, 1, true).translate(0, 0.21, 0); part(G, pod, matte(), { at: [q.x + Math.cos(a) * 0.05, q.y, q.z + Math.sin(a) * 0.05], rot: [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55], color: '#93a35a' }); }
  });
  if (variant === 'seedlings') each(14, p => {
    const s = 0.55 + R() * 0.22, a = R() * 3.14, t = WHITE().multiplyScalar(0.9 + R() * 0.2);
    for (let i = 0; i < (far ? 1 : 4); i++) { const b = a + i * 0.785, f = V(Math.cos(b), 0.12, Math.sin(b)).normalize(); cards.card(4, p.clone().addScaledVector(f, (R() - 0.5) * 0.1), f, V((R() - 0.5) * 0.5, 1, (R() - 0.5) * 0.5), s * (far ? 1.45 : 1.15), s * (far ? 1.15 : 1), o => o.clone().sub(p).multiplyScalar(0.8).add(V(0, 0.8, 0)), (o, u, v) => v ? t : t.clone().multiplyScalar(0.5), { foot: 1, flip: R() < 0.5 }); }
  });
  part(G, soil.geo(), earth()); part(G, cards.geo(), leaves());
  return finish(G, 'vegetables');
}
