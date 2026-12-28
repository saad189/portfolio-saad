// Red farm tractor of the 1980s kind, open seat, with a two-wheel tipping trolley.
import * as THREE from 'three';
import { rng, mat, matte, canvasTex, normalTex, part, finish, loft } from './kit.js';
import { C, ART, art, artPlane, atlas, gloss, lin, mix, smooth, seg, grid, patch, seam, shell, both, box, rod, pipe, cylX, cylZ, ball, lathe, roundLamp, plate, putWheel, weather, centre } from './_wheels.js';

export const variants = ['with paddy trolley', 'empty trolley', 'tractor only'];
const RED = 0xb8161c, GREY = 0x6d7173, SILVER = 0xc6cacb;
const grain = () => canvasTex('trolley-paddy', 512, (g, n, R) => { g.fillStyle = '#b98d42'; g.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const x = R() * n, y = R() * n, a = R() * 3.14; g.fillStyle = ['#d9b060', '#c79a4a', '#e6c47c', '#a87a34', '#8d6428', '#cfa556'][R() * 6 | 0]; for (const dx of [0, x > n - 12 ? -n : n]) { g.beginPath(); g.ellipse(x + (x > n - 12 || x < 12 ? dx : 0), y, 7, 2.4, a, 0, 6.3); g.fill(); } } });
const paddy = () => mat('trolley-paddy', { map: grain(), normalMap: normalTex('trolley-paddy-n', grain(), 1.6), roughness: 0.95 });

