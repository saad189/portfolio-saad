// The painted truck: bonneted cab, carved crown (taj), panelled wooden body, chains.
import * as THREE from 'three';
import { rng, matte, part, finish } from './kit.js';
import { C, ART, art, atlas, artPlane, gloss, glass, lin, mix, smooth, seg, grid, patch, seam, shell, glasshouse, both, box, rod, pipe, cylX, cylZ, ball, roundLamp, plate, putWheel, sack, weather, centre } from './_wheels.js';

export const variants = ['paddy sacks', 'empty', 'tarpaulin', 'white sacks'];
const CAB = [0xb01c22, 0x14663f, 0x1b4795, 0xc4571a], GOLD = 0xf0b323;

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const hi = !lod, g = new THREE.Group(), R = rng(seed * 77 + 5), cab = CAB[R() * CAB.length | 0], gl = gloss(), trim = cab === CAB[3] ? 0x14663f : cab === CAB[0] ? 0x14663f : 0xb01c22;
  const RW = 1.72, FZ = -11.1, RZ = [6.9, 10.75];
  // ---------- cab
  const B = shell({ zf: -14.35, zr: -6.55, W: 3.5, ef: 1.15, er: 0.3, nf: 2.5, nr: 5, sill: 2.35, crown: 0.2, wheels: [{ z: FZ, y: RW, R: 2.05 }], flare: 0.16,
    T: z => 5.75 + 0.75 * smooth(-14.8, -11.4, z), r: z => 0.95 - 0.7 * smooth(-13.2, -11, z), side: y => 1 - 0.035 * ((y - 4.2) / 1.9) ** 2, leanF: y => 0.5 * Math.max(0, (y - 4.4) / 1.4) ** 2 });
  const { S, P, uz, about } = B, A = { about }, K = glasshouse({ y0: 6.38, y1: 8.35, belt: { z0: -12.35, z1: -6.65, w: 3.32 }, roof: { z0: -11.7, z1: -6.75, w: 3.12 }, n: 7, crown: 0.2, bulge: 0.02 });
  part(g, B.geo(hi, 7, [0, 0.18, 0.35, 0.43, 0.51, 0.6, 0.72, 0.86, 1]), gl, { color: cab }); part(g, B.under(hi), matte(), { color: C.black });
  part(g, K.glass(false), glass()); part(g, K.roof(hi, 0.88, 20), gl, { color: cab });
  both(g, K.pillar(-0.9, -0.7, 0, 0.92, hi), gl, cab); both(g, K.pillar(0.16, 0.95, 0, 0.92, hi), gl, cab); rod(g, [0, 6.35, -12.38], [0, 8.2, -11.76], 0.075, cab, { m: gl, n: 4 }); part(g, K.pillar(0.95, Math.PI - 0.95, 0, 0.92, false), gl, { color: cab });
  const wrap = (u0, u1, y0, y1, cell, n = 6, o) => { const a = atlas(patch(P, lin(u0, u1, hi ? n : 1), lin(y0, y1, hi ? 3 : 1), { ...A, edge: false, off: 0.02 }), ART[cell], o); part(g, a, art()); part(g, a.clone(), art(), { scale: [-1, 1, 1] }); };
  wrap(uz(-9.0), uz(-6.85), 4.05, 5.9, 'door'); wrap(-0.42, uz(-9.35), 4.5, 5.3, 'vine', 10, { part: 0.18 });
  // ---------- crown
  const y0 = 8.35, zc = -12.75, X = 3.95, top = t => 11.35 + 1.2 * Math.exp(-((t / 0.3) ** 2)) + 0.75 * Math.exp(-(((t - 0.9) / 0.17) ** 2)) + 0.25 * Math.exp(-(((t - 0.52) / 0.1) ** 2)), lean = y => 0.95 * ((y - y0) / 4.2) ** 1.3;
  const front = (x, v, d = 0) => { const t = Math.abs(x) / X, y = mix(y0, top(t), v); return [x * (1 - d * 0.03), y, zc + 1.1 * t ** 5 - lean(y) + d]; };
  const wt = k => mix(top(1), 9.75, smooth(0, 0.85, k) * 0.86 + k * 0.14) + (hi ? 0.16 * Math.abs(Math.sin(k * Math.PI * 4)) * (1 - k) : 0), wing = (k, v, d = 0) => { const y = mix(y0, wt(k), v); return [X - d, y, mix(zc + 1.1, -6.05, k) - lean(y) * (1 - k)]; };
  const fx = lin(-X, X, hi ? 32 : 10), fv = lin(0, 1, hi ? 3 : 1), wk = lin(0, 1, hi ? 16 : 4), cA = { about: [0, 10, -8] };
  const planar = (geo, cell, ax, a, b, ya, yb) => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getComponent(i, ax) - a) / (b - a), (p.getY(i) - ya) / (yb - ya)); return atlas(geo, ART[cell]); };
  part(g, planar(grid((x, v) => front(x, v), fx, fv, cA), 'crown', 0, -X, X, y0, 12.75), art());
  part(g, grid((x, v) => front(x, v, 0.16), fx, hi ? [0, 0.5, 1] : [0, 1], { ...cA, flip: true }), gl, { color: trim });
  const wg = planar(grid((k, v) => wing(k, v), wk, fv, cA), 'wing', 2, -13, -6, y0, 12.2); part(g, wg, art()); part(g, wg.clone(), art(), { scale: [-1, 1, 1] }); both(g, grid((k, v) => wing(k, v, 0.16), wk, hi ? [0, 0.5, 1] : [0, 1], { ...cA, flip: true }), gl, trim);
  box(g, 7.9, 0.2, 5.6, [0, y0 - 0.02, -8.86], trim, { m: gl, b: hi ? 0.05 : 0 });
  // ---------- body
  const Z0 = -6.05, Z1 = 14.6, n = 7, dz = (Z1 - Z0) / n, F = 4.1, cells = ['peacock', 'star', 'roses', 'lake'], L = Z1 - Z0, zm = (Z0 + Z1) / 2;
  box(g, 7.7, 0.24, L, [0, F - 0.1, zm], 0x6e4c2c, { b: 0 });
  const wood = i => [0x9a7247, 0x86603a, 0xa57d50, 0x7b5733][(i * 7 + 3) % 4];
  for (const s of [-1, 1]) {
    const ry = [0, s * Math.PI / 2, 0], x = s * 3.86;
    box(g, 0.14, 3.15, L, [x - s * 0.02, F + 1.42, zm], 0x7d5a36, { b: 0 });
    for (let i = 0; i < n; i++) artPlane(g, cells[(i + (s > 0 ? 0 : 2)) % 4], dz - 0.24, 2.5, [x + s * 0.06, F + 1.5, Z0 + dz * (i + 0.5)], ry);
    artPlane(g, 'vine', L, 0.42, [x + s * 0.075, F + 2.95, zm], ry, { part: 1 }); artPlane(g, 'chevron', L, 0.44, [x + s * 0.075, F + 0.02, zm], ry);
    [7.62, 8.27, 8.92].forEach((y, i) => { box(g, 0.13, 0.36, L, [x, y, zm], [0xc33a22, wood(1), 0x1a6a45][i], { m: i === 1 ? matte() : gl, b: 0 }); if (hi) box(g, 0.02, 0.07, L - 0.1, [x + s * 0.066, y, zm], i === 1 ? 0xc33a22 : GOLD, { m: gl, b: 0 }); });
    for (let i = 0; i <= n; i += hi ? 1 : n) { box(g, 0.24, 5.5, 0.24, [x + s * 0.04, F + 2.45, Z0 + dz * i + (i === 0 ? 0.12 : i === n ? -0.12 : 0)], cab, { m: gl, b: 0 }); if (hi && variant !== 'tarpaulin') ball(g, 0.15, [x + s * 0.04, F + 5.26, Z0 + dz * i + (i === 0 ? 0.12 : i === n ? -0.12 : 0)], GOLD, { m: gl, n: 5 }); }
    box(g, 0.2, 0.2, L, [x + s * 0.04, 9.28, zm], trim, { m: gl, b: hi ? 0.04 : 0 });
  }
  box(g, 7.6, 5.4, 0.14, [0, F + 2.6, Z0 + 0.1], 0x7d5a36, { b: 0 });
  box(g, 7.6, 3.2, 0.16, [0, F + 1.45, Z1 - 0.1], 0x7d5a36, { b: 0 }); artPlane(g, 'tail', 7.4, 3.05, [0, F + 1.45, Z1 + 0.0], [0, 0, 0]);
  [7.62, 8.27, 8.92].forEach((y, i) => box(g, 7.6, 0.36, 0.13, [0, y, Z1 - 0.1], [0xc33a22, wood(2), 0x1a6a45][i], { m: i === 1 ? matte() : gl, b: hi ? 0.03 : 0 }));
  // ---------- chassis, bumper, wheels
  for (const x of [-1.45, 1.45]) box(g, 0.3, 0.62, 27.6, [x, 3.35, 0.4], C.chassis, { b: hi ? 0.04 : 0 });
  box(g, 7.7, 0.85, 0.45, [0, 2.15, -14.72], trim, { m: gl, b: hi ? 0.09 : 0 }); artPlane(g, 'chevron', 7.4, 0.56, [0, 2.15, -14.953], [0, Math.PI, 0], { part: 0.5 });
  const wh = { R: RW, W: 0.88, rim: 0.6, style: 'truck', hi, n: 20, color: 0xc7332b };
  for (const s of [-1, 1]) {
    putWheel(g, [s * 3.02, RW, FZ], { ...wh, W: 0.84 });
    for (const z of RZ) { putWheel(g, [s * (hi ? 3.32 : 2.85), RW, z], { ...wh, W: hi ? 0.84 : 1.8, grooves: false }); if (hi) putWheel(g, [s * 2.36, RW, z], { ...wh, W: 0.84, plain: true, n: 14 }); }
  }
  if (hi) {
    // crown edge, corner posts, fringe
    pipe(g, lin(-X, X, 24).map(x => { const p = front(x, 1, 0.08); return [p[0], p[1] + 0.02, p[2]]; }), 0.085, GOLD, { m: gl, n: 4, k: 26 });
    for (const s of [-1, 1]) { pipe(g, lin(0, 1, 16).map(k => { const p = wing(k, 1, 0.08); return [s * p[0], p[1] + 0.02, p[2]]; }), 0.085, GOLD, { m: gl, n: 4, k: 16 }); pipe(g, lin(0, 1, 4).map(v => { const p = front(X, v, 0.06); return [s * X, p[1], p[2]]; }), 0.11, GOLD, { m: gl, n: 5, k: 4 }); }
    for (const x of [-X * 0.9, -X * 0.52, 0, X * 0.52, X * 0.9]) { const p = front(x, 1, 0.08), r = x ? 0.13 : 0.17; ball(g, r, [x, p[1] + 0.12, p[2]], 0xc33a22, { m: gl, n: 6 }); rod(g, [x, p[1] + 0.2, p[2]], [x, p[1] + (x ? 0.42 : 0.46), p[2]], 0.07, GOLD, { m: gl, n: 4, r2: 0.005, cap: false }); }
    const fr = grid((x, v) => { const p = front(x, 0); return [p[0], y0 + 0.08 - v * 0.62, p[2] - 0.03]; }, lin(-X, X, 24), [1, 0], cA); part(g, atlas(fr, ART.tassel, { part: 0.4 }), art());
    for (const x of [-3, -1.5, 0, 1.5, 3]) { const p = front(x, 0.1); roundLamp(g, [x, p[1] - 0.02, p[2] - 0.05], 0.13, { lens: x ? C.amber : 0x2a9a4a, n: 6 }); }
    for (let i = 0; i < 9; i++) box(g, 0.04, 0.12, 0.05, [mix(-3.4, 3.4, i / 8), y0 + 0.6, -7.1], GOLD, { b: 0 });
    // grille: surround and bars
    part(g, patch(P, lin(-1.36, -0.64, 10), [3.15, 5.0], { ...A, off: 0.03 }), gl, { color: C.chrome }); part(g, patch(P, lin(-1.33, -0.67, 10), [3.25, 4.9], { ...A, off: 0.045 }), matte(), { color: C.black });
    for (const y of [3.45, 3.78, 4.11, 4.44, 4.72]) part(g, patch(P, lin(-1.33, -0.67, 8), [y - 0.055, y + 0.055], { ...A, off: 0.075, edge: false }), gl, { color: y === 4.11 ? 0xc33a22 : C.chrome });
    for (const s of [-1, 1]) { const p = P(-0.5, 3.95), x = s * 2.72; roundLamp(g, [x, 3.95, p[2] - 0.02], 0.42, { n: 16 }); roundLamp(g, [s * 3.1, 3.28, P(-0.42, 3.28)[2] - 0.02], 0.15, { lens: C.amber, n: 8 }); roundLamp(g, [s * 1.7, 2.75, -14.8], 0.2, { lens: 0xf3d56a, n: 8 }); }
    // bonnet lines, doors, handles, steps
    const line = p => both(g, seam(S, p, { ...A, w: 0.05, off: 0.03 }), matte(), C.black), wall = p => both(g, seam(P, p, { ...A, w: 0.05, off: 0.02 }), matte(), C.black);
    line(seg([-0.55, 0.36], [uz(-12.4), 0.36], 7)); wall([[uz(-9.55), 6.2], [uz(-9.55), 3.6]].flatMap((q, i, a) => i ? seg(a[0], q, 5) : [q])); wall(seg([uz(-6.8), 6.2], [uz(-6.8), 2.5], 5)); wall(seg([uz(-9.0), 2.55], [uz(-6.8), 2.55], 4));
    part(g, patch(K.G, lin(0, Math.PI * 2, 20), [0, 0.06], { about: K.about, off: 0.03, edge: false }), gl, { color: GOLD });
    for (const s of [-1, 1]) {
      box(g, 0.1, 0.1, 0.5, [s * 3.5, 6.02, -9.15], C.chrome, { m: gl }); box(g, 0.75, 0.1, 1.7, [s * 3.2, 2.0, -7.9], C.chrome, { m: gl }); for (const z of [-8.5, -7.3]) rod(g, [s * 3.2, 2.05, z], [s * 3.0, 2.6, z], 0.04, C.iron, { n: 5 });
      // big mirrors on arms
      rod(g, [s * 3.2, 8.0, -11.2], [s * 4.0, 7.95, -12.0], 0.035, C.chrome, { m: gl, n: 5 }); rod(g, [s * 3.35, 6.5, -11.4], [s * 4.0, 6.75, -12.0], 0.035, C.chrome, { m: gl, n: 5 }); rod(g, [s * 4.0, 6.6, -12.0], [s * 4.0, 8.0, -12.0], 0.035, C.chrome, { m: gl, n: 5 });
      box(g, 0.48, 0.85, 0.1, [s * 4.0, 7.35, -12.03], 0xc33a22, { m: gl }); part(g, new THREE.PlaneGeometry(0.4, 0.74), glass(), { at: [s * 4.0, 7.35, -11.975] });
      rod(g, [s * 1.45 - 0.9, 6.62, -12.4], [s * 1.45 + 0.5, 7.0, -12.27], 0.03, C.black, { n: 4 });
      // whip flags on the bumper ends
      rod(g, [s * 3.7, 2.5, -14.7], [s * 3.78, 4.4, -14.8], 0.035, C.chrome, { m: gl, n: 5 }); ball(g, 0.1, [s * 3.78, 4.45, -14.8], 0xc33a22, { m: gl, n: 6 });
    }
    plate(g, [0, 2.75, -14.9], { w: 1.4, h: 0.42 });
    // chains with heart-drops along the bumper and the skirts
    const link = new THREE.OctahedronGeometry(1, 0), chain = (x, y, z, k, c) => { for (let i = 0; i < k; i++) part(g, link.clone(), gl, { at: [x, y - i * 0.17, z], scale: i % 2 ? [0.02, 0.11, 0.05] : [0.05, 0.11, 0.02], color: 0xa9abab }); part(g, link.clone(), gl, { at: [x, y - k * 0.17 - 0.03, z], scale: [0.09, 0.13, 0.04], color: c }); };
    for (let i = 0; i < 17; i++) chain(mix(-3.7, 3.7, i / 16), 1.68, -14.78, 3 + (Math.abs(i - 8) % 4 === 0 ? 1 : 0), [GOLD, 0xc33a22, 0x2a9a6a][i % 3]);

    // skirts, tank, battery, spare, axles, springs
    for (const s of [-1, 1]) {
      box(g, 0.1, 0.66, 9.9, [s * 3.78, 2.92, -0.4], trim, { m: gl }); artPlane(g, 'tassel', 9.7, 0.6, [s * 3.835, 2.92, -0.4], [0, s * Math.PI / 2, 0], { part: 0.65 }); for (const z of [-4.8, -0.4, 4.2]) rod(g, [s * 3.7, 3.2, z], [s * 3.6, 3.95, z], 0.05, C.iron, { n: 5 });
      for (const z of [FZ, ...RZ]) { box(g, 0.3, 0.14, 3.0, [s * 1.62, 2.2, z], C.iron); box(g, 0.3, 0.12, 2.0, [s * 1.62, 2.08, z], C.chassis); }
      box(g, 1.5, 1.7, 0.05, [s * 2.85, 2.15, 13.0], C.dark, { b: 0 }); artPlane(g, 'star', 1.4, 1.4, [s * 2.85, 2.2, 13.03], [0, 0, 0]);
      roundLamp(g, [s * 3.3, 3.45, Z1 + 0.02], 0.2, { lens: C.red, dir: 1, n: 8 }); roundLamp(g, [s * 2.75, 3.45, Z1 + 0.02], 0.16, { lens: C.amber, dir: 1, n: 8 });
      rod(g, [s * 0.4, F + 0.4, Z1 + 0.1], [s * 0.4, F + 2.6, Z1 + 0.1], 0.05, C.chrome, { m: gl, n: 5 }); ball(g, 0.12, [s * 0.4, F + 1.5, Z1 + 0.12], C.chrome, { m: gl, n: 6 });
    }
    cylZ(g, 0.72, 3.4, [2.75, 2.75, -2.4], 0x8f9396, { m: gl, n: 14 }); for (const z of [-3.4, -1.4]) cylZ(g, 0.745, 0.14, [2.75, 2.75, z], C.dark, { n: 14 }); box(g, 1.3, 1.2, 1.8, [-2.8, 2.75, -3.4], C.dark);
    for (const z of [FZ, ...RZ]) { cylX(g, 0.2, 5.4, [0, RW, z], C.chassis, { n: 8 }); if (z > 0) ball(g, 0.62, [0, RW, z], C.chassis, { n: 10 }); } rod(g, [0, 2.6, -8], [0, RW, 6.9], 0.13, C.iron); box(g, 7.6, 0.5, 0.35, [0, 3.0, Z1 - 0.35], trim, { m: gl }); artPlane(g, 'diamond', 7.4, 0.4, [0, 3.0, Z1 - 0.17], [0, 0, 0], { part: 0.6 });
    for (let i = 0; i < 9; i++) box(g, 0.78, 0.05, L - 0.4, [(i - 4) * 0.82, F + 0.05, zm], [0xb48a58, 0x8a6238, 0xa67a48][i * 2 % 3], { b: 0 });
    if (variant === 'empty') { for (const y of [4.95, 5.7, 6.45]) for (const s of [-1, 1]) box(g, 0.03, 0.05, L - 0.4, [s * 3.76, y, zm], 0x3d2a18, { b: 0 }); for (let i = 0; i < 7; i++) box(g, 7.4, 0.05, 0.03, [0, 4.95 + i * 0.72, Z0 + 0.18], 0x3d2a18, { b: 0 }); }
  }
  // ---------- load
  if (variant.endsWith('sacks')) {
    const white = variant === 'white sacks', nx = 4, nz = 7, sx = 7.35 / nx, sz = (L - 0.5) / nz, col = () => (white ? [0xe9e4d6, 0xdcd7c8, 0xf0ece0, 0xe2ddce] : [0xb8955f, 0xa98450, 0xc3a26c, 0xb08a52])[R() * 4 | 0];
    part(g, new THREE.BoxGeometry(6.9, 5.4, L - 1, 1, 1, nz), matte(), { at: [0, F + 2.75, zm], color: white ? 0xcfcabc : 0x7a5f38 });
    // two layers on top; of those below only the row at the tail, seen when the tail board is down (js/work.js of the compound)
    if (hi) for (const k of [2, 3, 1, 0, -1, -2, -3, -4]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (k < 2 ? j < nz - 1 : k < 3 && i && i < nx - 1 && j < nz - 1) continue; part(g, sack(sz * 1.06, sx * 1.06, 1.05, i + j * 3 + k, k < 3 ? 3 : 5), matte(), { at: [(i - 1.5) * sx * (k < 3 ? 1 : 0.97) + (R() - 0.5) * 0.12, 7.6 + k * 0.78 + (k === 3 && i % 3 ? 0.12 : 0), Z0 + 0.3 + sz * (j + 0.5) + (R() - 0.5) * 0.14], rot: [(R() - 0.5) * 0.05, (R() - 0.5) * 0.12, (R() - 0.5) * 0.06], color: col() }); }
    else part(g, grid((x, z, i, j) => [x, i % 6 && j % 7 ? 10.0 + (i % 2 ? 0.2 : 0) : 9.1, z], lin(-3.6, 3.6, 6), lin(Z0 + 0.3, Z1 - 0.3, 7), { about: [0, 0, zm] }), matte(), { color: col });
  } else if (variant === 'tarpaulin') {
    const tz = lin(Z0 + 0.15, Z1 + 0.12, hi ? 29 : 6), ta = lin(-1, 1, hi ? 14 : 6), col = 0x4d5a3a;
    const T = (a, z) => { const e = Math.min(1, Math.min(z - Z0 - 0.15, Z1 + 0.12 - z) / 1.3), k = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)), lump = hi ? 0.1 * Math.sin(z * 2.15) * Math.cos(a * 9) + 0.07 * Math.sin(z * 5 + a * 4) : 0, s = Math.abs(a), H = 9.35 + (1.75 + lump) * k;
      if (s > 0.72) { const f = (s - 0.72) / 0.28; return [Math.sign(a) * (4.13 + 0.07 * f + (hi ? 0.05 * f * Math.sin(z * 6.2) : 0)), mix(9.62, 7.75 + (hi ? 0.12 * Math.sin(z * 2.1) : 0), f), z]; }
      const x = a / 0.72; return [x * 4.13, mix(9.62, H + 0.15, 1 - Math.abs(x) ** 3.2), z]; };
    part(g, grid((z, a) => T(a, z), tz, ta, { about: [0, 8, zm] }), matte(), { color: p => hi && Math.sin(p.z * 2.15) * Math.cos(p.x * 2) < -0.6 ? 0x434f32 : col });
    for (const [z, d] of [[Z0 + 0.15, -1], [Z1 + 0.12, 1]]) part(g, grid((a, v) => { const q = T(a, z); return [q[0], v ? q[1] : 7.7, z + d * 0.02 * (1 - v)]; }, lin(-1, 1, 12), [0, 1], { about: [0, 8, zm] }), matte(), { color: 0x455133 });
    if (hi) for (let i = 0; i < 7; i++) { const z = Z0 + dz * (i + 0.5); pipe(g, lin(-1, 1, 14).map(a => { const q = T(a, z), o = Math.abs(a) > 0.72 ? 0.05 : 0; return [q[0] + Math.sign(a) * o, q[1] + (o ? 0 : 0.05), z]; }), 0.045, 0xd9c9a0, { n: 3, k: 20 }); for (const s of [-1, 1]) rod(g, [s * 4.24, 7.75, z], [s * 3.98, 4.0, z + (i % 2 ? 1.2 : -1.2)], 0.035, 0xd9c9a0, { n: 4 }); }
  }
  return centre(weather(finish(g, 'truck'), { h: 3.6, k: 0.6, top: 0.08 }));
}
