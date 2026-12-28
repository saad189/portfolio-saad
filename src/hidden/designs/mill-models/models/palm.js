// Date palm: scaly trunk, arching feathered fronds, a skirt of dry ones.
import * as THREE from 'three';
import { rng, finish, part, mat, canvasTex, paint, loft } from './kit.js';
import { V, C, Cards, leafMat, hsl, lerp } from './_foliage.js';

export const variants = ['date palm', 'small'];

// a whole frond, stalk at the bottom, feathered on both sides. Squeezed: the cell is about 3 × 11 ft
const frond = (n, w, h, sat, l, ragged = 0) => (g, s, R) => {
  const half = v => 0.47 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.86)), 0.55);
  g.fillStyle = hsl(h, sat, (l[0] + l[1]) / 2, 0.13); g.beginPath(); g.moveTo(s / 2, s); for (let i = 0; i <= 20; i++) g.lineTo(s * (0.5 + half(i / 20) * 0.9), s * (0.93 - i / 20 * 0.92)); for (let i = 20; i >= 0; i--) g.lineTo(s * (0.5 - half(i / 20) * 0.9), s * (0.93 - i / 20 * 0.92)); g.fill();
  for (let i = 0; i < n; i++) for (const d of [-1, 1]) {
    if (R() < ragged) continue; const v = 0.05 + (i + R() * 0.6) / n * 0.88, y = s * (1 - v), L = s * half(v) * (0.88 + R() * 0.16), up = s * (0.09 + R() * 0.035) * (1 - v * 0.35), ll = lerp(l[0], l[1], R()), k = w * s * (0.8 + R() * 0.4);
    g.fillStyle = hsl(h + (R() - 0.5) * 10, sat, ll); g.beginPath(); g.moveTo(s / 2, y + k * 0.7); g.quadraticCurveTo(s / 2 + d * L * 0.5, y - up * 0.35 + k * 0.4, s / 2 + d * L, y - up); g.quadraticCurveTo(s / 2 + d * L * 0.5, y - up * 0.6 - k * 0.5, s / 2, y - k * 0.7); g.fill();
  }
  const r = g.createLinearGradient(0, s, 0, 0); r.addColorStop(0, hsl(42, 34, 48)); r.addColorStop(0.5, hsl(h - 16, 34, 48)); r.addColorStop(1, hsl(h, sat, l[1])); g.fillStyle = r; g.beginPath(); g.moveTo(s * 0.455, s); g.lineTo(s * 0.49, s * 0.04); g.lineTo(s * 0.51, s * 0.04); g.lineTo(s * 0.545, s); g.fill();
};
const leaves = () => leafMat('leaf-palm', 1024, 2, [frond(48, 0.0078, 78, 22, [31, 51]), frond(44, 0.0085, 72, 22, [33, 54]), frond(38, 0.009, 38, 34, [38, 58], 0.22), frond(30, 0.016, 75, 22, [31, 51])]);
const bark = () => mat('bark-palm', { vertexColors: true, roughness: 0.95, map: canvasTex('bark-palm', 256, (g, s, R) => {
  g.fillStyle = '#5b4a38'; g.fillRect(0, 0, s, s); const n = 4, c = s / n;                               // overlapping cut leaf bases
  for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * c, y = j * c / 2, l = 48 + ((i + n) % n * 7 + ((j + n * 2) % (n * 2)) * 5) % 13; const d = g.createLinearGradient(0, y, 0, y + c); d.addColorStop(0, hsl(33, 22, l + 16)); d.addColorStop(0.5, hsl(32, 24, l)); d.addColorStop(1, hsl(30, 26, l - 24)); g.fillStyle = d; g.beginPath(); g.moveTo(x + c * 0.06, y); g.lineTo(x + c * 0.94, y); g.lineTo(x + c * 0.62, y + c * 0.86); g.lineTo(x + c * 0.38, y + c * 0.86); g.fill(); }
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(40,30,20,${R() * 0.35})`; const x = R() * s, y = R() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + 6 + R() * 14); g.stroke(); }
}) });

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const R = rng(seed * 173 + 11), G = new THREE.Group(), small = variant === 'small', T = small ? 4.2 : 19.5, L = small ? 6.4 : 10.6, r0 = small ? 0.62 : 0.72, lean = (R() - 0.5) * (small ? 0.3 : 1.6), la = R() * 6.28;
  const axis = y => { const k = lean * (y / T) ** 2; return V(Math.cos(la) * k, y, Math.sin(la) * k); }, rad = y => r0 * (0.86 + 0.32 * Math.exp(-y * 1.1) + 0.24 * Math.exp((y - T) * 0.7));
  const pts = [], m = lod ? 2 : 8; for (let i = 0; i <= m; i++) { const y = i / m * T, a = axis(y), r = rad(y); pts.push({ p: [a.x, i ? y : -0.2, a.z], r: [r, r] }); }
  const tg = loft(pts, { steps: lod ? 3 : 22, radial: lod ? 5 : 12, cap: false }), uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * T / 2.2);
  const tcol = y => C('#8d7b68').lerp(C('#e6d6bd'), Math.min(1, 0.25 + y / T)); part(G, paint(tg, p => tcol(p.y).multiplyScalar(lod ? 1.25 : 1)), bark());
  const cards = new Cards(2), top = axis(T);
  if (!lod) { // stubs of cut fronds: a rough outline all the way up
    const st = new Cards(1), n = small ? 70 : 230;
    for (let i = 0; i < n; i++) { const y = 0.5 + i / n * (T - 0.3), a = i * 2.39996, c = axis(y), r = rad(y), k = 0.5 + 0.5 * (y / T) ** 3, o = V(Math.cos(a), 0, Math.sin(a)), s = V(-o.z, 0, o.x), t = tcol(y).multiplyScalar(0.62 + R() * 0.45), w = 0.2, P = c.clone().addScaledVector(o, r * 0.93), tip = P.clone().addScaledVector(o, 0.26 * (0.6 + k)).add(V(0, 0.5, 0));
      st.patch(0, 2, 1, (u, v) => v ? tip.clone().addScaledVector(s, (0.5 - u) * w * 0.9) : P.clone().addScaledVector(s, (0.5 - u) * w * 2).addScaledVector(o, u === 0.5 ? 0.14 : 0), (p, u) => o.clone().addScaledVector(s, (0.5 - u) * 1.4).add(V(0, -0.1, 0)), (p, u, v) => t.clone().multiplyScalar(v ? 1.2 : 0.6), { both: false }); }
    part(G, st.geo(), mat('matte', { vertexColors: true }));
  }
  // fronds: golden-angle spiral, young upright ones in the middle, old ones drooping, dry ones hanging
  const live = lod ? 30 : small ? 40 : 50, dry = lod ? 3 : small ? 5 : 12, seg = lod ? 2 : 7;
  for (let i = 0; i < live + dry; i++) {
    const old = i >= live, t = old ? 1 : i / (live - 1), a = i * 2.39996 + (R() - 0.5) * 0.3, el = old ? -0.75 - R() * 0.35 : lerp(1.42, small ? 0.12 : -0.3, Math.pow(t, 0.85)) + (R() - 0.5) * 0.16, len = L * (old ? 0.72 : lerp(0.72, 1.04, Math.min(1, t * 2))) * (0.9 + R() * 0.16), droop = old ? 0.55 : lerp(0.75, 1.15, t) * (0.85 + R() * 0.3), W = (old ? 2.1 : 3.1) * (small ? 0.72 : 1) * (lod ? 1.32 : 1);
    const dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-dir.z, 0, dir.x), roll = (R() - 0.5) * 0.7, base = top.clone().add(V(0, old ? -0.7 - R() * 0.8 : lerp(0.35, -0.35, t), 0)).addScaledVector(dir, r0 * 0.6);
    // spine: starts at angle el and bends down along its length
    const spine = [], tan = []; { let p = base.clone(); const K = 16; for (let k = 0; k <= K; k++) { const e = Math.max(-1.5, el - droop * (k / K) ** 1.5), d = V(dir.x * Math.cos(e), Math.sin(e), dir.z * Math.cos(e)); spine.push(p.clone()); tan.push(d); p.addScaledVector(d, len / K); } }
    const at = v => { const f = v * 16, k = Math.min(15, Math.floor(f)); return spine[k].clone().lerp(spine[k + 1], f - k); }, tn = v => tan[Math.round(v * 16)];
    const tint = old ? C('#fff').multiplyScalar(0.72 + R() * 0.3) : C('#fff').lerp(C('#e8d9a0'), Math.max(0, t - 0.8) * 2.4).multiplyScalar(lerp(1.08, 0.74, t) * (0.9 + R() * 0.2)), cell = old ? 2 : lod ? 3 : R() < 0.5 ? 0 : 1;
    // two V-folded blades: leaflets stand up on both sides of the rib, and hang a little
    for (const [fold, wide] of lod ? [[old || t < 0.4 ? 0 : 0.5, 1]] : old ? [[-0.6, 1]] : [[0.62, 1], [-0.2, 0.96]]) cards.patch(cell, lod && (old || t < 0.4) ? 1 : 2, seg, (u, v) => {
      const x = (u - 0.5) * 2, n = V().crossVectors(tn(v), side).negate(), s = side.clone().multiplyScalar(Math.cos(roll * v)).addScaledVector(n, Math.sin(roll * v)); return at(v).addScaledVector(s, x * W / 2 * wide * Math.cos(fold)).addScaledVector(n, Math.abs(x) * W / 2 * wide * Math.sin(fold)); },
    p => p.clone().sub(top).normalize().multiplyScalar(0.8).add(V(0, 0.75, 0)), (p, u, v) => tint.clone().multiplyScalar(lerp(0.5, 1.05, Math.min(1, v * 2.2))));
  }
  part(G, cards.geo(), leaves());
  return finish(G, 'palm');
}
