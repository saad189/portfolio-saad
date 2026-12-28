// Shisham (Dalbergia sissoo): broad uneven crown on a dark forked trunk.
import * as THREE from 'three';
import { rng, finish, part } from './kit.js';
import { V, Cards, crown, fitBlobs, limb, barkMat, leafMat, spray, lerp } from './_foliage.js';

export const variants = ['mature', 'young'];
// cells 0–1: leaf sprays for close up. 2–3: the same leaves at half the size, for the larger far cards
const near = i => spray({ n: 135, len: 0.115, wid: 0.085, h: 74 + i * 5, s: 31, l: [22, 49], belly: 0.42 }), far = i => spray({ n: 520, len: 0.06, wid: 0.044, h: 74 + i * 5, s: 31, l: [22, 49], belly: 0.42, r: 0.43 });
const leaves = () => leafMat('leaf-shisham', 1024, 2, [near(0), near(1), far(0), far(1)]);

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const R = rng(seed * 131 + 5), Q = rng(seed * 17 + 3), G = new THREE.Group(), young = variant === 'young';
  const H = young ? 15 : 32, W = young ? 9.8 : 23.4, y0 = young ? 4.6 : 8.5, fork = young ? 3.6 : 7.5, r0 = young ? 0.32 : 1.05;
  // leafy masses: a ring of spreading limbs, then a smaller upper group
  const blobs = [], ring = young ? 5 : 9, a0 = R() * 6.28;
  for (let i = 0; i < ring; i++) { const a = a0 + (i + (R() - 0.5) * 0.6) / ring * 6.283, d = 6 + R() * 3.6, r = 2.7 + R() * 1.7; blobs.push({ c: V(Math.cos(a) * d, 13.2 + R() * 7.5, Math.sin(a) * d), r: V(r * 1.12, r * 0.82, r * 1.12) }); }
  for (let i = 0; i < (young ? 3 : 6); i++) { const a = a0 + i * 1.7 + R(), d = 2 + R() * 3.4, r = 2.9 + R() * 1.6; blobs.push({ c: V(Math.cos(a) * d, 21.5 + R() * 5.5, Math.sin(a) * d), r: V(r, r * 0.86, r) }); }
  blobs.push({ c: V(R() - 0.5, 18, R() - 0.5), r: V(4.8, 5, 4.8) });
  fitBlobs(blobs, y0, H - (young ? 0.6 : 2), W);

  const bark = barkMat(), col = p => { const k = Math.min(1, p.y / H); return new THREE.Color('#6d5a49').lerp(new THREE.Color('#87725c'), k).multiplyScalar(0.72 + 0.28 * Math.min(1, p.y / 2)); };
  const lx = (R() - 0.5) * r0 * 1.6, lz = (R() - 0.5) * r0 * 1.6, detail = lod ? { steps: 2, radial: 5 } : { steps: 10, radial: 11 };
  limb(G, [[0, -0.2, 0, r0 * 1.55], [lx * 0.2, H * 0.03, lz * 0.2, r0 * 1.12], [lx, fork * 0.55, lz, r0 * 0.88], [lx * 1.3, fork, lz * 1.3, r0 * 0.86], [lx * 1.3, fork + r0 * 1.2, lz * 1.3, r0 * 0.3]], bark, col, { ...detail, uv: [3, young ? 3 : 4] });
  blobs.forEach((b, i) => {
    if (lod && i % 3) return;
    const s = V(lx * 1.3, fork * (0.86 + R() * 0.1), lz * 1.3), e = b.c, m = s.clone().lerp(e, 0.5), r = r0 * (0.38 + R() * 0.16); m.y -= (e.y - s.y) * 0.04 * R(); m.x *= 0.86; m.z *= 0.86;
    limb(G, [[s.x, s.y, s.z, r], [m.x, m.y, m.z, r * 0.68], [e.x, e.y, e.z, r * 0.25]], bark, col, lod ? { steps: 1, radial: 3 } : { steps: 6, radial: 7, uv: [2, 4] });
    if (!lod) for (let k = 0; k < 3; k++) { const f = m.clone().lerp(e, 0.2 + k * 0.25), t = e.clone().add(V((Q() - 0.5) * 1.5, Q() * 0.9 - 0.2, (Q() - 0.5) * 1.5).multiply(b.r)); limb(G, [[f.x, f.y, f.z, r * 0.4], [lerp(f.x, t.x, 0.5), lerp(f.y, t.y, 0.6), lerp(f.z, t.z, 0.5), r * 0.25], [t.x, t.y, t.z, r * 0.08]], bark, col, { steps: 3, radial: 4 }); }
  });
  const cards = new Cards(2);
  crown(cards, blobs, Q, lod ? { n: 110, size: young ? 3 : 6.9, cells: [2, 3], tilt: 1.1, inner: 0, reach: [0.62, 0.86] } : { n: young ? 880 : 1640, size: young ? 1.6 : 3.1, cells: [0, 1], reach: [0.74, 1.16] });
  part(G, cards.geo(), leaves());
  return finish(G, 'shisham');
}