function tractor(g, hi) {
  const gl = gloss(), RZ = 2.6, RY = 2.28, FZ = -3.75, FY = 1.24;
  // ---------- bonnet
  const B = shell({ zf: -5.25, zr: -0.5, W: 0.93, ef: 0.42, er: 0.12, nf: 4.5, nr: 5, r: 0.2, crown: 0.07, sill: 3.12, T: z => 4.72 + 0.16 * smooth(-5.4, -0.5, z), side: y => 1 - 0.03 * ((y - 4) / 0.9) ** 2, leanF: y => 0.16 * (4.6 - y) / 1.5 }), { P, S, about, uz } = B, A = { about };
  part(g, B.geo(hi, 5, hi ? [0, 0.18, 0.35, 0.43, 0.51, 0.6, 0.8, 1] : undefined), gl, { color: RED }); part(g, B.under(hi), matte(), { color: C.dark });
  part(g, patch(P, lin(-1.4, -0.6, hi ? 8 : 2), [3.2, 4.42], { ...A, off: 0.02, edge: hi }), matte(), { color: C.black });
  both(g, patch(P, [0.02, 0.97], [4.0, 4.22], { ...A, off: 0.02, edge: false }), gl, 0xe8e6de); both(g, patch(P, [0.02, 0.97], [3.9, 3.97], { ...A, off: 0.02, edge: false }), gl, C.black);
  // ---------- engine, gearbox, axles
  box(g, 1.15, 1.1, 1.2, [0, 2.62, -4.55], GREY, { b: hi ? 0.05 : 0 }); box(g, 1.0, 1.25, 3.5, [0, 2.55, -2.3], 0x54585a, { b: 0 }); box(g, 0.8, 0.5, 2.6, [0, 1.8, -2.4], 0x3b3d3e, { b: hi ? 0.12 : 0 });
  box(g, 1.2, 1.35, 2.5, [0, 2.4, 0.7], GREY, { b: hi ? 0.1 : 0 }); box(g, 1.7, 1.45, 1.5, [0, 2.4, 2.55], GREY, { b: hi ? 0.14 : 0 });
  cylX(g, 0.36, 3.6, [0, RY, RZ], GREY, { n: hi ? 12 : 6 }); box(g, 3.9, 0.36, 0.5, [0, 1.62, FZ], 0x54585a, { b: hi ? 0.08 : 0 });
  // ---------- wheels
  for (const s of [-1, 1]) { putWheel(g, [s * 2.3, RY, RZ], { R: RY, W: 1.12, rim: 0.56, style: 'farm', hi, n: 24, lug: 0.13, color: SILVER }); putWheel(g, [s * 2.18, FY, FZ], { R: FY, W: 0.6, rim: 0.56, style: 'farm', hi, n: 20, color: SILVER }); }
  // ---------- squared mudguards
  for (const s of [-1, 1]) {
    const f = (a, x, o = 0) => { const c = Math.cos(a), q = (Math.abs(c) ** 3 + Math.abs(Math.sin(a)) ** 3) ** (-1 / 3) * 2.5 - o; return [s * x, RY + Math.sin(a) * q, RZ - c * q]; }, a = lin(0.32, 2.55, hi ? 16 : 5), G = { about: [s * 2, RY, RZ] };
    part(g, grid((t, i) => f(t, [1.28, 1.36, 2.8, 2.86, 2.86][i], [0.05, 0, 0, 0.05, 0.2][i]), a, [0, 1, 2, 3, 4], G), gl, { color: RED });
    part(g, grid((t, i) => f(t, [1.3, 2.84][i], [0.06, 0.06][i]), a, [0, 1], { ...G, flip: true }), matte(), { color: C.dark });
    const pan = (t, k) => { const q = f(t, 1.28, 0.05); return k ? q : [q[0], Math.min(q[1], 2.35), q[2]]; };
    part(g, grid(pan, a, [0, 1], { about: [s * 9, RY, RZ] }), gl, { color: RED }); part(g, grid((t, k) => { const q = pan(t, k); return [q[0] + s * 0.03, q[1], q[2]]; }, a, [0, 1], { about: [0, RY, RZ] }), matte(), { color: C.dark });
    box(g, 1.0, 0.1, 2.0, [s * 1.12, 2.02, 0.35], 0x3a3d3f, { b: 0 });
  }
  // ---------- seat, dash, steering, exhaust
  box(g, 1.15, 1.15, 0.5, [0, 4.2, -0.32], 0x2a2c2e, { b: hi ? 0.12 : 0 });
  part(g, loft([{ p: [0, 3.72, 1.45], r: [0.5, 0.05] }, { p: [0, 3.76, 1.65], r: [0.72, 0.15] }, { p: [0, 3.72, 2.25], r: [0.74, 0.15] }, { p: [0, 3.86, 2.52], r: [0.72, 0.16] }, { p: [0, 4.3, 2.66], r: [0.68, 0.12] }, { p: [0, 4.58, 2.72], r: [0.5, 0.04] }], { steps: hi ? 14 : 4, radial: hi ? 14 : 5 }), gl, { color: 0x1d1d1f });
  const sw = new THREE.Group(); sw.position.set(0, 5.02, 0.42); sw.rotation.x = -Math.PI / 2 + 0.62; g.add(sw); part(sw, new THREE.TorusGeometry(0.68, 0.055, hi ? 6 : 3, hi ? 24 : 10), matte(), { color: C.black }); rod(g, [0, 4.6, -0.2], [0, 5.0, 0.4], 0.06, C.iron);
  rod(g, [0.52, 4.7, -3.2], [0.52, 7.0, -3.2], 0.09, 0x2e2a28, { n: hi ? 10 : 5 }); rod(g, [0.52, 5.05, -3.2], [0.52, 6.35, -3.2], 0.21, 0x332e2b, { n: hi ? 14 : 6 });
  if (!hi) return;
  for (const k of [-1, 1]) rod(sw, [k * 0.64, 0, 0], [0, 0, -0.04], 0.03, C.iron, { n: 4 }); rod(sw, [0, -0.64, 0], [0, 0, -0.04], 0.03, C.iron, { n: 4 }); ball(sw, 0.13, [0, 0, 0], C.black, { n: 8 });
  lathe(g, [[0.21, 0], [0.12, 0.12], [0.1, 0.12]], 0x332e2b, { at: [0.52, 6.35, -3.2], n: 14 }); lathe(g, [[0.1, -0.12], [0.21, 0]], 0x332e2b, { at: [0.52, 5.05, -3.2], n: 14 }); box(g, 0.24, 0.03, 0.26, [0.52, 7.08, -3.12], 0x332e2b, { rot: [-0.7, 0, 0], b: 0 });
  rod(g, [-0.45, 4.7, -3.9], [-0.45, 5.3, -3.9], 0.08, C.dark, { n: 8 }); lathe(g, [[0.1, 0], [0.24, 0.05], [0.24, 0.24], [0.14, 0.34], [0, 0.36]], C.dark, { at: [-0.45, 5.25, -3.9], n: 14, m: gl });
  // grille: bars, frame, lamps
  for (let i = 0; i < 9; i++) { const y = 3.56 + i * 0.095; part(g, patch(P, lin(-1.36, -0.64, 6), [y - 0.022, y + 0.022], { ...A, off: 0.045, edge: false }), gl, { color: 0x85898b }); }
  part(g, patch(P, lin(-1.42, -0.58, 8), [4.4, 4.47], { ...A, off: 0.05 }), gl, { color: SILVER }); part(g, patch(P, lin(-1.42, -0.58, 8), [3.14, 3.2], { ...A, off: 0.05 }), gl, { color: SILVER });
  for (const s of [-1, 1]) { box(g, 0.56, 0.3, 0.1, [s * 0.42, 3.36, -5.1], C.dark, { m: gl }); box(g, 0.48, 0.23, 0.05, [s * 0.42, 3.36, -5.165], C.lamp, { m: gl, b: 0.02 }); }
  box(g, 0.34, 0.16, 0.03, [0, 4.55, -5.25], SILVER, { m: gl, b: 0 });
  const line = (Q, p) => both(g, seam(Q, p, { ...A, w: 0.03, off: 0.012 }), matte(), C.black); line(P, seg([0.62, 3.15], [0.62, 4.55], 3)); line(P, seg([-0.3, 3.86], [0.98, 3.86], 5)); for (let i = 0; i < 6; i++) both(g, patch(P, [0.1 + i * 0.045, 0.125 + i * 0.045], [3.35, 3.7], { ...A, off: 0.012, edge: false }), matte(), C.black);
  // front: weight carrier with bumper, king pins, steering links
  box(g, 2.3, 0.42, 0.24, [0, 2.32, -5.42], RED, { m: gl, b: 0.06 }); for (const s of [-1, 1]) { box(g, 0.14, 0.3, 0.7, [s * 0.45, 2.32, -5.05], C.dark); roundLamp(g, [s * 0.98, 2.32, -5.55], 0.1, { lens: C.amber, n: 8 }); }
  for (const s of [-1, 1]) { rod(g, [s * 1.72, 1.05, FZ], [s * 1.72, 2.0, FZ], 0.14, 0x54585a, { n: 8 }); cylX(g, 0.12, 0.5, [s * 1.9, FY, FZ], GREY, { n: 8 }); rod(g, [s * 1.7, 1.95, FZ + 0.45], [s * 0.6, 2.45, -0.4], 0.04, C.steel, { m: gl, n: 5 }); rod(g, [s * 1.72, 1.92, FZ], [s * 1.7, 1.95, FZ + 0.48], 0.06, C.iron, { n: 5 }); rod(g, [s * 0.3, 1.6, FZ], [s * 0.45, 1.75, -1.2], 0.07, C.iron, { n: 5 }); }
  // engine side: manifold, pump, filters, fan housing, battery
  for (let i = 0; i < 3; i++) { cylX(g, 0.1, 0.3, [0.58, 3.0, -3.3 + i * 0.75], 0x6b4a35, { n: 8 }); pipe(g, [[-0.5, 3.0, -3.2 + i * 0.7], [-0.7, 2.95, -2.7 + i * 0.4], [-0.62, 2.6, -2.2 + i * 0.15]], 0.028, C.steel, { m: gl, n: 4, k: 6 }); }
  pipe(g, [[0.72, 3.0, -1.7], [0.74, 3.02, -2.6], [0.66, 3.05, -3.1], [0.54, 3.9, -3.2], [0.52, 4.8, -3.2]], 0.1, 0x6b4a35, { n: 7, k: 14 }); box(g, 0.34, 0.5, 0.8, [-0.64, 2.45, -2.1], GREY); rod(g, [-0.66, 1.95, -3.1], [-0.66, 2.55, -3.1], 0.14, RED, { m: gl, n: 10 }); rod(g, [0.66, 1.9, -2.6], [0.66, 2.45, -2.6], 0.15, 0x2c55a0, { m: gl, n: 10 }); cylZ(g, 0.2, 0.4, [0.62, 2.5, -3.6], C.steel, { m: gl, n: 10 }); cylZ(g, 0.24, 0.8, [-0.66, 2.62, -1.15], C.dark, { n: 10 });
  for (const z of [-3.9, -2.9, -1.9, -0.9]) box(g, 1.06, 1.3, 0.06, [0, 2.55, z], 0x43474a, { b: 0 });
  // cockpit: dials, levers, pedals, seat spring, grab lamps
  for (const x of [-0.3, 0, 0.3]) { const o = lathe(g, [[0.11, 0], [0.11, 0.03], [0, 0.035]], x ? 0xdedbd0 : 0xc8d2d4, { m: gl, n: 10, at: [x, 4.66, -0.06], rot: [Math.PI / 2, 0, 0] }); } box(g, 1.05, 0.1, 0.6, [0, 4.82, -0.3], RED, { m: gl });
  for (const [x, z, c] of [[-0.25, 0.7, C.black], [0.25, 0.75, RED], [0.5, 1.7, 0x1c4d9c], [0.66, 1.8, C.black]]) { rod(g, [x, 3.0, z], [x * 1.1, 3.95, z + 0.15], 0.03, C.steel, { m: gl, n: 5 }); ball(g, 0.075, [x * 1.1, 3.98, z + 0.15], c, { m: gl, n: 6 }); }
  for (const x of [-0.95, 0.85, 1.12]) { rod(g, [x, 2.05, -0.1], [x, 2.5, -0.3], 0.03, C.iron, { n: 4 }); box(g, 0.22, 0.05, 0.26, [x, 2.55, -0.3], C.dark, { rot: [0.5, 0, 0], b: 0 }); }
  box(g, 0.6, 0.45, 0.6, [0, 3.35, 2.1], C.dark); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) box(g, 0.9, 0.03, 0.06, [s * 1.12, 2.085, -0.5 + i * 0.28], 0x55595b, { b: 0 });
  for (const s of [-1, 1]) { roundLamp(g, [s * 2.55, 4.92, 0.9], 0.16, { lens: C.lamp, n: 10 }); rod(g, [s * 2.55, 4.7, 0.95], [s * 2.55, 4.85, 0.95], 0.04, C.dark, { n: 5 }); box(g, 0.32, 0.2, 0.08, [s * 2.5, 4.42, 5.0], C.red, { m: gl, b: 0.03 }); box(g, 0.2, 0.2, 0.08, [s * 2.2, 4.42, 5.0], C.amber, { m: gl, b: 0.03 }); both(g, new THREE.BoxGeometry(0.02, 0.05, 1.6).translate(2.0, 4.86, 2.4), gl, C.steel); }
  // three-point linkage and drawbar
  for (const s of [-1, 1]) { rod(g, [s * 0.55, 3.05, 3.1], [s * 0.75, 3.0, 4.2], 0.08, C.iron); rod(g, [s * 0.6, 1.6, 2.9], [s * 0.95, 1.55, 4.9], 0.08, C.iron); rod(g, [s * 0.75, 3.0, 4.15], [s * 0.85, 1.6, 4.25], 0.05, C.steel, { m: gl, n: 5 }); } box(g, 0.4, 0.14, 2.0, [0, 1.42, 4.05], C.dark); cylZ(g, 0.09, 0.5, [0, 2.1, 3.5], C.steel, { m: gl, n: 8 }); plate(g, [0, 3.0, 3.34], { back: true, w: 0.95 });
}

