// 10 × 10 ft of grass; copies sit edge to edge.
import * as THREE from 'three';
import { rng, finish, part } from './kit.js';
import { C, Cards, leafMat, hsl, lerp, ground, crop, edges, canopy, wave } from './_foliage.js';

export const variants = ['lawn', 'long grass'];

const tuft = ({ n, h, s, l, w, top, spread, seeds = 0 }) => (g, c, R) => {
  const lin = g.createLinearGradient(0, 0, 0, c); lin.addColorStop(0, hsl(h, s, l[1], 0)); lin.addColorStop(1, hsl(h, s, l[0], 0.3)); g.fillStyle = lin; g.fillRect(c * 0.08, 0, c * 0.84, c);
  for (let i = 0; i < n; i++) {
    const x = c * (0.12 + R() * 0.76), dry = R() < 0.13, tip = c * (top + R() * (0.92 - top) * 0.75), d = (R() - 0.5) * c * spread * (1 - tip / c), ex = Math.max(c * 0.03, Math.min(c * 0.97, x + d)), k = c * w * (0.7 + R() * 0.6), ll = lerp(l[0], l[1], i / n), hh = dry ? 48 : h + (R() - 0.5) * 12, gr = g.createLinearGradient(0, c, 0, tip); gr.addColorStop(0, hsl(hh, s, ll * 0.7)); gr.addColorStop(1, hsl(hh - 6, s, ll + 6 + (dry ? 8 : 0)));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - k, c); g.quadraticCurveTo(x - k, lerp(c, tip, 0.6), ex, tip); g.quadraticCurveTo(x + k * 1.3, lerp(c, tip, 0.6), x + k, c); g.fill();
  }
  for (let i = 0; i < seeds; i++) { const x = c * (0.2 + R() * 0.6), y = c * (0.04 + R() * 0.2), d = (R() - 0.5) * c * 0.2, e = Math.max(c * 0.05, Math.min(c * 0.95, x + d)); g.strokeStyle = hsl(48, 30, 58); g.lineWidth = c * 0.007; g.beginPath(); g.moveTo(x, c); g.quadraticCurveTo(x, c * 0.5, e, y); g.stroke(); for (let j = 0; j < 12; j++) { g.fillStyle = hsl(43, 34, 58 + R() * 16); g.beginPath(); g.ellipse(e + (R() - 0.5) * c * 0.022, y + j * c * 0.013, c * 0.009, c * 0.016, (R() - 0.5), 0, 7); g.fill(); } }
};
const above = (g, c, R) => { g.fillStyle = hsl(76, 26, 31); g.fillRect(0, 0, c, c); for (let i = 0; i < 3600; i++) { const x = R() * c, y = R() * c, a = R() * 6.28, L = c * (0.02 + R() * 0.05), dry = R() < 0.1; g.strokeStyle = hsl(dry ? 50 : 80 + (R() - 0.5) * 14, 30, lerp(27, 47, i / 3600) + (R() - 0.5) * 9); g.lineWidth = c * (0.003 + R() * 0.006); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } };
const leaves = () => leafMat('leaf-grass', 1024, 2, [
  tuft({ n: 60, h: 80, s: 32, l: [30, 49], w: 0.014, top: 0.1, spread: 0.6 }), tuft({ n: 74, h: 76, s: 30, l: [28, 50], w: 0.012, top: 0.08, spread: 0.7 }),
  tuft({ n: 60, h: 70, s: 28, l: [30, 52], w: 0.011, top: 0.22, spread: 0.7, seeds: 7 }), above]);

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const R = rng(seed * 223 + 19), G = new THREE.Group(), cards = new Cards(2), long = variant === 'long grass';
  const tint = (x, z) => C('#fff').lerp(C('#e6d49c'), Math.max(0, wave(x, z)) * (long ? 0.9 : 0.6)), H = long ? (x, z) => 1.45 * (1 + wave(x, z) * 0.35) : () => 0.22, bump = (x, z) => 0.06 + (wave(x, z) + 1) * 0.02;
  if (!long) { // short turf: the sheet carries the look, tufts break the surface
    ground(cards, lod ? 5 : 10, lod ? 5 : 10, bump, (x, z) => tint(x, z).multiplyScalar(lod ? 0.92 : 1), { cell: 3, R });
    if (!lod) crop(cards, R, 34, { w: 0.55, h: H, cells: [0], tint: (x, z) => tint(x, z).multiplyScalar(1.3), foot: 0.8, lean: 0.4, y: 0.04 });
  } else {
    if (lod) { canopy(cards, R, 6, (x, z) => H(x, z) * 0.55, (x, z) => tint(x, z).multiply(C('#f3e6cf')).multiplyScalar(0.98), 3); edges(cards, R, 4, { w: 3.3, h: 1.2, cells: [1], tint, foot: 0.5 }); }
    else ground(cards, 8, 8, bump, (x, z) => tint(x, z).multiplyScalar(0.5), { cell: 3, R });
    crop(cards, R, lod ? 6 : 32, { w: lod ? 2.1 : 1.1, h: H, cells: [1, 1, 2], tint: (x, z) => tint(x, z).multiplyScalar(1.15), foot: lod ? 0.8 : 0.42, lean: 0.42 });
  }
  part(G, cards.geo(), leaves());
  return finish(G, 'grass');
}
