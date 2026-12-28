// Eucalyptus: tall pale trunk with peeling bark, open crown of hanging leaves.
import * as THREE from 'three';
import { rng, finish, part, mat, canvasTex } from './kit.js';
import { V, Cards, crown, limb, leafMat, haze, leaf, hsl, lerp } from './_foliage.js';

export const variants = ['tall', 'row'];

// twigs with long sickle leaves hanging down. d: how many, k: leaf size
const hanging = (d, k, h) => (g, s, R) => {
  haze(g, s, a => hsl(h, 22, 38, a), { r: 0.44 });
  for (let t = 0; t < d; t++) {
    const f = t / d, x0 = s * (0.5 + (R() - 0.5) * 0.66), y0 = s * (0.05 + R() * 0.3 + Math.abs(x0 / s - 0.5) * 0.3), n = 7 + Math.floor(R() * 4), len = s * (0.3 + R() * 0.24), sway = (R() - 0.5) * s * 0.16;
    g.strokeStyle = '#7a5f45'; g.lineWidth = s * 0.004; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0, y0 + len * 0.5, x0 + sway, y0 + len); g.stroke();
    for (let i = 0; i < n; i++) { const v = i / n, side = i % 2 ? 1 : -1, l = lerp(30, 56, f) + (R() - 0.5) * 8, hh = h + (R() - 0.5) * 16; leaf(g, x0 + sway * v * v, y0 + len * v, s * k * (0.8 + R() * 0.5), s * k * 0.17, Math.PI / 2 - side * (0.25 + R() * 0.5), hsl(hh, 24, l), hsl(hh + 4, 24, l * 0.84), { rib: hsl(hh - 14, 24, l + 8, 0.6), bend: side * 0.18, belly: 0.35 }); }
  }
};
const leaves = () => leafMat('leaf-eucalyptus', 1024, 2, [hanging(12, 0.2, 76), hanging(12, 0.2, 84), hanging(38, 0.12, 76), hanging(38, 0.12, 84)]);
const bark = () => mat('bark-eucalyptus', { vertexColors: true, roughness: 0.8, map: canvasTex('bark-eucalyptus', 512, (g, s, R) => {
  g.fillStyle = '#ddd3c2'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) { const x = R() * s, y = R() * s, w = 14 + R() * 46, h = 50 + R() * 150; g.fillStyle = ['#efe7d8', '#c3b8a6', '#b2a998', '#d9bfa2', '#c8cabb', '#f2ece0'][Math.floor(R() * 6)]; g.globalAlpha = 0.55 + R() * 0.4;
    const j = [R(), R(), R(), R()]; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.bezierCurveTo(x + ox + w * j[0], y + oy + h * 0.2, x + ox + w, y + oy + h * j[1], x + ox + w * 0.5, y + oy + h); g.bezierCurveTo(x + ox - w * j[2], y + oy + h * 0.8, x + ox - w * 0.4, y + oy + h * j[3], x + ox, y + oy); g.fill(); } }
  g.globalAlpha = 1; for (let i = 0; i < 70; i++) { const x = R() * s, y = R() * s, h = 20 + R() * 90; g.strokeStyle = `rgba(110,84,60,${0.25 + R() * 0.4})`; g.lineWidth = 1 + R() * 3; for (const o of [-s, 0, s]) { g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + (R() - 0.5) * 14, y + o + h / 2, x, y + o + h); g.stroke(); } }
}) });

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const R = rng(seed * 151 + 9), Q = rng(seed * 19 + 4), G = new THREE.Group(), row = variant === 'row', H = row ? 48 : 53, W = row ? 3.4 : 5.5, r0 = row ? 0.55 : 0.8, base = H * (row ? 0.27 : 0.3);
  const bend = [R() - 0.5, R() - 0.5, R() * 6.28], axis = y => { const t = y / H; return V((bend[0] * Math.sin(t * 4) * 1.6 + bend[1] * t) * (row ? 0.5 : 1), y, (bend[1] * Math.sin(t * 3.4 + 1) - bend[1] * 0.84 + bend[0] * t) * 1.4 * (row ? 0.5 : 1)); };
  const rad = y => r0 * Math.pow(1 - y / (H * 1.02), 0.8), col = p => new THREE.Color('#8f7459').lerp(new THREE.Color('#dccfba'), THREE.MathUtils.clamp((p.y - 0.5) / 7, 0, 1)).lerp(new THREE.Color('#c2ab8c'), Math.max(0, p.y / H - 0.35));
  const pts = []; for (let i = 0; i <= 8; i++) { const y = i / 8 * H * 0.95, a = axis(y); pts.push([a.x, y ? y : -0.2, a.z, Math.max(0.05, rad(y)) * (i ? 1 : 1.35)]); }
  limb(G, pts, bark(), col, lod ? { steps: 4, radial: 5, uv: [1, 5] } : { steps: 26, radial: 10, uv: [1, 5] });

  // branches rise steeply, each carrying one or two hanging masses
  const blobs = [], n = row ? 13 : 14;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = lerp(base, H * 0.86, t) + (R() - 0.5) * 2, a = bend[2] + i * 2.39996 + (R() - 0.5) * 0.7, reach = W * lerp(0.62, 0.95, Math.sin(Math.min(1, t * 1.25) * Math.PI)) * lerp(1, 0.35, t * t) * (0.7 + R() * 0.45), s = axis(y - 1), rise = 2.8 + R() * 3.2, e = V(s.x + Math.cos(a) * reach, y + rise, s.z + Math.sin(a) * reach), r = rad(y) * 0.45;
    if (!lod || i % 3 === 0) limb(G, [[s.x, s.y, s.z, r], [lerp(s.x, e.x, 0.55), lerp(s.y, e.y, 0.4), lerp(s.z, e.z, 0.55), r * 0.65], [e.x, e.y, e.z, r * 0.2]], bark(), col, lod ? { steps: 1, radial: 3 } : { steps: 5, radial: 6, uv: [1, 1.5] });
    const q = (row ? 1.55 : 2) * (0.7 + R() * 0.7) * lerp(1, 0.85, t); e.y = Math.min(e.y, H - q * 1.3); blobs.push({ c: e.clone().add(V(0, -0.9, 0)), r: V(q * 0.92, q * (0.95 + R() * 0.45), q * 0.92) });
    if (i % 3 === 1 && i < n - 2) { const m = s.clone().lerp(e, 0.45).add(V((R() - 0.5) * 2, 1.5, (R() - 0.5) * 2)); blobs.push({ c: m, r: V(q * 0.8, q * 0.95, q * 0.8) }); }
  }
  const top = axis(H * 0.93); blobs.push({ c: V(top.x, H - 3, top.z), r: V(1.4, 2.7, 1.4) });
  const cards = new Cards(2);
  crown(cards, blobs, Q, lod ? { n: 96, size: row ? 3.7 : 4.7, aspect: 1.35, cells: [2, 3], hang: true, inner: 0, reach: [0.3, 0.85], tilt: 1, own: 0.5, dark: '#a9a68e' } : { n: row ? 1000 : 1250, size: row ? 1.9 : 2.35, aspect: 1.45, cells: [0, 1], hang: true, inner: 0.15, tilt: 0.9, own: 0.5, reach: [0.35, 1.45], dark: '#a9a68e' });
  part(G, cards.geo(), leaves());
  return finish(G, 'eucalyptus');
}
