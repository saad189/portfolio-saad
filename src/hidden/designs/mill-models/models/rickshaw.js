// Three-wheel loader rickshaw: motorbike front with a canopy, steel cargo bed behind.
import * as THREE from 'three';
import { rng, matte, part, finish, loft } from './kit.js';
import { C, ART, art, atlas, artPlane, gloss, clear, lin, grid, patch, box, rod, pipe, cylX, cylZ, ball, lathe, roundLamp, plate, spokeWheel, putWheel, guard, damper, sack, weather, centre } from './_wheels.js';

export const variants = ['empty', 'loaded'];
const PAINT = [0x1a56a8, 0xb3181d, 0x14703f];

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const hi = !lod, g = new THREE.Group(), gl = gloss(), rnd = rng(seed * 17), base = PAINT[(seed - 1) % 3], YE = 0xefb428, H = 0xc3c8cb, R = 0.95, FZ = -4.15, RZ = 3.0, WR = 0.98;
  // ---------- front end
  const fw = spokeWheel({ R, W: 0.36, hi, spokes: 16 }); fw.position.set(0, R, FZ); g.add(fw);
  for (const s of [-1, 1]) { rod(g, [s * 0.28, R, FZ], [s * 0.28, 1.9, FZ + 0.33], 0.09, H, { m: gl, n: hi ? 8 : 4 }); rod(g, [s * 0.28, 1.8, FZ + 0.29], [s * 0.28, 2.85, FZ + 0.68], 0.1, C.dark, { m: gl, n: hi ? 8 : 4 }); }
  guard(g, { y: R, z: FZ, r: 1.13, a0: 0.4, a1: 2.6, w: 0.56, d: 0.12, color: base, k: hi ? 12 : 5 });
  lathe(g, [[0.29, -0.05], [0.27, 0.12], [0.16, 0.32], [0.02, 0.38]], C.dark, { m: gl, n: hi ? 14 : 6, at: [0, 2.68, FZ + 0.12], rot: [Math.PI / 2, 0, 0] }); roundLamp(g, [0, 2.68, FZ + 0.07], 0.26, { n: hi ? 14 : 6 });
  pipe(g, [[-1.2, 3.12, FZ + 1.2], [-0.8, 3.25, FZ + 0.95], [-0.3, 3.05, FZ + 0.72], [0.3, 3.05, FZ + 0.72], [0.8, 3.25, FZ + 0.95], [1.2, 3.12, FZ + 1.2]], 0.05, H, { m: gl, n: hi ? 6 : 3, k: hi ? 20 : 5 });
  // tank, saddle bench, engine, frame
  const tank = (t, a) => { const e = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.03)) ** 0.4, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.75 * 0.4 * e, 2.62 - t * 0.08 + s * 0.31 * e * (1 - 0.2 * t), -3.35 + t * 1.55]; }, tA = { about: [0, 2.6, -2.6] };
  part(g, grid(tank, lin(0, 1, hi ? 12 : 4), lin(0, Math.PI * 2, hi ? 16 : 8), tA), gl, { color: base });
  part(g, loft([{ p: [0, 2.5, -1.95], r: [0.3, 0.05] }, { p: [0, 2.52, -1.75], r: [0.55, 0.15] }, { p: [0, 2.52, -1.0], r: [0.8, 0.17] }, { p: [0, 2.5, -0.72], r: [0.78, 0.05] }], { steps: hi ? 10 : 4, radial: hi ? 14 : 6 }), gl, { color: 0x1c1c1e });
  box(g, 0.62, 0.75, 1.15, [0, 1.3, -2.25], 0xa4a9ab, { m: gl, b: 0.14 }); rod(g, [0, 1.55, -2.55], [0, 2.2, -2.85], 0.27, 0x8f9496, { m: gl, n: hi ? 12 : 6 });
  box(g, 1.1, 0.85, 1.15, [0, 1.92, -1.2], base, { m: gl, b: hi ? 0.08 : 0 });
  for (const s of [-1, 1]) { rod(g, [0, 2.7, FZ + 0.8], [s * 0.45, 1.05, -2.9], 0.07, C.dark, { m: gl, n: hi ? 6 : 3 }); box(g, 0.14, 0.24, 8.0, [s * 0.75, 1.62, 1.35], C.chassis, { b: 0 }); box(g, 0.85, 0.08, 1.9, [s * 1.25, 1.16, -2.0], 0x43474a, { m: gl, b: 0 }); }
  // ---------- canopy and windscreen
  const roof = (x, z) => [x * 1.95, 5.72 + 0.26 * (1 - x * x) - 0.1 * (hi ? Math.sin(z * Math.PI * 3) ** 2 : 0) * (1 - x ** 4), -4.05 + z * 3.55], rA = { about: [0, 3, -2.2] };
  part(g, grid(roof, lin(-1, 1, hi ? 10 : 4), lin(0, 1, hi ? 12 : 1), rA), gl, { color: base }); part(g, grid((x, z) => { const p = roof(x, z); return [p[0] * 0.99, p[1] - 0.05, p[2]]; }, lin(-1, 1, hi ? 6 : 4), [0, 1], { ...rA, flip: true }), matte(), { color: 0x3b3b3a });
  for (const s of [-1, 1]) { part(g, grid((z, v) => { const p = roof(s, z); return [p[0] + s * 0.01, p[1] - v * (0.3 + (hi ? 0.07 * Math.abs(Math.sin(z * Math.PI * 7)) : 0)), p[2]]; }, lin(0, 1, hi ? 28 : 1), [0, 1], rA), gl, { color: YE }); }
  const val = (x, v) => { const p = roof(x, 0); return [p[0], p[1] - v * 0.34, p[2] - 0.01]; }; part(g, grid(val, lin(-1, 1, hi ? 10 : 4), [0, 1], rA), gl, { color: YE });
  for (const s of [-1, 1]) { rod(g, [s * 1.5, 1.6, -3.35], [s * 1.88, 5.7, -4.0], 0.06, C.dark, { m: gl, n: hi ? 6 : 3 }); rod(g, [s * 1.88, 1.9, -0.72], [s * 1.88, 5.7, -0.6], 0.06, C.dark, { m: gl, n: hi ? 6 : 3 }); }
  const ws = (x, v) => [x * (1.5 + 0.36 * v), 3.3 + v * 2.15, -3.63 - v * 0.34 - 0.12 * (1 - x * x)]; part(g, grid(ws, lin(-1, 1, hi ? 8 : 2), [0, 1], rA), clear()); part(g, grid(ws, lin(-1, 1, hi ? 8 : 2), [0, 1], { ...rA, flip: true }), clear());
  // front apron below the glass, two leg shields
  for (const s of [-1, 1]) { const ap = (u, v) => [s * (0.42 + u * (1.08 + 0.02 * v) + 0), 1.2 + v * 2.1, -3.42 - v * 0.2 - 0.18 * Math.sin((1 - u) * Math.PI / 2)]; part(g, grid(ap, lin(0, 1, hi ? 5 : 1), lin(0, 1, hi ? 3 : 1), rA), gl, { color: base }); part(g, grid(ap, lin(0, 1, hi ? 5 : 1), [0, 1], { ...rA, flip: true }), gl, { color: 0x2c2f31 }); if (hi) part(g, atlas(grid((u, v) => { const p = ap(u * 0.8 + 0.1, 0.2 + v * 0.62); return [p[0], p[1], p[2] - 0.025]; }, lin(0, 1, 4), [0, 1], rA), ART.door), art()); }
  // ---------- cargo bed
  const z0 = -0.5, z1 = 5.55, L = z1 - z0, zm = (z0 + z1) / 2, F = 2.2, BH = 1.35, X = 2.12;
  box(g, X * 2, 0.12, L, [0, F - 0.06, zm], 0x6d7377, { m: gl, b: 0 });
  for (const s of [-1, 1]) { const ry = [0, s * Math.PI / 2, 0]; box(g, 0.08, BH, L, [s * X, F + BH / 2, zm], base, { m: gl, b: 0 }); artPlane(g, 'vine', L - 0.1, 0.4, [s * (X + 0.047), F + BH - 0.3, zm], ry, { part: 0.62 }); artPlane(g, 'chevron', L - 0.1, 0.28, [s * (X + 0.047), F + 0.2, zm], ry, { part: 0.85 }); box(g, 0.17, 0.12, L + 0.1, [s * X, F + BH, zm], YE, { m: gl, b: 0 }); putWheel(g, [s * 1.62, WR, RZ], { R: WR, W: 0.52, rim: 0.56, hi, n: 20, grooves: false, color: 0xc9cdcf }); }
  for (const z of [z0, z1]) { box(g, X * 2, BH, 0.08, [0, F + BH / 2, z], base, { m: gl, b: 0 }); box(g, X * 2 + 0.16, 0.12, 0.17, [0, F + BH, z], YE, { m: gl, b: 0 }); }
  artPlane(g, 'tail', X * 2 - 0.3, BH - 0.2, [0, F + BH / 2 - 0.02, z1 + 0.05], [0, 0, 0]);
  if (hi) {
    const sk = (a, b, r = 0.035, c = C.dark) => rod(g, a, b, r, c, { m: gl, n: 5 });
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 6; i++) box(g, 0.11, BH, 0.1, [s * (X + 0.05), F + BH / 2, z0 + 0.05 + i * (L - 0.1) / 6], YE, { m: gl, b: 0 }); for (const z of [0.2, 1.6, 4.4, 5.3]) box(g, 0.09, 0.2, 0.14, [s * (X + 0.1), F + BH - 0.06, z], H, { m: gl, b: 0 });
      sk([s * 1.02, 3.2, FZ + 1.08], [s * 1.26, 3.09, FZ + 1.26], 0.07, C.black); sk([s * 0.7, 3.24, FZ + 0.8], [s * 1.12, 3.16, FZ + 1.0], 0.022, H);
      sk([s * 1.75, 4.1, -3.72], [s * 2.2, 4.2, -3.9], 0.03); ball(g, 0.2, [s * 2.25, 4.25, -3.9], C.dark, { m: gl, n: 12, scale: [0.85, 1.15, 0.35] }); part(g, new THREE.CircleGeometry(0.165, 12), gl, { at: [s * 2.25, 4.25, -3.825], scale: [0.85, 1.15, 1], color: 0x8fa3ad });
      roundLamp(g, [s * 1.05, 3.05, -3.78], 0.11, { lens: C.amber, n: 8 }); roundLamp(g, [s * 1.75, F - 0.28, z1 + 0.04], 0.14, { lens: C.red, dir: 1, n: 8 }); roundLamp(g, [s * 1.4, F - 0.28, z1 + 0.04], 0.1, { lens: C.amber, dir: 1, n: 8 });
      box(g, 0.22, 0.08, 2.6, [s * 1.05, 1.3, RZ], C.iron, { b: 0 }); box(g, 0.22, 0.07, 1.8, [s * 1.05, 1.22, RZ], C.chassis, { b: 0 }); box(g, 0.12, 0.35, 0.12, [s * 1.05, 1.48, RZ - 1.2], C.chassis, { b: 0 }); box(g, 0.12, 0.35, 0.12, [s * 1.05, 1.48, RZ + 1.2], C.chassis, { b: 0 });
      box(g, 0.6, 0.62, 0.03, [s * 1.62, 1.45, RZ + 1.35], C.dark, { b: 0 }); sk([s * 1.88, 3.35, -0.66], [s * 0.7, 2.4, -0.7], 0.04); for (const z of [-3.95, -0.62]) sk([s * 1.9, 5.7, z], [0, 5.92, z], 0.04);
      damper(g, [s * 0.36, 1.0, FZ + 0.12], [s * 0.36, 2.05, FZ + 0.5], 0.1, { color: 0xb02020, coils: 5 }); sk([s * 0.28, 0.98, FZ], [s * 0.4, 0.98, FZ + 0.06], 0.06, H);
    }
    // glass frame, wiper, dial, cooling fins, exhaust, axle
    for (const v of [0, 0.5, 1]) for (let i = 0; i < 6; i++) if (v !== 0.5) sk(ws(i / 3 - 1, v), ws((i + 1) / 3 - 1, v), 0.04); for (const s of [-1, 1]) sk(ws(s, 0), ws(s, 1), 0.04); sk([0.1, 3.42, -3.83], [0.8, 4.2, -3.93], 0.022, C.black);
    for (let i = 0; i < 5; i++) box(g, 0.66, 0.035, 0.6, [0, 1.72 + i * 0.1, -2.64 - i * 0.046], 0xa9aeb0, { m: gl, b: 0, rot: [0.43, 0, 0] }); for (const s of [-1, 1]) lathe(g, [[0.32, 0], [0.3, 0.09], [0, 0.12]], 0xb9bec0, { m: gl, n: 10, at: [s * 0.3, 1.2, -2.0], rot: [0, 0, -s * Math.PI / 2] });
    pipe(g, [[0.2, 1.9, -3.05], [0.42, 1.3, -3.2], [0.55, 0.95, -2.7], [0.6, 0.95, -1.4], [0.75, 1.05, 0.2]], 0.06, 0x8c7a66, { m: gl, n: 6, k: 16 }); cylZ(g, 0.13, 1.6, [0.78, 1.08, 0.9], 0x5a5552, { m: gl, n: 10 });
    lathe(g, [[0.16, 0], [0.16, 0.1], [0, 0.11]], C.black, { m: gl, n: 10, at: [0, 3.02, FZ + 0.5], rot: [0.35, 0, 0] }); part(g, new THREE.CircleGeometry(0.13, 10), gl, { at: [0, 3.13, FZ + 0.54], rot: [-Math.PI / 2 + 0.35, 0, 0], color: 0xe5e1d6 });
    cylX(g, 0.12, 2.8, [0, WR, RZ], C.chassis, { n: 8 }); ball(g, 0.34, [0, WR, RZ], C.chassis, { n: 8 }); rod(g, [0, 1.15, -1.6], [0, WR, RZ], 0.07, C.iron, { n: 6 });
    for (const a of [-0.13, 0.13]) { const o = patch((t, d) => tank(t, d), lin(0.14, 0.82, 6), [a - 0.05, a + 0.05], { ...tA, off: 0.006, edge: false }); part(g, o, gl, { color: YE }); part(g, o.clone(), gl, { scale: [-1, 1, 1] }); }
    plate(g, [0, 2.2, FZ - 0.28], { w: 0.75, h: 0.27 }); plate(g, [0, F - 0.3, z1 + 0.06], { back: true, w: 0.95 }); for (let i = 0; i < 7; i++) box(g, 0.06, 0.03, L - 0.2, [(i - 3) * 0.58, F + 0.015, zm], 0x858b8e, { m: gl, b: 0 });
    for (const s of [-1, 1]) { box(g, 0.1, 0.4, 0.05, [s * 0.95, F + 0.12, z1 + 0.09], H, { m: gl, b: 0 }); } box(g, X * 2, 0.16, 0.12, [0, F - 0.22, z0 + 0.1], C.chassis, { b: 0 });
  }
  if (variant === 'loaded') { // sacks, two across, roped
    const col = () => [0xb8955f, 0xc9c1ab, 0xc3a26c, 0xbfb69e][rnd() * 4 | 0];
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { if (k < (hi ? 1 : 2)) continue; part(g, sack(2.0, 1.95, 0.86, i + j + k, hi ? 5 : 2, hi ? 8 : 4), matte(), { at: [(i - 0.5) * (1.98 - k * 0.06) + (rnd() - 0.5) * 0.08, F + 0.42 + k * 0.66, z0 + 1.03 + j * 1.98 + (rnd() - 0.5) * 0.1], rot: [(rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.12, 0], color: col() }); }
    if (hi) { part(g, sack(2.0, 1.95, 0.8, 9, 5, 8), matte(), { at: [0.05, F + 2.38, 2.2], rot: [0, 0.12, 0], color: 0xc3a26c }); part(g, sack(2.0, 1.95, 0.8, 7, 5, 8), matte(), { at: [-0.1, F + 2.38, 4.1], rot: [0, -0.1, 0], color: 0xc9c1ab }); for (const z of [2.3, 4.2]) { const q = [[2.22, F + 1.25], [2.0, F + 1.62], [1.94, F + 1.9], [1.5, F + 2.2], [1.02, F + 2.42], [0.75, F + 2.72], [0, F + 2.81]]; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) rod(g, [s * q[i][0], q[i][1], z], [s * q[i + 1][0], q[i + 1][1], z], 0.035, 0x2a6b9c, { m: gl, n: 4 }); } }
    else for (const j of [2.2, 4.1]) part(g, sack(2.0, 1.95, 0.8, 1, 2, 4), matte(), { at: [0, F + 2.38, j], color: 0xc3a26c });
  }
  return centre(weather(finish(g, 'rickshaw'), { h: 2.0, k: 0.55, top: 0.08 }));
}
