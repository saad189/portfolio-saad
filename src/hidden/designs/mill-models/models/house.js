// Punjab farm house, 36 × 30 ft: plastered front with a veranda, bare brick behind, flat roof reached by an outside stair.
import * as THREE from 'three';
import { finish, rng } from './kit.js';
import { drift } from './_surfaces.js';
import { builder } from './_building.js';

export const variants = ['one storey', 'two storey'];
const PI = Math.PI;

export function build({ variant = 'one storey', lod = 0, seed = 1 } = {}) {
  const b = builder(lod), far = b.far, r = rng(seed), two = variant === 'two storey', PL = 1.5, CEIL = 12.4, ROOF = 13.1, W = 32, D = 30, CX = -2;
  const wall = two ? 'plasterGreen' : 'plasterCream', trim = two ? 0x9a5a44 : 0xa9583f, door = two ? 0x7a3b2e : 0x2f7f86, win = two ? 0x6d3a2c : 0x2c6f78, white = 'plasterWhite', pale = 0xf4ead6;
  b.box('concrete', [W + 6.5, .35, D + 3], [CX + 1.6, 0, 0], { color: drift(.2, 30), bev: .1 });
  // plinth, two steps up to the veranda
  b.box('brick', [W + .5, PL - .15, D + .5], [CX, 0, 0]); b.box('concrete', [W + .8, .2, D + .8], [CX, PL - .18, 0], { bev: .06, color: 0xe6ded0 });
  [[0, 2.4, .5], [.5, 1.2, .5]].forEach(([y, d, h]) => b.box('concrete', [7, h, d], [-10, y + .1, -D / 2 - .4 - d / 2], { bev: .06 }));

  const S = b.sides(W, D, 0, CX), H = CEIL, y0 = PL;
  const dress = (f, x0, x1, holes, top = CEIL, low = y0) => { f.dirt('splash', { x0, x1, y0: low, y1: low + 3.6, holes, off: x0 * 3 + x1 }); f.dirt('drip', { x0, x1, y0: top - 5.5, y1: top, holes, off: x1 * 2 }); };
  const W45 = (x, y = 4.6, w = 4.4, h = 4.8) => ({ x, y, w, h });
  // front room (right of the veranda as you leave the house), its side to the veranda, and the wall behind the veranda
  { const f = S.front, hs = [W45(26, 4.6, 5.4)]; f.wall(wall, { x0: 20, x1: W, y0, y1: H, holes: hs }); f.window(hs[0], { color: win, shade: 2, cols: 3, band: [white, pale] }); dress(f, 20, W, hs);
    [20.35, W - .35].forEach(x => f.box(white, [1, H - y0, .22], [x, y0, -.06], { color: trim })); f.box(white, [12, 1.3, .16], [26, y0, -.05], { color: trim }); }
  { const f = b.frame(2, 0, -7, PI / 2), hs = [{ x: 4, y: y0, w: 3.4, h: 7.2 }]; f.wall(wall, { x0: 0, x1: 7.2, y0, y1: H, holes: hs }); f.door(hs[0], { color: door }); f.dirt('splash', { x1: 7.2, y0, y1: y0 + 3, holes: hs }); }
  { const f = b.frame(-18, 0, -7), hs = [{ x: 7.6, y: y0, w: 4, h: 7.4 }, W45(14.6), W45(2.9, 4.6, 3)]; f.wall(wall, { x1: 20, y0, y1: H, holes: hs, off: 5 }); f.door(hs[0], { color: door }); f.window(hs[1], { color: win, stain: false, band: [white, pale] }); f.window(hs[2], { color: win, stain: false, band: [white, pale] }); f.dirt('splash', { x1: 20, y0, y1: y0 + 3.4, holes: hs });
    f.box(white, [4.9, .4, .2], [7.6, y0 + 7.45, -.08], { color: pale }); }
  // right side plastered, with the stair against it; back and left are bare brick
  { const f = S.right, hs = [W45(4.2, 4.6, 3.6)]; f.wall(wall, { x0: .75, x1: D, y0, y1: H, holes: hs, off: 3 }); f.window(hs[0], { color: win, shade: 1.6 }); dress(f, .75, D, hs); }
  { const f = S.back, hs = [W45(6), W45(17, 6.6, 2.4, 2.4), W45(26)]; f.wall('brick', { x0: .75, x1: W, y0, y1: H, holes: hs }); hs.forEach(h => f.window(h, { color: win, shade: h.w > 3 ? 1.6 : 0 })); dress(f, 0, W, hs); f.downpipe(12, CEIL - 1, .5, { color: 0x9aa39f, r: .16 }); f.downpipe(21.5, CEIL - 1, .5, { color: 0x6f5a4a, r: .2 }); }
  { const f = S.left, hs = [W45(7), W45(16)]; f.wall('brick', { x0: .75, x1: 21.25, y0, y1: H, holes: hs }); hs.forEach(h => f.window(h, { color: win, shade: 1.6 })); dress(f, 0, 22, hs); [0, 21.6].forEach(x => f.box('concrete', [.8, H - y0, .1], [x + .4, y0, -.04])); }
  // veranda columns and beam
  { const f = S.front; [.7, 6.8, 13.2].forEach(x => { f.box(white, [1.7, .7, 1.7], [x + .2, y0, .85], { color: trim, bev: .1 }); f.box(white, [1.15, 7.6, 1.15], [x + .2, y0 + .7, .85], { bev: .12, color: pale }); f.box(white, [1.8, .45, 1.8], [x + .2, 9.75, .85], { bev: .14, color: trim }); f.dirt('splash', { x0: x - .35, x1: x + .75, y0: y0 + .7, y1: 4.4, z: .25, off: x * 3 }); });
    f.wall(wall, { x1: 20, y0: 10.2, y1: H, t: 1.1, z: .3 }); S.left.wall(wall, { x0: 22, x1: 29.7, y0: 10.2, y1: H, t: 1.1, z: .3 }); f.dirt('drip', { x1: 20, y0: 10.2, y1: H, z: .27 });
    if (!far) { f.box(white, [20, .25, .2], [10, 10.15, .25], { color: trim }); f.box('steel', [.16, .16, .16], [10, CEIL - .3, 4]); f.cyl('steel', .1, 1.1, [10, CEIL - 1.3, 4], { seg: 6, color: 0xe9e4d4 }); [0, 1, 2].forEach(i => f.box('steel', [4.6, .05, .5], [10 + Math.cos(i * 2.1) * 1.2, CEIL - 1.4, 4 + Math.sin(i * 2.1) * 1.2], { rot: [0, -i * 2.1, 0], color: 0xcfc9b8 })); } }
  b.box(white, [W - 1, .3, D - 1], [CX, CEIL - .3, 0], { color: 0xe8e0d0 });

  // roof slab with a painted edge, parapet with openwork over the veranda
  const roofOver = (p, w, d, y, cx, cz) => { p.box('concrete', [w + 2.4, ROOF - CEIL, d + 2.4], [cx, y, cz], { bev: .08, color: drift(.2, 24, 0xf0e8da) }); p.sides(w + 2.4, d + 2.4, y, cx, cz).front.box(white, [w + 2.4, .5, .12], [(w + 2.4) / 2, .1, -.03], { color: trim }); p.sides(w + 2.4, d + 2.4, y, cx, cz).right.box(white, [d + 2.4, .5, .12], [(d + 2.4) / 2, .1, -.03], { color: trim }); };
  roofOver(b, W, D, CEIL, CX, 0);
  const parapet = (f, x0, x1, base, h, { gaps, m = wall, t = .6 } = {}) => {
    const hs = gaps && !far ? Array.from({ length: Math.floor((x1 - x0 - 2) / 1.25) }, (_, i) => ({ x: x0 + 1.6 + i * 1.25, y: base + .8, w: .62, h: 1.25, arch: 'point' })) : [];
    f.wall(m, { x0, x1, y0: base, y1: base + h, t, holes: hs, off: x0 + base }); f.coping('concrete', x0, x1, base + h, t, { over: .14, h: .26 }); if (far && gaps) f.box(white, [x1 - x0 - 2, 1.2, .1], [(x0 + x1) / 2, base + .8, -.03], { color: 0xa79a84 });
    f.dirt('drip', { x0, x1, y0: base, y1: base + h, off: x0 + h * 3 + base }); };
  const P = b.sides(W, D, 0, CX); parapet(P.front, 0, 20, ROOF, 2.8, { gaps: true }); parapet(P.front, 20.3, W, ROOF, 2.8); parapet(P.right, .6, D - 3.6, ROOF, 2.8); parapet(P.left, .6, D - .6, ROOF, 2.8, { m: 'brick' }); parapet(P.back, 0, W, ROOF, 2.8, { m: 'brick' });
  if (!far) [[0, .6], [20.2, .7], [W - .5, .7]].forEach(([x, w]) => P.front.box(white, [w + .6, 3.3, 1.1], [x + .2, ROOF, .25], { color: pale, bev: .1 }));

  // outside stair on the right: solid steps, sloping side wall with an arched store under it
  { const n = 18, run = 15.4 / n, rise = ROOF / n, z0 = -3.6, x = 16; if (!far) for (let i = 0; i < n; i++) b.box('concrete', [3.4, .5, run + .12], [x - .1, rise * (i + 1) - .5, z0 + run * (i + .5)], { bev: .03 });
    b.box('concrete', [3.6, .5, 3.4], [x - .1, ROOF - .5, z0 + 15.4 + 1.6]);
    const f = b.frame(18, 0, z0, -PI / 2), L = 18.6, V2 = (a, c) => new THREE.Vector2(a, c), q = new THREE.Shape([V2(-.4, 0), V2(L, 0), V2(L, ROOF + 2.8), V2(15, ROOF + 2.8), V2(-.4, 3.1)]);
    if (!far) { const h = []; for (let i = 0; i <= 10; i++) h.push(V2(13.4 - Math.cos(i / 10 * PI) * 3, 4.4 + Math.sin(i / 10 * PI) * 3)); q.holes.push(new THREE.Path([V2(10.4, .4), ...h, V2(16.4, .4)])); }
    f.add(wall, new THREE.ExtrudeGeometry(q, { depth: .55, bevelEnabled: false })); f.dirt('splash', { x0: -.4, x1: L, y0: 0, y1: 3, holes: [{ x: 13.4, y: 0, w: 6, h: 7 }], off: 3 }); f.dirt('drip', { x0: 15, x1: L, y0: ROOF - 4, y1: ROOF + 2.8, off: 9 });
    const a = Math.atan2(ROOF - .3, 15.4); f.box('concrete', [15.4 / Math.cos(a) + .2, .24, .85], [7.3, (3.1 + ROOF + 2.8) / 2 - .05, .27], { rot: [0, 0, a], bev: .06 }); f.box('concrete', [L - 14.9, .24, .85], [(L + 15) / 2, ROOF + 2.8, .27], { bev: .06 });
    if (far) { b.box(wall, [3.4, ROOF - .5, 3.4], [x - .1, 0, z0 + 17]); b.bar('concrete', [x - .1, .1, z0], [x - .1, ROOF - .3, z0 + 15.4], 3.4, .3); } else { b.box('brick', [3.2, 7, .4], [x - .2, .3, 13.6], { color: 0x8a7a6c }); for (let i = 0; i < 9; i++) b.bar('wood', [15 + r() * .6, .6 + Math.floor(i / 3) * .5, 7.6 + (i % 3) * .5], [17 + r() * .6, .6 + Math.floor(i / 3) * .5, 7.7 + (i % 3) * .5], .42, .42, { round: true, color: 0xc9b69c }); } }

  // upper storey
  let top = ROOF; if (two) {
    const w = 23, d = 17.5, cx = 1.5 - 1, cz = 5.6, base = ROOF, ceil = ROOF + 10, U = b.sides(w, d, 0, cx, cz); top = ceil + .7;
    const sets = { front: [{ x: 5, y: base, w: 3.6, h: 7.2 }, W45(12, base + 3), W45(18.6, base + 3)], right: [W45(5.5, base + 3)], back: [W45(6, base + 3), W45(17, base + 3)], left: [W45(9, base + 3)] };
    Object.entries(U).forEach(([k, f], i) => { const L = i < 2 ? w : d, hs = sets[k], m = k === 'back' || k === 'left' ? 'brick' : wall; f.wall(m, { x0: i < 2 ? 0 : .75, x1: i < 2 ? L : L - .75, y0: base, y1: ceil, holes: hs, off: i * 4 }); hs.forEach(h => h.y === base ? (f.door(h, { color: door }), f.box('concrete', [5, .3, 2.2], [h.x, base + 7.7, -1], { bev: .06 })) : f.window(h, { color: win, shade: 1.7, band: m === wall ? [white, pale] : undefined })); dress(f, 0, L, hs, ceil, base); });
    [[0, 0], [w - .1, 0]].forEach(([x]) => U.front.box(white, [.9, ceil - base, .2], [x, base, -.06], { color: trim }));
    roofOver(b, w, d, ceil, cx, cz); const Q = b.sides(w, d, 0, cx, cz); parapet(Q.front, 0, w, top, 2.2, { gaps: true }); parapet(Q.right, .6, d - .6, top, 2.2); parapet(Q.left, .6, d - .6, top, 2.2, { m: 'brick' }); parapet(Q.back, 0, w, top, 2.2, { m: 'brick' });
    if (!far) { const l = b.frame(cx - w / 2, 0, cz + 4, PI / 2); [-.8, .8].forEach(x => l.bar('steel', [x, base, -1.6], [x, top + 3.4, -.5], .12, .12, { color: 0x6b4a38 })); for (let i = 1; i < 14; i++) { const t = i / 14; l.bar('steel', [-.8, base + t * 14.1, -1.6 + t * 1.1], [.8, base + t * 14.1, -1.6 + t * 1.1], .1, .1, { color: 0x6b4a38 }); } }
  }
  // water tank on brick legs, with its pipes
  { const x = two ? 6 : 8.5, z = two ? 10.5 : 10, y = top; [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([i, j]) => b.box('brick', [.9, 2.6, .9], [x + i, y, z + j])); b.box('concrete', [4.9, .35, 4.9], [x, y + 2.6, z], { bev: .05 });
    const pr = [[0, 0], [2.05, 0]]; for (let i = 0; i < (far ? 1 : 5); i++) pr.push([2.05, .25 + i * .8], [2.15, .4 + i * .8], [2.15, .75 + i * .8], [2.05, .9 + i * .8]); pr.push([2.05, 4.3], [1.5, 4.9], [.75, 5.1], [.75, 5.4], [0, 5.45]); b.lathe('steel', pr, [x, y + 2.95, z], { seg: 18, color: two ? 0x3d4448 : 0x4b87b3 });
    if (!far) { b.pipe('steel', [[x + 2.1, y + 3.3, z], [x + 2.9, y + 3.3, z], [x + 2.9, y + .3, z], [x + 2.9, y + .3, z + 3.6]], .09, { color: 0xb9beb9 }); b.pipe('steel', [[x - 2.6, y + .2, z + 1], [x - 2.6, y + 7.6, z + 1], [x - 1.2, y + 7.6, z + .4]], .08, { color: 0xb9beb9 }); } }
  // washing line on the roof
  { const y = ROOF, z = two ? -8.4 : -4, x0 = -15.5, x1 = two ? -1 : 0, cols = [0xc8473d, 0xf2ead8, 0x3f7fa6, 0xe0a83c, 0xf6f2ea, 0x6d9a6a, 0xb9567c]; [x0, x1].forEach(x => { b.bar('steel', [x, y, z], [x, y + 6.4, z], .16, .16, { color: 0x6f7a7c, round: true }); });
    const sag = t => y + 6.2 - Math.sin(t * PI) * .5; if (!far) for (let i = 0; i < 8; i++) b.bar('steel', [x0 + (x1 - x0) * i / 8, sag(i / 8), z], [x0 + (x1 - x0) * (i + 1) / 8, sag((i + 1) / 8), z], .05, .05, { color: 0xddd6c4 });
    let x = x0 + .9; for (let i = 0; x < x1 - 2; i++) { const w = 1.5 + r() * 1.5, h = 2.2 + r() * 2, ph = r() * 6, yy = sag((x + w / 2 - x0) / (x1 - x0)), n = far ? 1 : 5; b.quads(white, q => [false, true].forEach(back => { const wz = (k, j) => z + (back ? .03 : -.03) + (far ? 0 : Math.sin(ph + k * 1.7) * .16 * j); for (let k = 0; k < n; k++) { const a = x + w * k / n, c = x + w * (k + 1) / n, t = [[c, yy, wz(k + 1, 0)], [a, yy, wz(k, 0)], [a, yy - h, wz(k, 1)], [c, yy - h, wz(k + 1, 1)]], u = t.map(v => [v[0], v[1]]); back ? q.add(t[1], t[0], t[3], t[2], u[1], u[0], u[3], u[2]) : q.add(t[3], t[2], t[1], t[0], u[3], u[2], u[1], u[0]); } }), { color: cols[i % 7] }); x += w + .35; } }
  if (!far) {
    // satellite dish, starter bars left for the next storey, water pots and a bench on the veranda
    const [dx, dy, dz] = two ? [-7, top, 11.5] : [-14, ROOF, 9]; b.cyl('steel', .12, 3, [dx, dy, dz], { seg: 6, color: 0x7b8587 }); b.lathe('steel', [[0, 0], [.9, .08], [1.7, .34], [2.3, .7], [2.25, .74], [1.6, .4], [0, .08]], [dx, dy + 3.4, dz], { seg: 18, color: 0xd9dcd6, rot: [-.9, .5, 0] });
    [[-17.5, 14.4], [-17.5, -14.4], [13.5, 14.4]].forEach(([x, z]) => { if (two && x > 0) return; for (let i = 0; i < 4; i++) b.bar('steel', [x + (i % 2 ? .18 : -.18), ROOF + 2.6, z + (i > 1 ? .18 : -.18)], [x + (i % 2 ? .3 : -.24), ROOF + 5 + r() * .8, z + (i > 1 ? .26 : -.2)], .07, .07, { color: 0x8a5136 }); });
    const pot = [[0, 0], [.5, .08], [.85, .55], [.8, 1], [.42, 1.35], [.5, 1.55], [.4, 1.56]]; b.box('wood', [2.9, .18, 1.5], [-3, PL + 1.5, -8.3]); [[-4.2, -8.8], [-1.8, -8.8], [-4.2, -7.8], [-1.8, -7.8]].forEach(([x, z]) => b.box('wood', [.18, 1.5, .18], [x, PL, z])); [-3.8, -2.2].forEach(x => b.lathe(white, pot, [x, PL + 1.68, -8.3], { seg: 12, color: 0xb8623f }));
    b.box('wood', [5.4, .16, 1.4], [-15, PL + 1.5, -8.4], { off: [2, 9] }); [[-17.3, -8.9], [-12.7, -8.9], [-17.3, -7.9], [-12.7, -7.9]].forEach(([x, z]) => b.box('wood', [.22, 1.5, .22], [x, PL, z]));
    S.front.box('steel', [1.2, 1.6, .45], [30.4, 6, -.22], { color: 0x9aa6a4, bev: .05 }); S.front.pipe('steel', [[30.4, 7.6, -.12], [30.4, 12.4, -.12]], .06, { color: 0xc9c4b4 });
  }
  return finish(b.g, 'house');
}
