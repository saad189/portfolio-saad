// Fuel tanker: cab-over tractor unit on a rigid three-axle chassis with an elliptical tank.
import * as THREE from 'three';
import { matte, part, finish } from './kit.js';
import { C, ART, art, atlas, artPlane, gloss, glass, lin, seg, mix, grid, patch, seam, shell, glasshouse, both, box, rod, pipe, cylX, cylZ, ball, lathe, roundLamp, plate, putWheel, guard, weather, centre } from './_wheels.js';

export const variants = ['cream and red', 'cream and green'];

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const hi = !lod, g = new THREE.Group(), gl = gloss(), BAND = variant === variants[1] ? 0x13693d : 0xb5191f, CREAM = 0xe9e2cd, H = 0xc6cbce, YE = 0xefb428, RW = 1.7, FZ = -12.7, RZ = [7.9, 11.75];
  // ---------- cab
  const B = shell({ zf: -15.85, zr: -10.15, W: 3.72, ef: 0.75, er: 0.3, nf: 3.6, nr: 5, sill: 2.05, crown: 0.05, r: 0.12, wheels: [{ z: FZ, y: RW, R: 2.02 }], flare: 0.12, T: () => 5.95, side: y => 1 - 0.02 * ((y - 4.6) / 2) ** 2, leanF: y => 0.05 * (y - 4) ** 2 }), { P, S, uz, about } = B, A = { about };
  const K = glasshouse({ y0: 5.86, y1: 8.75, belt: { z0: -15.72, z1: -10.2, w: 3.66 }, roof: { z0: -15.1, z1: -10.3, w: 3.42 }, n: 9, crown: 0.24, bulge: 0.012 });
  part(g, B.geo(hi, 5, hi ? [0, 0.35, 0.47, 0.6, 0.72, 0.86, 1] : undefined), gl, { color: BAND }); part(g, B.under(hi), matte(), { color: C.black });
  part(g, K.glass(hi), glass()); part(g, K.roof(hi, 0.86, 20), gl, { color: CREAM });
  both(g, K.pillar(-1.02, -0.62, 0, 0.9, hi), gl, CREAM); both(g, K.pillar(0.03, 0.98, 0, 0.9, hi), gl, CREAM); part(g, K.pillar(0.98, Math.PI - 0.98, 0, 0.9, false), gl, { color: CREAM });
  part(g, patch(P, lin(-1.42, -0.58, hi ? 10 : 2), [3.55, 4.95], { ...A, off: 0.02, edge: hi }), matte(), { color: 0x1a1b1c });
  box(g, 7.7, 0.95, 0.5, [0, 1.95, -15.95], BAND, { m: gl, b: hi ? 0.12 : 0 });
  // ---------- tank
  const z0 = -9.75, z1 = 15.5, cy = 6.45, rx = 3.86, ry = 2.42, zm = (z0 + z1) / 2, TA = { about: [0, cy, zm] };
  const T = (a, z, e = 1) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.88 * rx * e, cy + Math.sign(s) * Math.abs(s) ** 0.88 * ry * e, z]; };
  // a pair of rows at each colour change keeps the stripes sharp
  const col = p => { const y = (p.y - cy) / Math.hypot(ry, 0); return y < -0.56 ? BAND : y < -0.48 ? YE : CREAM; }, cut = [0.56, 0.48].flatMap(q => [-0.002, 0.002].flatMap(e => { const a = Math.asin(q ** (1 / 0.88)) + e; return [-a, Math.PI + a]; }));
  const an = [...lin(-Math.PI / 2, Math.PI * 1.5, hi ? 20 : 10), ...(hi ? cut : [])].sort((a, b) => a - b);
  part(g, grid((z, a) => T(a, z), hi ? lin(z0, z1, 3) : [z0, z1], an, TA), gl, { color: col });
  for (const [z, d] of [[z0, -1], [z1, 1]]) part(g, grid((k, a) => T(a, z + d * 0.55 * Math.sin(k * Math.PI / 2), Math.max(1e-4, Math.cos(k * Math.PI / 2) ** 0.6)), hi ? [0, 0.35, 0.75, 1] : [0, 0.6, 1], an, TA), gl, { color: CREAM });
  // ---------- chassis, wheels
  for (const s of [-1, 1]) {
    box(g, 0.3, 0.62, 28.5, [s * 1.45, 3.35, 0.9], C.chassis, { b: 0 }); putWheel(g, [s * 3.18, RW, FZ], { R: RW, W: 0.86, rim: 0.6, style: 'truck', hi, n: 20, color: H });
    for (const z of RZ) { putWheel(g, [s * (hi ? 3.34 : 2.85), RW, z], { R: RW, W: hi ? 0.84 : 1.8, rim: 0.6, style: 'truck', hi, n: 20, grooves: false, color: H }); if (hi) putWheel(g, [s * 2.38, RW, z], { R: RW, W: 0.84, rim: 0.6, plain: true, n: 10 }); }
    if (hi) for (const z of RZ) guard(g, { x: s * 2.85, y: RW, z, r: 1.98, a0: z === RZ[0] ? 0.35 : 0.85, a1: z === RZ[0] ? 2.3 : 2.8, w: 1.95, d: 0.12, color: C.dark, m: matte(), k: 5, sq: 2.6 });
  }
  box(g, 1.5, 0.12, 23.6, [0, cy + ry + 0.1, zm], 0x8d9396, { m: gl, b: 0 });
  for (const z of [-4.5, 2.8, 10.2]) { rod(g, [0, cy + ry, z], [0, cy + ry + 0.42, z], 0.68, CREAM, { m: gl, n: hi ? 16 : 8 }); if (hi) { rod(g, [0, cy + ry + 0.42, z], [0, cy + ry + 0.52, z], 0.76, H, { m: gl, n: 16, r2: 0.6 }); rod(g, [-0.3, cy + ry + 0.6, z], [0.3, cy + ry + 0.6, z], 0.045, C.dark, { n: 5 }); for (const q of [-0.3, 0.3]) rod(g, [q, cy + ry + 0.5, z], [q, cy + ry + 0.62, z], 0.045, C.dark, { n: 4 }); } }
  // saddles between tank and frame
  for (const z of [-8.4, -2, 4.4, 10, 14]) box(g, 3.4, 0.7, 0.4, [0, 3.85, z], C.chassis, { b: 0 });
  // decoration: painted band along the widest line, roundel on the rear
  for (const s of [-1, 1]) { const f = (z, v) => { const p = T(-0.2 + v * 0.4, z); return [s * (p[0] + 0.06), p[1], z]; }, o = grid(f, lin(z0 + 0.3, z1 - 0.3, 1), hi ? [0, 0.5, 1] : [0, 1], TA); part(g, atlas(o, ART.vine), art()); }
  if (hi) {
    const st = (a, b, r = 0.04, c = H, n = 4) => rod(g, a, b, r, c, { m: gl, n });
    // tank hoops with a slight rib
    for (const z of [z0 + 0.1, -5.6, -1.4, 6.5, z1 - 0.1]) part(g, grid((k, a) => T(a, z + k * 0.1, 1.008), [-1, 1], an, TA), gl, { color: z === z0 + 0.1 || z === z1 - 0.1 ? BAND : H });
    part(g, atlas(new THREE.CircleGeometry(1.35, 24), [1604, 68, 376, 376]), art(), { at: [0, cy + 0.1, z1 + 0.575] });
    for (const s of [-1, 1]) { const o = box(g, 0.85, 0.85, 0.04, [s * 2.4, cy + 0.3, z1 + 0.5], 0xe8701a, { m: gl, b: 0 }); o.rotation.z = Math.PI / 4; const q = box(g, 0.66, 0.66, 0.05, [s * 2.4, cy + 0.3, z1 + 0.505], 0xf4ede0, { m: gl, b: 0 }); q.rotation.z = Math.PI / 4; const c = lathe(g, [[0, -0.18], [0.13, -0.1], [0.12, 0.05], [0, 0.24]], 0xc9381c, { m: gl, n: 6, at: [s * 2.4, cy + 0.28, z1 + 0.53] }); c.scale.z = 0.2; }
    // walkway rails
    for (const s of [-1, 1]) { for (const z of [-9, -3, 3, 9, 14.2]) st([s * 0.75, cy + ry + 0.1, z], [s * 0.75, cy + ry + 0.95, z], 0.035); st([s * 0.75, cy + ry + 0.95, -9], [s * 0.75, cy + ry + 0.95, 14.2], 0.04); st([s * 0.75, cy + ry + 0.55, -9], [s * 0.75, cy + ry + 0.55, 14.2], 0.028); }
    // rear ladder
    for (const x of [-0.55 + 1.75, 0.55 + 1.75]) { pipe(g, [[x, 2.6, z1 + 0.85], [x, 7.6, z1 + 0.85], [x * 0.98, cy + ry + 0.25, z1 + 0.6], [x * 0.96, cy + ry + 0.42, z1 - 0.5]], 0.05, H, { m: gl, n: 4, k: 8 }); } for (let i = 0; i < 8; i++) st([1.2, 2.95 + i * 0.68, z1 + 0.85], [2.3, 2.95 + i * 0.68, z1 + 0.85], 0.045); for (const y of [4.6, 7.2]) for (const x of [1.2, 2.3]) st([x, y, z1 + 0.85], [x, y, z1 + 0.2], 0.035);
    // hoses in their trays, valve box, side guards
    for (const s of [-1, 1]) {
      cylZ(g, 0.3, 11.5, [s * 3.3, 3.62, -0.2], 0x7d8487, { m: gl, n: 10 }); for (const z of [-5.9, 5.5]) cylZ(g, 0.33, 0.14, [s * 3.3, 3.62, z], YE, { m: gl, n: 8 }); for (const z of [-4, -0.2, 3.6]) box(g, 0.7, 0.1, 0.14, [s * 3.1, 3.28, z], C.chassis);
      for (const y of [1.75, 2.35]) box(g, 0.08, 0.2, 9.2, [s * 3.7, y, -1.2], H, { m: gl, b: 0 }); for (const z of [-5.4, -1.2, 3.0]) box(g, 0.1, 1.6, 0.14, [s * 3.62, 2.35, z], C.chassis, { b: 0 });
    }
    box(g, 1.2, 1.1, 2.4, [2.75, 2.65, 4.2 - 0.6], BAND, { m: gl }); for (let i = 0; i < 3; i++) { cylX(g, 0.17, 0.3, [3.45, 2.45, 2.9 + i * 0.7], H, { m: gl, n: 8 }); cylX(g, 0.2, 0.08, [3.6, 2.45, 2.9 + i * 0.7], 0x8c7a3a, { m: gl, n: 8 }); rod(g, [3.45, 2.6, 2.9 + i * 0.7], [3.45, 2.95, 2.9 + i * 0.7], 0.03, C.red, { m: gl, n: 4 }); }
    pipe(g, [[-3.45, 2.6, 5.3], [-3.62, 2.2, 4.4], [-3.6, 1.35, 2.2], [-3.6, 1.2, 0], [-3.6, 1.4, -2.4], [-3.62, 2.3, -4.2], [-3.4, 3.2, -5.0]], 0.13, 0x1c1c1d, { n: 5, k: 16 }); pipe(g, [[-3.3, 2.7, 5.2], [-3.4, 2.2, 3.8], [-3.4, 1.7, 0], [-3.4, 2.2, -3.6], [-3.2, 3.2, -4.8]], 0.13, 0x7a3b22, { n: 5, k: 12 }); cylZ(g, 0.65, 2.8, [2.7, 2.65, -4.6], 0x9aa0a3, { m: gl, n: 14 });
    // cab: grille bars, lamps, seams, wipers, mirrors, steps, visor
    for (const y of [3.75, 4.0, 4.25, 4.5, 4.75]) part(g, patch(P, lin(-1.4, -0.6, 8), [y - 0.04, y + 0.04], { ...A, off: 0.05, edge: false }), gl, { color: H }); part(g, atlas(patch(P, lin(-1.42, -0.58, 8), [5.1, 5.55], { ...A, off: 0.02, edge: false }), ART.vine, { part: 0.35 }), art());
    for (const s of [-1, 1]) { for (const x of [2.5, 3.12]) roundLamp(g, [s * x, 1.98, -16.2], 0.23, { n: 10 }); box(g, 1.35, 0.55, 0.06, [s * 2.8, 1.98, -16.2], C.dark, { m: gl, b: 0 }); } both(g, patch(P, lin(-0.45, -0.2, 3), [3.95, 4.3], { ...A, off: 0.03 }), gl, C.amber);
    const wall = p => both(g, seam(P, p, { ...A, w: 0.05, off: 0.015 }), matte(), C.black); wall(seg([uz(-14.85), 5.8], [uz(-14.85), 3.3], 5)); wall(seg([uz(-10.75), 5.8], [uz(-10.75), 2.3], 5));
    part(g, patch(K.G, lin(0, Math.PI * 2, 32), [0, 0.05], { about: K.about, off: 0.025, edge: false }), matte(), { color: C.black });
    const wn = (s, y0, y1) => patch(P, lin(uz(-14.6), uz(-11.1), 2), [y0, y1], { ...A, off: 0.02, edge: false }); { const o = atlas(wn(1, 4.35, 5.6), ART.wing); part(g, o, art()); part(g, o.clone(), art(), { scale: [-1, 1, 1] }); }
    for (const s of [-1, 1]) {
      box(g, 0.1, 0.1, 0.55, [s * 3.76, 4.15, -11.3], C.dark, { m: gl }); st([s * 3.55, 8.3, -15.0], [s * 4.05, 8.0, -15.6], 0.035, C.dark); st([s * 3.7, 6.1, -15.0], [s * 4.05, 6.4, -15.6], 0.035, C.dark); st([s * 4.05, 6.3, -15.6], [s * 4.05, 8.1, -15.6], 0.035, C.dark); box(g, 0.48, 1.05, 0.14, [s * 4.05, 7.25, -15.62], C.dark, { m: gl }); part(g, new THREE.PlaneGeometry(0.4, 0.92), glass(), { at: [s * 4.05, 7.25, -15.545] });
      st([s * 0.5, 6.0, -15.78], [s * 0.5 + 1.2, 6.95, -15.62], 0.03, C.black, 4); for (const y of [1.0, 1.5]) box(g, 0.5, 0.08, 1.0, [s * 3.45, y, -14.9 - 0.35], H, { m: gl, b: 0 });
      box(g, 1.9, 1.5, 0.05, [s * 2.85, 1.95, 13.95], C.dark, { b: 0 }); roundLamp(g, [s * 3.2, 2.5, 16.02], 0.2, { lens: C.red, dir: 1, n: 8 }); roundLamp(g, [s * 2.65, 2.5, 16.02], 0.17, { lens: C.amber, dir: 1, n: 8 }); for (const z of [FZ, ...RZ]) box(g, 0.3, 0.2, 3.0, [s * 1.6, 2.2, z], C.iron, { b: 0 });
    }
    const vis = (x, v) => [x * 3.5, 8.72 - v * 0.42, -15.05 - v * 0.75 - 0.15 * (1 - x * x)]; part(g, atlas(grid(vis, lin(-1, 1, 8), [1, 0], { about: [0, 6, -13] }), ART.tassel, { part: 0.45 }), art()); part(g, grid(vis, lin(-1, 1, 8), [0, 1], { about: [0, 6, -13], flip: true }), matte(), { color: C.dark });
    for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) ball(g, 0.11, [x, 8.92, -15.05], x ? C.amber : 0x2a9a4a, { m: gl, n: 6 }); artPlane(g, 'chevron', 4.4, 0.5, [0, 1.95, -16.215], [0, Math.PI, 0], { part: 0.4 }); plate(g, [0, 2.75, -15.98], { w: 1.4, h: 0.42 });
    box(g, 7.5, 0.55, 0.35, [0, 2.5, 15.85], BAND, { m: gl, b: 0 }); artPlane(g, 'chevron', 4.4, 0.4, [0, 2.5, 16.035], [0, 0, 0], { part: 0.4 }); plate(g, [0, 3.1, 15.9], { back: true, w: 1.4, h: 0.42 });
    for (const z of [FZ, ...RZ]) { cylX(g, 0.2, 5.2, [0, RW, z], C.chassis, { n: 6 }); if (z > 0) ball(g, 0.6, [0, RW, z], C.chassis, { n: 8 }); } box(g, 2.0, 1.5, 4, [0, 2.9, -12.6], C.chassis, { b: 0 });
  }
  return centre(weather(finish(g, 'tanker'), { h: 3.6, k: 0.6, top: 0.08 }));
}