function trolley(g, hi, load, R) {
  const gl = gloss(), z0 = 7.5, z1 = 19.5, L = z1 - z0, zm = (z0 + z1) / 2, F = 3.45, H = 2.1, X = 3.42, AX = 14.4, BL = 0x1a4f9a, YE = 0xeab02a, WR = 1.55;
  // frame, drawbar, axle
  for (const s of [-1, 1]) { box(g, 0.26, 0.45, L - 0.2, [s * 1.5, F - 0.35, zm], RED, { m: gl, b: 0 }); rod(g, [s * 1.5, F - 0.4, z0 + 0.4], [0, 1.62, 5.05], 0.14, RED, { m: gl, n: hi ? 6 : 4 }); putWheel(g, [s * 2.72, WR, AX], { R: WR, W: 0.86, rim: 0.58, style: 'truck', hi, n: 20, color: 0xe2b23a }); }
  box(g, 5.2, 0.26, 0.26, [0, WR, AX], C.dark, { b: 0 }); box(g, 0.4, 0.16, 0.7, [0, 1.58, 4.95], C.iron, { b: 0 });
  // bed
  box(g, X * 2, 0.16, L, [0, F - 0.05, zm], 0x6a5a48, { b: 0 });
  for (const s of [-1, 1]) { const ry = [0, s * Math.PI / 2, 0]; box(g, 0.1, H, L, [s * X, F + H / 2, zm], BL, { m: gl, b: 0 }); artPlane(g, 'vine', L - 0.1, 0.5, [s * (X + 0.06), F + H - 0.36, zm], ry, { part: 0.9 }); artPlane(g, 'diamond', L - 0.1, 0.42, [s * (X + 0.06), F + 0.28, zm], ry, { part: 0.9 }); if (!hi) box(g, 0.24, 0.16, L, [s * X, F + H, zm], YE, { m: gl, b: 0 }); }
  box(g, X * 2, H, 0.1, [0, F + H / 2, z0], BL, { m: gl, b: 0 }); box(g, X * 2, H, 0.1, [0, F + H / 2, z1], BL, { m: gl, b: 0 }); artPlane(g, 'tail', X * 2 - 0.3, H - 0.24, [0, F + H / 2, z1 + 0.06], [0, 0, 0]); artPlane(g, 'vine', X * 2 - 0.3, 0.5, [0, F + H - 0.36, z0 - 0.06], [0, Math.PI, 0], { part: 0.5 });
  if (hi) {
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 8; i++) box(g, 0.16, H + 0.05, 0.17, [s * (X + 0.09), F + H / 2, z0 + 0.08 + i * (L - 0.16) / 8], YE, { m: gl, b: 0 }); box(g, 0.24, 0.16, L + 0.15, [s * (X + 0.02), F + H, zm], YE, { m: gl }); box(g, 0.24, 0.16, L + 0.15, [s * (X + 0.02), F - 0.02, zm], RED, { m: gl });
      for (let i = 0; i < 8; i++) { const z = z0 + 0.08 + (i + 0.5) * (L - 0.16) / 8; part(g, atlas(new THREE.CircleGeometry(0.45, 12), [1624, 88, 336, 336]), art(), { at: [s * (X + 0.062), F + 1.05, z], rot: [0, s * Math.PI / 2, 0] }); }
      box(g, 0.3, 0.12, 3.0, [s * 1.5, 2.6, AX], C.iron); box(g, 0.3, 0.12, 2.2, [s * 1.5, 2.48, AX], C.chassis); box(g, 0.3, 0.9, 0.3, [s * 1.5, 2.1, AX], C.chassis); rod(g, [s * 2.6, F + H - 0.1, z1 + 0.12], [s * 2.6, F + 0.1, z1 + 0.12], 0.045, C.steel, { m: gl, n: 5 }); roundLamp(g, [s * 2.9, F - 0.32, z1 + 0.05], 0.16, { lens: C.red, dir: 1, n: 10 }); box(g, 0.14, 0.4, 0.14, [s * 2.9, F - 0.2, z1 - 0.05], C.dark);
    }
    for (const x of [-2, 0, 2]) part(g, atlas(new THREE.CircleGeometry(0.6, 16), [1624, 88, 336, 336]), art(), { at: [x, F + 0.92, z0 - 0.06], rot: [0, Math.PI, 0] }); for (const x of [-X + 0.1, -1, 1, X - 0.1]) box(g, 0.17, H, 0.14, [x, F + H / 2, z0 - 0.06], YE, { m: gl, b: 0 });
    box(g, X * 2 + 0.2, 0.16, 0.24, [0, F + H, z0], YE, { m: gl }); box(g, X * 2 + 0.2, 0.16, 0.24, [0, F + H, z1], YE, { m: gl }); for (let i = 0; i < 6; i++) box(g, X * 2 - 0.1, 0.24, 0.16, [0, F - 0.25, z0 + 0.6 + i * 2.16], 0x7c1217, { m: gl, b: 0 });
    rod(g, [0, F - 0.4, z0 + 0.5], [0, 1.62, 5.4], 0.11, RED, { m: gl }); rod(g, [0.55, 0.1, 6.5], [0.55, 2.35, 6.5], 0.08, C.steel, { m: gl, n: 8 }); cylX(g, 0.2, 0.3, [0.55, 0.2, 6.5], C.dark, { n: 10 }); pipe(g, [[0.3, 2.3, 3.4], [0.45, 2.0, 4.8], [0.3, 2.4, 6.2], [0.2, 3.1, 7.6]], 0.05, C.black, { n: 5, k: 12 });
    rod(g, [0, 1.9, 9.2], [0, F - 0.4, 11.0], 0.15, C.steel, { m: gl, n: 10 }); plate(g, [0, F - 0.34, z1 + 0.05], { back: true });
    if (!load) for (let i = 0; i < 9; i++) box(g, 0.7, 0.03, L - 0.3, [(i - 4) * 0.74, F + 0.05, zm], [0x7d6a54, 0x6f5d48, 0x89745b][i % 3], { b: 0 });
  }
  if (load) { // paddy heaped over the boards
    const nx = hi ? 18 : 6, nz = hi ? 26 : 8, f = (u, v) => { const e = (1 - Math.abs(u) ** 2.2) * (1 - Math.abs(v) ** 3.4), x = u * (X - 0.06), z = zm + v * (L / 2 - 0.07); return [x, F + H - 0.12 + 1.75 * e ** 0.8 + (hi ? 0.07 * e * (Math.sin(x * 3.1 + z * 1.3) + Math.sin(z * 2.7 - x)) : 0), z]; };
    const h = grid(f, lin(-1, 1, nx), lin(-1, 1, nz), { about: [0, 0, zm] }), p = h.attributes.position, uv = h.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.2, (p.getZ(i) + p.getY(i) * 0.6) / 2.2); part(g, h, paddy());
  }
}

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const g = new THREE.Group(), hi = !lod; tractor(g, hi);
  if (variant !== 'tractor only') trolley(g, hi, variant === 'with paddy trolley', rng(seed));
  return centre(weather(finish(g, 'tractor'), { h: 3.4, k: 0.62, top: 0.12 }));
}
