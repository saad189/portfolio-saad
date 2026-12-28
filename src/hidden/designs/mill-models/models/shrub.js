// Garden plants: hedge plant, bougainvillea, roses, a plant in a clay pot.
import * as THREE from 'three';
import { rng, finish, part, paint, matte } from './kit.js';
import { V, C, Cards, crown, limb, leafMat, spray, haze, leaf, hsl, lerp, rdir } from './_foliage.js';

export const variants = ['round hedge plant', 'bougainvillea', 'roses', 'potted plant'];

const bloom = (g, s, R) => { // a rose from above, pale: tinted by the vertex colour
  g.fillStyle = 'rgba(200,190,185,.2)'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.46, 0, 7); g.fill();
  for (const [r, n, w, l] of [[0.27, 7, 0.2, 76], [0.2, 6, 0.17, 86], [0.125, 5, 0.13, 80], [0.06, 4, 0.09, 68]]) { const o = R() * 6; for (let i = 0; i < n; i++) { const a = o + i / n * 6.2832, x = s * (0.5 + Math.cos(a) * r), y = s * (0.5 + Math.sin(a) * r), d = g.createRadialGradient(s / 2, s / 2, s * r * 0.4, x, y, s * w); d.addColorStop(0, hsl(20, 10, l - 24)); d.addColorStop(0.7, hsl(25, 14, l)); d.addColorStop(1, hsl(30, 20, l + 10)); g.fillStyle = d; g.beginPath(); g.ellipse(x, y, s * w * 0.86, s * w * 1.08, a, 0, 7); g.fill(); } }
  g.fillStyle = hsl(20, 12, 56); g.beginPath(); g.arc(s / 2, s / 2, s * 0.035, 0, 7); g.fill();
};
const bracts = (n, k) => (g, s, R) => { // three papery bracts at a time, over a few leaves
  spray({ n: 60, len: 0.12, wid: 0.07, h: 86, s: 32, l: [22, 40] })(g, s, R); haze(g, s, a => hsl(326, 42, 45, a), { r: 0.44, a: 0.25 });
  for (let i = 0; i < n; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 0.37, x = s * (0.5 + Math.cos(a) * q), y = s * (0.5 + Math.sin(a) * q), t = i / n, o = R() * 6.28, L = s * k * (0.075 + R() * 0.03); for (let k = 0; k < 3; k++) { const l = lerp(34, 57, t) + (R() - 0.5) * 9, h = 324 + R() * 12; leaf(g, x, y, L, L * 0.95, o + k * 2.094 + R() * 0.3, hsl(h, 45, l + 3), hsl(h, 45, l - 3), { rib: hsl(h, 50, l + 12, 0.6), belly: 0.5 }); } g.fillStyle = hsl(48, 50, 82); g.beginPath(); g.arc(x, y, s * 0.007, 0, 7); g.fill(); }
};
const blade = (g, s) => { // one broad leaf, tip up
  leaf(g, s / 2, s * 0.99, s * 0.97, s * 0.98, -Math.PI / 2, hsl(92, 33, 41), hsl(94, 34, 33), { belly: 0.45 }); g.strokeStyle = hsl(80, 32, 58, 0.8); g.lineWidth = s * 0.016; g.beginPath(); g.moveTo(s / 2, s); g.lineTo(s / 2, s * 0.06); g.stroke();
  g.lineWidth = s * 0.006; g.globalCompositeOperation = 'source-atop'; for (let i = 1; i < 12; i++) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(s / 2, s * (1 - i * 0.075)); g.quadraticCurveTo(s * (0.5 + d * 0.2), s * (0.96 - i * 0.078), s * (0.5 + d * 0.42), s * (0.86 - i * 0.082)); g.stroke(); } g.globalCompositeOperation = 'source-over';
};
const leaves = () => leafMat('leaf-garden', 1536, 3, [
  spray({ n: 330, len: 0.075, wid: 0.048, h: 82, s: 33, l: [21, 47], r: 0.42 }), bracts(62, 1), spray({ n: 120, len: 0.12, wid: 0.09, h: 90, s: 30, l: [20, 43] }), bloom, blade, spray({ n: 330, len: 0.075, wid: 0.048, h: 76, s: 32, l: [23, 50], r: 0.42 }), bracts(210, 0.55)]);

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const R = rng(seed * 191 + 13), Q = rng(seed * 23 + 5), G = new THREE.Group(), cards = new Cards(3), wood = () => C('#6b5845'), far = !!lod;
  const stem = (a, b, r, steps = 5, radial = 5) => limb(G, [[a.x, a.y, a.z, r], [lerp(a.x, b.x, 0.4), lerp(a.y, b.y, 0.55), lerp(a.z, b.z, 0.4), r * 0.75], [b.x, b.y, b.z, r * 0.35]], matte(), wood, far ? { steps: 1, radial: 3 } : { steps, radial });
  if (variant === 'round hedge plant') {
    const blobs = [{ c: V(0, 1.75, 0), r: V(1.62, 1.55, 1.62) }]; for (let i = 0; i < 6; i++) { const a = i * 1.047 + R() * 0.6, y = 1 + R() * 1.5; blobs.push({ c: V(Math.cos(a) * 0.85, y, Math.sin(a) * 0.85), r: V(0.95, 0.85, 0.95).multiplyScalar(0.9 + R() * 0.25) }); }
    for (let i = 0; i < 4; i++) stem(V((R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3), V((R() - 0.5) * 1.6, 1.3, (R() - 0.5) * 1.6), 0.09);
    crown(cards, blobs, Q, far ? { n: 165, size: 1.3, cells: [0, 5], inner: 0, reach: [0.7, 0.96], tilt: 0.7 } : { n: 1050, size: 0.8, cells: [0, 5], inner: 0.1, reach: [0.86, 1.05], tilt: 0.7 });
  } else if (variant === 'bougainvillea') {
    // arching canes thrown outwards, flowers thick on the upper outside
    const blobs = [], n = 9; for (let i = 0; i < n; i++) { const a = i * 2.39996 + R(), t = i / (n - 1), d = lerp(2, 0.5, t) * (0.8 + R() * 0.4), y = lerp(1.6, 3.9, t); blobs.push({ c: V(Math.cos(a) * d, y, Math.sin(a) * d), r: V(1.05, 0.85, 1.05).multiplyScalar(0.85 + R() * 0.3) }); if (!far || i % 3 === 0) stem(V((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4), blobs[i].c, 0.1); }
    blobs.push({ c: V(0, 2.2, 0), r: V(1.3, 1.6, 1.3) });
    crown(cards, blobs, Q, far ? { n: 60, size: 1.75, cells: [2], inner: 0, reach: [0.45, 0.75], tilt: 1 } : { n: 420, size: 0.95, cells: [2], inner: 0.2, reach: [0.6, 1.1] });
    crown(cards, blobs, Q, far ? { n: 70, size: 1.7, cells: [6], inner: 0, reach: [0.7, 0.95], tilt: 1, dark: '#a08a90' } : { n: 640, size: 0.85, cells: [1], inner: 0, reach: [0.85, 1.25], dark: '#a08a90' });
  } else if (variant === 'roses') {
    const blobs = [], heads = []; for (let i = 0; i < 8; i++) { const a = i * 2.39996 + R(), d = i ? 0.45 + R() * 0.75 : 0, y = 1.05 + R() * 1.5; blobs.push({ c: V(Math.cos(a) * d, y, Math.sin(a) * d), r: V(0.68, 0.62, 0.68) }); if (!far || i % 3 === 0) stem(V(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15), blobs[i].c, 0.05); }
    crown(cards, blobs, Q, far ? { n: 84, size: 0.95, cells: [2], inner: 0, reach: [0.6, 0.98], tilt: 0.9 } : { n: 420, size: 0.72, cells: [2], inner: 0.2, reach: [0.6, 1.15] });
    const tints = ['#b8424c', '#d98c98', '#a83445', '#ecd0c8', '#c96372'], hue = tints[Math.floor(R() * tints.length)];
    blobs.forEach((b, i) => { for (let k = 0; k < (far ? 5 : 11); k++) { const d = rdir(Q); d.y = Math.abs(d.y) * 0.9 + 0.25; d.normalize(); const p = b.c.clone().add(d.clone().multiply(b.r).multiplyScalar(1.22)); p.y += 0.08; if (blobs.some(o => o !== b && p.distanceTo(o.c) < o.r.x)) continue; heads.push([p, d, C(Q() < 0.75 ? hue : tints[k % 5])]); } });
    for (const [p, d, col] of heads) { const w = far ? 0.46 : 0.3 + Q() * 0.1, X = V().crossVectors(V(0.3, 1, 0.2), d).normalize(), Y = V().crossVectors(d, X), N = q => d.clone().addScaledVector(q.clone().sub(p), 1.6);
      if (!far) stem(p.clone().multiplyScalar(0.72).add(V(0, 0.2, 0)), p, 0.02, 2, 3);
      const cup = (s, h, m) => cards.patch(3, far ? 1 : 2, far ? 1 : 2, (u, v) => { const x = u - 0.5, y = v - 0.5; return p.clone().addScaledVector(X, x * w * s).addScaledVector(Y, y * w * s).addScaledVector(d, h - (x * x + y * y) * w * m); }, N, (q, u, v) => col.clone().multiplyScalar(0.95), { both: false, turn: Math.floor(Q() * 4) });
      cup(1, 0, far ? 0.4 : 0.9); if (!far) cup(0.62, 0.05, 0.9); }
  } else {
    const h = 1.35, pts = [[0.001, 0], [0.52, 0], [0.56, 0.05], [0.72, 0.95], [0.75, 1.1], [0.86, 1.12], [0.88, 1.33], [0.84, h], [0.74, h], [0.72, 1.2], [0.001, 1.2]].map(p => new THREE.Vector2(...p));
    part(G, paint(new THREE.LatheGeometry(far ? [pts[1], pts[5], pts[6], pts[9], pts[10]] : pts, far ? 8 : 24), p => { const r = Math.hypot(p.x, p.z); return p.y > 1.1 && p.y < 1.21 && r < 0.75 ? '#4a3a2b' : C('#b4694a').lerp(C('#cfa98c'), 0.35 * Math.max(0, 1 - p.y * 1.6) + (Math.sin(p.x * 9 + p.y * 7) * 0.5 + 0.5) * 0.14); }), matte());
    const n = far ? 17 : 40, seg = far ? 2 : 6; // broad arching leaves in a spiral up a short stem
    if (!far) for (let i = 0; i < 3; i++) stem(V((R() - 0.5) * 0.3, 1.15, (R() - 0.5) * 0.3), V((R() - 0.5) * 0.7, 2.4, (R() - 0.5) * 0.7), 0.055);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * 2.39996 + R() * 0.4, el = lerp(0.25, 1.35, t) + (R() - 0.5) * 0.25, L = lerp(1.75, 2, t) * (0.85 + R() * 0.3), W = L * (far ? 0.36 : 0.3), d = V(Math.cos(a), 0, Math.sin(a)), s = V(-d.z, 0, d.x), base = V(d.x * 0.12, 1.35 + t * 1.15, d.z * 0.12), k = 0.85 + R() * 0.3, spine = [base]; let p = base.clone(); const tn = [];
      for (let j = 0; j <= seg; j++) { const e = el - 1.35 * (j / seg) ** 1.4; tn.push(V(d.x * Math.cos(e), Math.sin(e), d.z * Math.cos(e))); p = p.clone().addScaledVector(tn[j], L / seg); spine.push(p); }
      cards.patch(4, far ? 1 : 2, seg, (u, v) => { const j = Math.round(v * seg), x = (u - 0.5) * W; return spine[j].clone().addScaledVector(s, -x).add(V(0, far ? 0 : Math.abs(x) * 0.45, 0)); }, (q, u, v) => { const j = Math.round(v * seg); return V().crossVectors(tn[j], s).multiplyScalar(-1).normalize().multiplyScalar(0.7).add(q.clone().sub(V(0, 1.7, 0)).multiplyScalar(0.35)).add(V(0, 0.35, 0)); }, (q, u, v) => C('#fff').multiplyScalar(k * lerp(0.42, 1, Math.min(1, v * 1.6)) * lerp(0.7, 1.08, t))); }
  }
  part(G, cards.geo(), leaves());
  return finish(G, 'shrub');
}
