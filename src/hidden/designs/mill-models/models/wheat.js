// 10 × 10 ft of standing crop; copies sit edge to edge.
import * as THREE from 'three';
import { rng, finish, part, mat, matte } from './kit.js';
import { C, Cards, leafMat, hsl, lerp, ground, crop, edges, canopy, wave } from './_foliage.js';

export const variants = ['green', 'ripe', 'paddy'];

// a clump: thin stems and blades from the foot of the cell, ears on top
const clump = ({ blades, stems, h, s, l, ear, eh, es, el, droop = 0, top = 0.12, w = 0.011 }) => (g, c, R) => {
  const lin = g.createLinearGradient(0, 0, 0, c); lin.addColorStop(0, hsl(h, s, l[1], 0)); lin.addColorStop(top + 0.12, hsl(h, s, l[1], 0.14)); lin.addColorStop(1, hsl(h, s, l[0], 0.3)); g.fillStyle = lin; g.fillRect(c * 0.05, 0, c * 0.9, c);
  for (let i = 0; i < blades + stems; i++) {
    const x = c * (0.1 + R() * 0.8), stalk = i % Math.round((blades + stems) / stems) === 0, tip = c * (top + (stalk ? R() * 0.1 : 0.06 + R() * 0.42)), lean = (R() - 0.5) * c * (stalk ? 0.14 : 0.36), ll = lerp(l[0], l[1], R()), hh = h + (R() - 0.5) * 10, k = c * w * (stalk ? 0.5 : 1) * (0.8 + R() * 0.5), ex = Math.max(c * 0.05, Math.min(c * 0.95, x + lean));
    const gr = g.createLinearGradient(0, c, 0, tip); gr.addColorStop(0, hsl(hh, s, ll * 0.72)); gr.addColorStop(0.7, hsl(hh, s, ll)); gr.addColorStop(1, hsl(hh - 5, s, ll + 5)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - k, c); g.quadraticCurveTo(x - k * 0.8, lerp(c, tip, 0.55), ex, tip); g.quadraticCurveTo(x + k * 1.1, lerp(c, tip, 0.55), x + k, c); g.fill();
    if (!stalk) continue;
    const d = Math.sign(lean) || 1, L = c * ear * (0.85 + R() * 0.3), el0 = el + (R() - 0.5) * 10; // grain in two rows, bending over
    for (let j = 0; j < 9; j++) { const v = j / 8, px = ex + d * droop * L * v, py = tip + c * 0.03 + L * (droop ? 1.15 * v * v - 0.3 * v : -v); for (const q of [-1, 1]) { const m = 1 - 0.45 * v; g.fillStyle = hsl(eh + (R() - 0.5) * 6, es, el0 + q * 5 + (R() - 0.5) * 6); g.beginPath(); g.ellipse(px + q * c * 0.0085 * m, py, c * 0.0095 * m, c * 0.019, q * 0.35, 0, 7); g.fill(); g.strokeStyle = hsl(eh, es, el0 + 9, 0.85); g.lineWidth = c * 0.0026; if (!droop) { g.beginPath(); g.moveTo(px + q * c * 0.01, py); g.lineTo(px + q * c * 0.03, py - c * 0.075); g.stroke(); } } }
  }
};
// the crop from above, pale: tinted by the vertex colour
const above = (g, c, R) => { g.fillStyle = '#77736a'; g.fillRect(0, 0, c, c); for (let i = 0; i < 2300; i++) { const x = R() * c, y = R() * c, a = R() * 6.28, L = c * (0.02 + R() * 0.045), l = lerp(38, 88, i / 2300) + (R() - 0.5) * 14; g.strokeStyle = hsl(48, 9, l); g.lineWidth = c * (0.004 + R() * 0.007); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } };
const leaves = () => leafMat('leaf-crop', 1536, 2, [
  clump({ blades: 62, stems: 9, h: 86, s: 36, l: [30, 49], ear: 0.13, eh: 76, es: 32, el: 45, top: 0.2 }),
  clump({ blades: 26, stems: 24, h: 43, s: 47, l: [44, 62], ear: 0.15, eh: 40, es: 52, el: 60, top: 0.24, w: 0.009 }),
  clump({ blades: 66, stems: 13, h: 74, s: 38, l: [30, 50], ear: 0.24, eh: 42, es: 46, el: 50, droop: 0.42, top: 0.1, w: 0.012 }), above]);

const KIND = {
  green: { cells: [0], h: 2.3, foot: 0.32, canopy: '#94b369', soil: '#6f5a42', tint: (x, z, R) => C('#fff').lerp(C('#e9dfb0'), Math.max(0, wave(x, z)) * 0.6) },
  ripe: { cells: [1], h: 3, foot: 0.4, canopy: '#e4cb92', soil: '#7d6547', tint: (x, z, R) => C('#fff').lerp(C('#e3c48e'), Math.max(0, wave(x, z)) * 0.7) },
  paddy: { cells: [2], h: 2.2, foot: 0.4, soil: '#6e573d', tint: (x, z, R) => C('#fff').lerp(C('#dcc98f'), Math.max(0, wave(x, z)) * 0.5) },
};

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const k = KIND[variant], R = rng(seed * 211 + 17), G = new THREE.Group(), cards = new Cards(2), soil = new Cards(1), wet = variant === 'paddy';
  const hAt = (x, z) => k.h * (1 + wave(x, z) * 0.09), under = C(k.canopy || '#fff');
  // wet: a sheet of shallow water, dark and shiny, showing between the plants
  ground(soil, lod ? 1 : 10, lod ? 1 : 10, () => 0.05, (x, z) => C(k.soil).multiplyScalar(1 + wave(x, z) * 0.2));
  part(G, soil.geo(), wet ? mat('wet-soil', { vertexColors: true, roughness: 0.38 }) : matte());
  if (wet) crop(cards, R, lod ? 8 : 10, { w: lod ? 1.75 : 0.95, h: hAt, cells: k.cells, tint: k.tint, foot: k.foot, lean: 0.2, jitter: 0.3, per: lod ? 1 : 6 });
  // a rough sheet of leaves inside the crop fills it when seen from above
  else if (lod) {
    canopy(cards, R, 7, (x, z) => hAt(x, z) * 0.68, (x, z) => under.clone().multiply(k.tint(x, z)).multiplyScalar(1.25), 3);
    edges(cards, R, 4, { w: 2.9, h: k.h * 1.16, cells: k.cells, tint: k.tint, foot: k.foot });
    crop(cards, R, 5, { w: 2.6, h: (x, z) => hAt(x, z) * 1.04, cells: k.cells, tint: k.tint, foot: 0.7, lean: 0.3 });
  } else {
    ground(cards, 8, 8, (x, z) => hAt(x, z) * 0.3, (x, z) => under.clone().multiply(k.tint(x, z)).multiplyScalar(0.45), { cell: 3, R });
    crop(cards, R, 33, { w: 1.5, h: hAt, cells: k.cells, tint: k.tint, foot: k.foot, lean: 0.3, jitter: 0.95 });
  }
  part(G, cards.geo(), leaves());
  return finish(G, 'wheat');
}
