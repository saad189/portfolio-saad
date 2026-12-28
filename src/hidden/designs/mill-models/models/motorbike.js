// 70 cc commuter motorbike, parked on its side stand or loaded with two milk cans.
import * as THREE from 'three';
import { matte, part, finish, loft } from './kit.js';
import { C, gloss, metal, glass, lin, grid, patch, box, rod, pipe, cylX, cylZ, ball, lathe, roundLamp, plate, spokeWheel, guard, damper, weather, centre } from './_wheels.js';

export const variants = ['parked', 'with milk cans'];
const PAINT = [0xb3131b, 0x17181a, 0x1d3f8f];

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const hi = !lod, g = new THREE.Group(), bike = new THREE.Group(), milk = variant === 'with milk cans', gl = gloss(), me = metal(), red = PAINT[(seed - 1) % 3], R = 0.93, FZ = -1.98, BZ = 1.98, H = 0xc9cdd0, ALU = 0xaeb3b5; g.add(bike);
  // ---------- steering: turned a little when parked
  const fork = new THREE.Group(); fork.position.set(0, 0, -1.5); fork.rotation.y = milk ? 0.05 : 0.3; bike.add(fork); const f0 = FZ + 1.5;
  const fw = spokeWheel({ R, W: 0.23, hi, m: me }); fw.position.set(0, R, f0); fork.add(fw);
  for (const s of [-1, 1]) { rod(fork, [s * 0.2, R, f0], [s * 0.2, 1.75, f0 + 0.3], 0.075, ALU, { m: me, n: hi ? 8 : 4 }); rod(fork, [s * 0.2, 1.65, f0 + 0.26], [s * 0.2, 2.75, f0 + 0.66], 0.085, red, { m: gl, n: hi ? 8 : 4 }); }
  guard(fork, { y: R, z: f0, r: 1.06, a0: 0.55, a1: 2.55, w: 0.34, d: 0.08, color: hi ? H : 0xb9bdc0, m: me, k: hi ? 12 : 5 });
  const hz = f0 + 0.2; lathe(fork, [[0.02, 0.36], [0.17, 0.3], [0.26, 0.1], [0.28, -0.05]].reverse(), red, { m: gl, n: hi ? 14 : 7, at: [0, 2.62, hz], rot: [Math.PI / 2, 0, 0] });
  roundLamp(fork, [0, 2.62, hz - 0.05], 0.245, { m: gl, ring: H, n: hi ? 14 : 6 });
  const bar = [[-1.12, 3.0, 0.62], [-0.72, 3.12, 0.42], [-0.3, 2.98, 0.24], [0, 2.93, 0.22], [0.3, 2.98, 0.24], [0.72, 3.12, 0.42], [1.12, 3.0, 0.62]]; pipe(fork, bar, 0.045, H, { m: me, n: hi ? 6 : 3, k: hi ? 22 : 6 }); if (!hi) rod(fork, [0, 2.55, f0 + 0.55], [0, 2.95, 0.22], 0.1, C.dark, { m: gl, n: 4 });
  // ---------- rear wheel, tank, seat, engine
  const rw = spokeWheel({ R, W: 0.26, hi, m: me }); rw.position.set(0, R, BZ); bike.add(rw); guard(bike, { y: R, z: BZ, r: 1.08, a0: 0.75, a1: 3.0, w: 0.4, d: 0.09, color: red, k: hi ? 14 : 5 });
  const tank = (t, a) => { const e = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.02)) ** 0.42, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.8 * 0.31 * e, 2.5 - t * 0.08 + s * (s > 0 ? 0.27 : 0.24) * e * (1 - 0.25 * t), -1.14 + t * 1.42]; }, tA = { about: [0, 2.48, -0.45] };
  part(bike, grid(tank, lin(0, 1, hi ? 12 : 5), lin(0, Math.PI * 2, hi ? 16 : 8), tA), gl, { color: red });
  if (hi) for (const [q, w, c] of [[0, 0.17, 0xf2f0e8], [0, 0.05, C.black]]) { const o = patch((t, d) => tank(t, 0.12 - (t - 0.4) * 0.5 + d), lin(0.14, 0.82, 7), [q - w, q + w], { ...tA, off: c === C.black ? 0.012 : 0.006, edge: false }); part(bike, o, gl, { color: c }); part(bike, o.clone(), gl, { scale: [-1, 1, 1] }); }
  const seat = [[-0.02, 2.4, 0.06, 0.05], [0.12, 2.42, 0.2, 0.12], [0.8, 2.41, 0.31, 0.12], [1.5, 2.45, 0.33, 0.13], [1.86, 2.5, 0.31, 0.12], [1.98, 2.48, 0.2, 0.05]];
  part(bike, loft([{ p: [0, 2.16, -0.35], r: [0.09, 0.1] }, { p: [0, 2.12, 0.2], r: [0.15, 0.22] }, { p: [0, 2.1, 0.9], r: [0.17, 0.27] }, { p: [0, 2.18, 1.5], r: [0.17, 0.2] }, { p: [0, 2.24, 1.95], r: [0.14, 0.12] }], { steps: hi ? 8 : 3, radial: hi ? 10 : 5 }), gl, { color: C.dark });
  part(bike, grid((i, a) => { const [z, y, w, h] = seat[i], c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.5 * w, y + Math.sign(s) * Math.abs(s) ** 0.6 * h, z]; }, lin(0, 5, 5), lin(0, Math.PI * 2, hi ? 16 : 8), { about: [0, 2.5, 1] }), gl, { color: 0x1b1b1d });
  box(bike, 0.46, 0.55, 0.95, [0, 1.22, 0.12], ALU, { m: me, b: 0.14 }); cylZ(bike, 0.21, 0.62, [0, 1.28, -0.62], 0x8f9496, { m: me, n: hi ? 12 : 6 });
  for (const s of [-1, 1]) part(bike, loft([{ p: [s * 0.17, 2.0, 0.08], r: [0.04, 0.1] }, { p: [s * 0.24, 1.96, 0.45], r: [0.07, 0.29] }, { p: [s * 0.24, 2.0, 0.95], r: [0.07, 0.26] }, { p: [s * 0.18, 2.12, 1.32], r: [0.04, 0.09] }], { steps: hi ? 8 : 3, radial: hi ? 10 : 5 }), gl, { color: red });
  pipe(bike, [[0.1, 1.05, -0.85], [0.2, 0.8, -0.98], [0.3, 0.62, -0.7], [0.36, 0.6, 0.1], [0.4, 0.66, 0.7]], 0.055, H, { m: me, n: hi ? 6 : 4, k: hi ? 14 : 4 }); rod(bike, [0.41, 0.66, 0.6], [0.47, 0.98, 2.4], 0.095, H, { m: me, n: hi ? 12 : 5, r2: 0.12 });
  // frame
  pipe(bike, [[0, 2.6, -1.28], [0, 2.32, -0.95], [0, 2.14, -0.3], [0, 2.1, 0.3]], 0.085, C.dark, { m: gl, n: hi ? 7 : 4, k: hi ? 8 : 3 }); if (hi) rod(bike, [0, 2.0, 0.35], [0, 1.4, 0.3], 0.07, C.dark, { m: gl });
  for (const s of [-1, 1]) { rod(bike, [s * 0.2, 1.15, 0.45], [s * 0.22, R, BZ], 0.055, C.dark, { m: gl, n: hi ? 6 : 3 }); }
  if (hi) {
    const sk = (a, b, r = 0.035, c = C.dark, m = gl) => rod(bike, a, b, r, c, { m, n: 6 });
    // fork details, bars, levers, mirrors, lamps
    for (const s of [-1, 1]) {
      rod(fork, [s * 0.86, 3.075, 0.49], [s * 1.18, 2.98, 0.66], 0.065, C.black, { n: 8 }); rod(fork, [s * 0.6, 3.1, 0.3], [s * 1.05, 3.02, 0.44], 0.022, H, { m: me, n: 4 });
      rod(fork, [s * 0.66, 3.1, 0.4], [s * 0.9, 3.55, 0.28], 0.024, C.dark, { n: 5 }); ball(fork, 0.17, [s * 0.94, 3.66, 0.27], C.black, { m: gl, n: 10, scale: [1, 0.78, 0.35] }); part(fork, new THREE.CircleGeometry(0.14, 12), glass(), { at: [s * 0.94, 3.66, 0.334], scale: [1, 0.78, 1] });
      rod(fork, [s * 0.2, 2.5, hz + 0.18], [s * 0.42, 2.5, hz + 0.12], 0.022, C.dark, { n: 4 }); ball(fork, 0.085, [s * 0.47, 2.5, hz + 0.1], C.amber, { m: gl, n: 8 }); sk([s * 0.1, 2.08, 2.38], [s * 0.38, 2.1, 2.42], 0.022); ball(bike, 0.085, [s * 0.42, 2.1, 2.43], C.amber, { m: gl, n: 8 });
      rod(fork, [s * 0.2, 1.62, f0 + 0.25], [s * 0.2, 1.72, f0 + 0.29], 0.095, C.black, { n: 8 }); rod(fork, [s * 0.18, 1.35, f0 + 0.16], [s * 0.18, 1.85, f0 - 0.1], 0.016, H, { m: me, n: 4 });
      damper(bike, [s * 0.3, 1.0, 1.9], [s * 0.3, 2.2, 1.46], 0.095, { m: me, color: H, coils: 5 });
    }
    box(fork, 0.5, 0.07, 0.24, [0, 2.78, f0 + 0.66], ALU, { m: me, b: 0.02 }); box(fork, 0.5, 0.07, 0.24, [0, 2.28, f0 + 0.5], C.dark, { m: gl, b: 0.02 }); lathe(fork, [[0.13, 0], [0.13, 0.06], [0, 0.07]], C.black, { n: 12, at: [0, 2.9, hz + 0.1], rot: [0.35, 0, 0] }); part(fork, new THREE.CircleGeometry(0.1, 12), gl, { at: [0, 2.975, hz + 0.128], rot: [-Math.PI / 2 + 0.35, 0, 0], color: 0xe8e4d8 });
    plate(fork, [0, 2.12, f0 - 0.02], { w: 0.62, h: 0.24 }); pipe(fork, [[0.3, 3.0, 0.26], [0.16, 2.8, hz + 0.0], [0.12, 2.3, hz + 0.1], [0.14, 1.3, f0 + 0.18]], 0.018, C.black, { n: 4, k: 10 });
    // engine: fins, covers, carburettor, air box, kick start, pegs
    for (let i = 0; i < 6; i++) box(bike, 0.52, 0.5, 0.035, [0, 1.28, -0.42 - i * 0.085], 0xa9aeb0, { m: me, b: 0 }); box(bike, 0.34, 0.36, 0.12, [0, 1.28, -0.96], ALU, { m: me, b: 0.05 });
    for (const s of [-1, 1]) { const q = [0, 0, -s * Math.PI / 2]; lathe(bike, [[0.3, 0], [0.29, 0.08], [0.22, 0.12], [0, 0.13]], 0xc2c6c8, { m: me, n: 16, at: [s * 0.22, 1.18, 0.3], rot: q }); lathe(bike, [[0.17, 0], [0.16, 0.08], [0, 0.1]], 0xc2c6c8, { m: me, n: 12, at: [s * 0.22, 1.3, -0.12], rot: q }); rod(bike, [0, 0.82, 0.28], [s * 0.72, 0.84, 0.3], 0.03, C.dark, { m: gl, n: 5 }); rod(bike, [s * 0.5, 0.85, 0.3], [s * 0.76, 0.85, 0.3], 0.055, C.black, { n: 8 }); rod(bike, [s * 0.22, 1.05, 1.2], [s * 0.6, 1.12, 1.25], 0.05, C.black, { n: 6 }); }
    pipe(bike, [[0.36, 1.05, 0.42], [0.46, 1.2, 0.55], [0.48, 1.65, 0.62], [0.62, 1.7, 0.62]], 0.03, H, { m: me, n: 5, k: 10 }); pipe(bike, [[-0.34, 0.92, -0.05], [-0.42, 0.88, -0.3], [-0.52, 0.86, -0.42]], 0.024, H, { m: me, n: 4, k: 6 });
    cylZ(bike, 0.12, 0.4, [0, 1.76, -0.15], 0x9aa0a2, { m: me, n: 8 }); pipe(bike, [[0, 1.5, -0.55], [0, 1.74, -0.5], [0, 1.77, -0.3]], 0.055, ALU, { m: me, n: 6, k: 6 }); sk([0, 2.45, -1.18], [0, 1.45, -0.8], 0.06);
    // chain case, brake rod, rack, tail lamp, crash bar, stand
    part(bike, loft([{ p: [-0.24, 1.12, 0.3], r: [0.045, 0.16] }, { p: [-0.25, 1.06, 1.1], r: [0.045, 0.13] }, { p: [-0.25, 0.95, 2.0], r: [0.045, 0.2] }, { p: [-0.25, 0.94, 2.2], r: [0.03, 0.08] }], { steps: 8, radial: 8 }), gl, { color: red }); sk([0.26, 0.85, 0.35], [0.26, 0.85, 1.9], 0.016, H, me); part(bike, new THREE.CylinderGeometry(0.135, 0.12, 0.05, 12).rotateX(Math.PI / 2 - 0.18), me, { at: [0.472, 0.985, 2.42], color: 0x3a3a3b });
    pipe(bike, [[-0.28, 2.3, 1.3], [-0.31, 2.5, 1.85], [-0.27, 2.56, 2.4], [0, 2.58, 2.52], [0.27, 2.56, 2.4], [0.31, 2.5, 1.85], [0.28, 2.3, 1.3]], 0.034, H, { m: me, n: 5, k: 20 }); for (const z of [2.12, 2.32]) sk([-0.28, 2.54, z], [0.28, 2.54, z], 0.024, H, me); for (const s of [-1, 1]) sk([s * 0.27, 2.54, 2.3], [s * 0.26, 1.85, 1.75], 0.024, H, me);
    box(bike, 0.3, 0.2, 0.16, [0, 2.1, 2.5], C.red, { m: gl, b: 0.05 }); box(bike, 0.14, 0.16, 0.24, [0, 2.02, 2.38], C.dark); plate(bike, [0, 1.76, 2.8], { back: true, w: 0.62, h: 0.3 }); sk([0, 1.8, 2.62], [0, 1.8, 2.79], 0.04);
    if (!milk) pipe(bike, [[-0.18, 0.95, -0.35], [-0.62, 0.98, -0.72], [-0.64, 1.42, -0.92], [0, 1.6, -0.98], [0.64, 1.42, -0.92], [0.62, 0.98, -0.72], [0.18, 0.95, -0.35]], 0.034, H, { m: me, n: 5, k: 22 });
    guard(bike, { x: 0, y: R, z: BZ, r: 1.085, a0: 2.9, a1: 3.35, w: 0.36, d: 0.03, color: C.black, m: matte(), k: 3 });
  }
  if (milk) {
    for (const s of [-1, 1]) { rod(bike, [s * 0.14, 0.86, 0.75], [s * 0.42, 0.03, 0.9], 0.045, C.dark, { m: gl, n: 5 }); // centre stand, carrier and cans
      const z = 1.5, x = s * 0.92; lathe(bike, [[0, 0], [0.47, 0], [0.5, 0.05], [0.5, 1.22], [0.47, 1.3], [0.31, 1.55], [0.3, 1.72], [0.37, 1.74], [0.37, 1.84], [0, 1.93]].filter((_, i) => hi || [1, 3, 5, 9].includes(i)), 0xc4c8ca, { m: me, n: hi ? 14 : 7, at: [x, 0.86, z] });
      if (hi) { for (const y of [1.0]) lathe(bike, [[0.5, -0.05], [0.53, 0], [0.5, 0.05]], 0x9ea3a5, { m: me, n: 14, at: [x, 0.86 + y, z] }); pipe(bike, [[x - 0.34, 2.2, z], [x - 0.3, 2.86, z], [x + 0.3, 2.86, z], [x + 0.34, 2.2, z]], 0.026, 0x8f9496, { m: me, n: 4, k: 6 });
        for (const y of [0.84, 1.75]) pipe(bike, [[s * 0.33, y, z - 0.56], [s * 1.46, y, z - 0.56], [s * 1.46, y, z + 0.56], [s * 0.33, y, z + 0.56]], 0.034, C.iron, { m: gl, n: 4, k: 7 }); for (const q of [-0.54, 0.54]) { rod(bike, [s * 1.4, 0.84, z + q], [s * 1.4, 1.75, z + q], 0.03, C.iron, { m: gl, n: 5 }); rod(bike, [s * 0.34, 0.84, z + q], [s * 0.3, 2.42, z + q], 0.034, C.iron, { m: gl, n: 5 }); } } }
    if (hi) { box(bike, 1.3, 0.05, 0.06, [0, 2.6, 1.2], C.iron, { b: 0 }); box(bike, 1.3, 0.05, 0.06, [0, 2.6, 1.8], C.iron, { b: 0 }); part(bike, loft([{ p: [0, 2.62, 1.0], r: [0.34, 0.04] }, { p: [0, 2.66, 1.2], r: [0.38, 0.09] }, { p: [0, 2.67, 1.7], r: [0.38, 0.1] }, { p: [0, 2.64, 1.95], r: [0.34, 0.04] }], { steps: 5, radial: 10 }), matte(), { color: C.jute }); }
  } else { // side stand: leaning to the left
    rod(bike, [-0.22, 0.85, 0.45], [-0.66, 0.11, 0.62], 0.035, C.dark, { m: gl, n: 5 }); bike.rotation.z = 0.13; bike.position.y = 0.022;
  }
  return centre(weather(finish(g, 'motorbike'), { h: 1.3, k: 0.5, top: 0.05 }));
}
