// Cars: small hatchback, saloon, double-cab pickup.
import * as THREE from 'three';
import { matte, part, finish } from './kit.js';
import { C, gloss, metal, glass, lin, seg, patch, seam, shell, glasshouse, both, box, rod, pipe, cylZ, mirror, plate, putWheel, weather, centre, smooth, mix } from './_wheels.js';

export const variants = ['sedan', 'hatchback', 'pickup'];
const PAINT = [0xdedcd5, 0xa9aeb1, 0x5c6167, 0x1b1c1e, 0x7c1219, 0x1f4a8a];     // seed 1 white, 2 silver, …

const bulge = (mid, lo, hi, line) => y => 1 - (y < mid ? lo * ((mid - y) / 1.5) ** 2 : hi * ((y - mid) / 1.2) ** 2) + 0.012 * Math.exp(-(((y - line) / 0.08) ** 2));
const SPEC = {
  sedan: { zf: -7.4, zr: 7.4, W: 2.82, ef: 1.35, er: 1.25, sill: 0.62, R: 1.02, tw: 0.66, wf: -4.55, wr: 4.2, arch: 1.19, style: 'alloy',
    T: z => 2.62 + 0.5 * smooth(-8.2, -2.6, z) + 0.26 * smooth(-1, 5, z) - 0.05 * smooth(6, 7.5, z), r: z => 0.17 + 0.13 * smooth(-7, -4, z) - 0.1 * smooth(5, 7, z), side: bulge(2.0, 0.05, 0.045, 2.62),
    house: { y0: 3.02, y1: 4.62, belt: { z0: -3.35, z1: 5.5, w: 2.52 }, roof: { z0: -0.95, z1: 3.1, w: 1.98 }, n: 5 }, lamps: [1.95, 2.33], tail: [2.35, 2.85], grille: [1.72, 2.2], doors: [-2.55, 0.75, 3.55], c: [0.56, 0.98] },
  hatchback: { zf: -5.5, zr: 5.5, W: 2.32, ef: 1.0, er: 0.75, sill: 0.62, R: 0.87, tw: 0.5, wf: -3.35, wr: 3.55, arch: 1.02, style: 'steel',
    T: z => 2.6 + 0.42 * smooth(-6, -2.2, z) + 0.12 * smooth(-1, 4, z), r: z => 0.15 + 0.1 * smooth(-5, -3, z), side: bulge(1.9, 0.04, 0.03, 2.5),
    house: { y0: 2.98, y1: 4.5, belt: { z0: -2.75, z1: 5.05, w: 2.12 }, roof: { z0: -1.0, z1: 4.35, w: 1.78 }, n: 6 }, lamps: [1.9, 2.3], tail: [2.1, 2.8], grille: [1.95, 2.25], doors: [-2.05, 0.75, 2.75], c: [0.62, 0.95] },
  pickup: { zf: -8.6, zr: 8.6, W: 2.98, ef: 1.35, er: 0.42, nr: 4, sill: 1.2, R: 1.27, tw: 0.82, wf: -5.5, wr: 5.05, arch: 1.5, style: 'alloy',
    T: z => 3.45 + 0.5 * smooth(-9.2, -4, z) + 0.05 * smooth(0, 3, z), r: z => 0.24 - 0.12 * smooth(1, 3, z), side: bulge(2.7, 0.05, 0.03, 3.4), bed: { z0: 2.95, z1: 8.2, y: 2.75, rail: 0.36 },
    house: { y0: 3.86, y1: 5.7, belt: { z0: -3.95, z1: 2.72, w: 2.7 }, roof: { z0: -1.9, z1: 2.3, w: 2.2 }, n: 6 }, lamps: [2.6, 3.12], tail: [2.5, 3.4], grille: [2.3, 3.05], doors: [-3.0, 0.0, 2.45], c: [0.66, 0.9] },
};

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const o = SPEC[variant] ?? SPEC.sedan, up = variant === 'pickup', hi = !lod, g = new THREE.Group(), paint = PAINT[(seed + 5) % PAINT.length], gl = gloss();
  const B = shell({ ...o, wheels: [{ z: o.wf, y: o.R, R: o.arch }, { z: o.wr, y: o.R, R: o.arch }], crown: 0.13, flare: up ? 0.12 : 0.05,
    leanF: y => { const m = o.sill + 0.85; return y > m ? 0.42 * ((y - m) / 1.2) ** 2 : 0.3 * ((m - y) / 0.8) ** 2; }, leanR: y => { const m = o.sill + 1; return up ? 0 : y > m ? -0.3 * ((y - m) / 1.2) ** 2 : -0.35 * ((m - y) / 0.9) ** 2; } });
  const { S, P, uz, about } = B, A = { about }, E = { about, edge: hi }, W = o.W, K = glasshouse(o.house), belt = o.house.y0;
  part(g, B.geo(hi), gl, { color: paint });
  part(g, B.under(hi), matte(), { color: C.black });
  part(g, K.glass(hi), glass()); part(g, K.roof(hi), gl, { color: paint });
  // floor pan
  box(g, (W - o.tw - 0.35) * 2, o.arch + o.R - o.sill, o.zr - o.zf - 1.6, [0, (o.arch + o.R + o.sill) / 2, 0], C.dark, { b: 0 });
  // pillars
  both(g, K.pillar(-0.92, -0.72, 0, 0.96, hi), gl, paint);
  both(g, K.pillar(o.c[0], o.c[1], 0, 0.96, hi), gl, paint);
  const pb = K.phiZ(o.doors[1]); both(g, K.pillar(pb - Math.abs(pb) * 0.22 - 0.003, pb + Math.abs(pb) * 0.22 + 0.003, 0, 0.96, hi), gl, C.black);
  // lamps, grille, lower trim
  const lampU = up ? [-0.72, -0.2] : [-0.74, -0.16], ln = hi ? 5 : 1;
  if (hi) both(g, patch(P, lin(lampU[0] - 0.02, lampU[1] + 0.03, ln), [o.lamps[0] - 0.05, o.lamps[1] + 0.03], { ...A, off: 0.01 }), matte(), C.black);
  both(g, patch(P, lin(...lampU, ln), lin(...o.lamps, hi ? 3 : 1), { ...E, off: 0.022 }), gl, 0xb7c1c6);
  both(g, patch(P, lin(1.18, up ? 1.55 : 1.62, ln), lin(...o.tail, hi ? 3 : 1), { ...E, off: 0.03 }), gl, C.red);
  part(g, patch(P, lin(-1.23, -0.77, hi ? 8 : 2), lin(...o.grille, hi ? 4 : 1), { ...E, off: 0.02 }), matte(), { color: C.black });
  part(g, patch(P, lin(-1.62, -0.38, hi ? 12 : 4), [o.sill - 0.04, o.sill + 0.24], { ...E, off: 0.03 }), matte(), { color: C.plastic });
  part(g, patch(P, lin(1.35, 2.65, hi ? 12 : 4), [o.sill - 0.04, o.sill + 0.34], { ...E, off: 0.03 }), matte(), { color: C.plastic });
  const tyres = { R: o.R, W: o.tw, rim: up ? 0.6 : 0.64, style: o.style, hi, n: 24, color: o.style === 'alloy' ? 0xb4b8bb : 0xa3a7a9, m: metal() };
  for (const x of [-1, 1]) for (const z of [o.wf, o.wr]) putWheel(g, [x * (W - o.tw / 2 - 0.1), o.R, z], tyres);
  if (hi) {
    // sills between the arches, arch lips
    both(g, patch(P, lin(uz(o.wf + o.arch + 0.08), uz(o.wr - o.arch - 0.08), 8), [o.sill - 0.03, o.sill + 0.16], { ...A, off: 0.035 }), matte(), C.plastic);
    for (const z of [o.wf, o.wr]) both(g, patch((t, d) => P(uz(z - Math.cos(t) * (o.arch + d)), o.R + Math.sin(t) * (o.arch + d)), lin(0.02, Math.PI - 0.02, 14), [-0.01, up ? 0.17 : 0.07], { ...A, off: up ? 0.07 : 0.03 }), up ? matte() : gl, up ? C.plastic : paint);
    // lamp internals
    both(g, patch(P, lin(-0.68, -0.5, 2), lin(o.lamps[0] + 0.08, o.lamps[1] - 0.08, 2), { ...A, off: 0.032 }), metal(), C.chrome);
    both(g, patch(P, lin(-0.42, -0.3, 2), lin(o.lamps[0] + 0.08, o.lamps[1] - 0.08, 2), { ...A, off: 0.032 }), metal(), C.chrome);
    both(g, patch(P, lin(-0.2, -0.1, 2), lin(o.lamps[0] + 0.06, o.lamps[1] - 0.06, 1), { ...A, off: 0.03 }), gl, C.amber);
    both(g, patch(P, lin(1.46, 1.58, 2), lin(o.tail[0] + 0.06, mix(...o.tail, 0.45), 1), { ...A, off: 0.045 }), gl, C.lamp);
    // grille bars, badge disc (blank), lower intake, fogs
    for (const t of [0.2, 0.5, 0.8]) part(g, patch(P, lin(-1.225, -0.775, 8), [mix(...o.grille, t) - 0.025, mix(...o.grille, t) + 0.025], { ...A, off: 0.045 }), metal(), { color: C.steel });
    const lo = o.sill + 0.36; part(g, patch(P, lin(-1.42, -0.58, 10), [lo, lo + 0.34], { ...A, off: 0.012 }), matte(), { color: C.black }); part(g, patch(P, lin(-1.42, -0.58, 10), [lo + 0.15, lo + 0.19], { ...A, off: 0.03 }), matte(), { color: C.plastic });
    both(g, patch(P, lin(-0.48, -0.36, 2), [lo + 0.05, lo + 0.27], { ...A, off: 0.025 }), gl, 0xaab5ba);
    // panel gaps: doors, bonnet, boot, bumpers
    const line = (p, w) => both(g, seam(S, p, { ...A, w }), matte(), C.black), wall = (p, w) => both(g, seam(P, p, { ...A, w }), matte(), C.black);
    const [d0, d1, d2] = o.doors.map(uz), low = o.sill + 0.2, yT = belt - 0.2, aR = o.arch + 0.2, onArch = t => [uz(o.wr - Math.cos(t) * aR), o.R + Math.sin(t) * aR], bend = onArch(0)[0];
    wall([[d0, yT], [d0, low], [d1, low], [bend, low]].flatMap((q, i, a) => i ? seg(a[i - 1], q, 6) : [q])); wall(seg([d1, yT], [d1, low], 5));
    wall([[bend, low], ...lin(0, 0.75, 5).map(onArch), [Math.max(d2, onArch(0.75)[0]), yT]].flatMap((q, i, a) => i ? seg(a[i - 1], q, i === 1 || i === 7 ? 4 : 1) : [q]));
    line(seg([-0.35, 0.4], [uz(o.house.belt.z0 + 0.5), 0.4], 8)); for (const s of [-1]) part(g, seam(S, seg([-0.35, -0.4], [-0.35, 0.4], 12), A), matte(), { color: C.black });
    wall(seg([-0.35, o.lamps[0] - 0.1], [uz(o.wf - o.arch) - 0.01, o.lamps[0] - 0.1], 4));
    if (!up) { part(g, seam(P, seg([1.2, o.tail[0] - 0.12], [2.8, o.tail[0] - 0.12], 16), A), matte(), { color: C.black }); if (variant === 'sedan') { line(seg([uz(o.house.belt.z1 + 0.15), 0.42], [1.3, 0.42], 5)); } }
    else { wall(seg([uz(2.86), yT + 0.05], [uz(2.86), low], 5), 0.06); wall(seg([1.55, 3.6], [1.55, 1.9], 5)); part(g, seam(P, seg([1.55, 1.9], [2.45, 1.9], 8), A), matte(), { color: C.black }); }
    // belt trim, handles, wipers, mirrors
    part(g, patch(K.G, lin(0, Math.PI * 2, 40), [0.0, 0.075], { about: K.about, off: 0.02, edge: false }), matte(), { color: C.black });
    for (const z of [o.doors[1] - 0.45, o.doors[2] - (up ? 0.4 : 0.55)]) { const p = P(uz(z), belt - 0.42); for (const x of [-1, 1]) box(g, 0.09, 0.09, 0.42, [x * (p[0] + 0.035), p[1], z], up ? C.steel : paint, { m: gl, b: 0.03 }); }
    if (!up) both(g, patch(P, lin(uz(o.wf + o.arch + 0.16), uz(o.wr - o.arch - 0.16), 8), [1.64, 1.77], { ...A, off: 0.035 }), matte(), C.plastic);
    const wz = o.house.belt.z0 + 0.12; for (const x of [-0.9, 0.5]) rod(g, [x, belt + 0.12, wz], [x + 1.15, belt + 0.42, wz + 0.42], 0.022, C.black, { n: 4 });
    const mz = o.doors[0] + 0.55, mx = o.house.belt.w + 0.42, my = belt + 0.32; for (const x of [-1, 1]) { rod(g, [x * (o.house.belt.w - 0.1), belt + 0.16, mz], [x * mx, my - 0.1, mz], 0.05, C.black); box(g, 0.44, 0.33, 0.24, [x * mx, my, mz], paint, { m: gl, b: 0.09 }); part(g, new THREE.PlaneGeometry(0.34, 0.24), glass(), { at: [x * mx, my, mz + 0.123] }); }
    // plates, exhaust, aerial
    const pf = P(-1, o.sill + 0.95), pr = P(1.9999, up ? 2.1 : mix(...o.tail, 0.35)); plate(g, [0, pf[1] - 0.06, pf[2] - 0.05]); plate(g, [0, pr[1], pr[2] + 0.05], { back: true });
    cylZ(g, 0.1, 0.5, [-W * 0.55, o.sill - 0.02, o.zr - 0.35], C.steel, { m: metal(), n: 10 }); rod(g, [0.5, o.house.y1 + 0.12, o.house.roof.z1 - 0.3], [0.5, o.house.y1 + 0.75, o.house.roof.z1 + 0.1], 0.02, C.black, { n: 4 });
    // axles and silencer seen from low angles
    for (const z of [o.wf, o.wr]) rod(g, [-W + 0.7, o.R, z], [W - 0.7, o.R, z], 0.1, C.chassis);
    if (up) { // bed: ribs, rear bumper, roll bar
      box(g, 5.22, 0.08, 5.2, [0, 2.8, 5.57], 0x2b2c2d, { b: 0 }); for (let i = 0; i < 8; i++) box(g, 0.14, 0.05, 5.1, [(i - 3.5) * 0.6, 2.86, 5.57], 0x47494a, { b: 0 });
      for (const x of [-1, 1]) box(g, 0.56, 0.8, 2.3, [x * 2.34, 3.1, 5.05], 0x2b2c2d, { b: 0.12 });
      box(g, 5.4, 0.34, 0.45, [0, 1.62, 8.75], C.steel, { m: metal(), b: 0.08 });
      pipe(g, [[-2.45, 3.9, 3.35], [-2.35, 5.0, 3.3], [-1.9, 5.45, 3.28], [1.9, 5.45, 3.28], [2.35, 5.0, 3.3], [2.45, 3.9, 3.35]], 0.09, 0x2e3032, { m: metal(), n: 8, k: 24 });
      for (const x of [-1, 1]) { rod(g, [x * 2.3, 4.95, 3.3], [x * 2.5, 3.95, 4.7], 0.07, 0x2e3032, { m: metal() }); box(g, 0.5, 0.12, 3.4, [x * (W - 0.12), 1.42, 0], C.plastic, { b: 0.04 }); }
    }
  } else { for (const x of [-1, 1]) box(g, 0.44, 0.33, 0.2, [x * (o.house.belt.w + 0.42), belt + 0.32, o.doors[0] + 0.55], paint, { m: gl, b: 0 }); }
  return centre(weather(finish(g, 'car'), { h: up ? 2.6 : 2.1, k: 0.55 }));
}
