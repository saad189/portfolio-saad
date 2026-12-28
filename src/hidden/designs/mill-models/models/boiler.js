// Husk-fired horizontal boiler in a brick setting (24 × 10 ft, fire doors at −z) with a 60 ft guyed steel chimney at the back.
import * as THREE from 'three';
import { mat, canvasTex, normalTex } from './kit.js';
import { yard, C, shade, roughMat, steelMat, noise } from './_steel.js';
export const variants = ['default'];
const brick = () => { // 4 ft tile: 12 courses, running bond
  const cell = (c, n, r, f) => { const h = n / 16, w = n / 6; for (let j = 0; j < 16; j++) for (let i = -1; i < 6; i++) f(c, (i + (j % 2) / 2) * w, j * h, w, h, r); };
  const map = canvasTex('mill-brick', 1024, (c, n, r) => { c.fillStyle = '#a99a86'; c.fillRect(0, 0, n, n); cell(c, n, r, (c, x, y, w, h) => { const k = .8 + r() * .35; c.fillStyle = `rgb(${150 * k},${88 * k},${66 * k})`; c.fillRect(x + 4, y + 4, w - 8, h - 8); for (let q = 0; q < 14; q++) { c.fillStyle = r() < .5 ? 'rgba(60,30,20,.14)' : 'rgba(230,180,140,.12)'; c.fillRect(x + 4 + r() * (w - 30), y + 4 + r() * (h - 20), 6 + r() * 24, 3 + r() * 12); } }); });
  const h = canvasTex('mill-brick-h', 512, (c, n, r) => { c.fillStyle = '#404040'; c.fillRect(0, 0, n, n); cell(c, n, r, (c, x, y, w, h) => { const v = 190 + r() * 50; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x + 2.5, y + 2.5, w - 5, h - 5); }); }, { data: true });
  const m = mat('mill-brick', { vertexColors: true, map, normalMap: normalTex('mill-brick-n', h, 1.6), roughness: .92 }); m.userData.tri = 4; return m;
};
export function build({ lod = 0, seed = 1 } = {}) {
  const s = yard(lod, seed), { hi } = s, B = { m: brick() }, RM = { m: roughMat() }, zf = -10.4, zb = 8.6, X = 4.6, yc = 6.7, r = 3.3, IR = 0x43474a;
  s.box(-6, 0, -12.4, 6, .25, 13.2, C.concrete, { ...RM, c: .05 });
  // brick setting, front wall and rear flue box
  const wall = 0xf0e6dc; s.box(-X, .25, zf, X, 6.2, zb, wall, B); s.box(-X - .15, 6.2, zf - .15, X + .15, 6.5, zb + .15, shade(C.concrete, .95), { ...RM, c: .05 });
  s.box(-2.6, .25, zb, 2.6, 6.6, 12.8, 0xe2d6cc, B); s.box(-2.8, 6.6, zb, 2.8, 6.95, 13, C.concrete, { ...RM, c: .05 });
  // buckstays and tie rods
  if (hi) { for (const z of [-9.6, -5.2, -.8, 3.6, 8]) { [-1, 1].forEach(k => { s.ibeam([k * (X + .22), .25, z], [k * (X + .22), 7.4, z], .5, .44, C.dark, { up: [1, 0, 0] }); s.bolts([[k * (X + .22), 7.4, z]], .12, .12); }); s.rod([-X - .4, 7.15, z], [-r + .5, 7.15, z], .06, C.steel); s.rod([X + .4, 7.15, z], [r - .5, 7.15, z], .06, C.steel); } [-3, 3].forEach(x => s.ibeam([x * 1.45, .25, zf - .2], [x * 1.45, 6.2, zf - .2], .5, .4, C.dark)); }
  else [-1, 1].forEach(k => [-9.6, -.8, 8].forEach(z => s.bar([k * (X + .15), .25, z], [k * (X + .15), 7.4, z], .4, .4, C.dark)));
  // drum: aluminium-clad with bands, dished front
  s.lathe([[r, .5], ...(hi ? [3.2, 5.9, 8.6, 11.3, 14, 16.7].flatMap(z => [[r, z - .12], [r + .07, z - .1], [r + .07, z + .1], [r, z + .12]]) : []), [r, 19.4], [r - .4, 19.9], [0, 20.2]], 28, 0xb9bfc1, { at: [0, yc, zf - .9], rot: [Math.PI / 2, 0, 0], lo: 14 });
  const F = zf - 1; s.lathe([[0, 0], [r - .3, .3], [r - .1, .5], [r + .22, .55], [r + .22, 1.1]], 28, IR, { at: [0, yc, F], rot: [Math.PI / 2, 0, 0], lo: 14 });
  if (hi) { s.sub([0, yc, F + .55], [-Math.PI / 2, 0, 0], () => s.bolts([...Array(16)].map((_, i) => { const a = i / 16 * 6.2832; return [Math.cos(a) * (r + .06), 0, Math.sin(a) * (r + .06)]; }), .08, .14, C.steel));
    // smoke-box doors with hinges and dogs
    [-1, 1].forEach(k => { s.box(k * .08, yc - .3, F - .12, k * 2.2, yc + 1.9, F + .25, 0x50555a, { c: .07 }); [.2, 1.4].forEach(y => { s.box(k * 1.2, yc + y - .1, F - .22, k * 2.45, yc + y + .1, F - .1, C.dark); s.cyl([k * 2.45, yc + y - .2, F - .1], .1, .4, C.steel, { n: 8 }); }); s.wheel([k * .5, yc + .8, F - .34], .25, 'z', C.steel); s.rod([k * .5, yc + .8, F - .1], [k * .5, yc + .8, F - .34], .05, C.steel); }); }
  // fire doors: cast frame, arched door, glow at the edges, ash doors below
  s.box(-3.6, .3, zf - .25, 3.6, 3.5, zf, 0x383b3e, { c: .08 });
  [-1.7, 1.7].forEach((x, i) => { const open = !i && hi, A = [...Array(7)].map((_, j) => { const a = j / 6 * Math.PI; return [Math.cos(a) * .95, 2.2 + Math.sin(a) * .7]; }), poly = [[-.95, 1.2], [.95, 1.2], ...A], zz = zf - .25;
    if (hi) { s.pic('fire', [x, 2, zz - .02], 1.9, 1.5); s.sub([open ? x - .98 : x, 0, zz - .05], [0, open ? .95 : 0, 0], () => { const dx = open ? .98 : 0; s.prism(poly.map(([a, y]) => [a + dx, y, 0]), poly.map(([a, y]) => [a + dx, y, -.2]), IR); [1.55, 2.4].forEach(y => s.box(dx - .98, y - .08, -.3, dx + .6, y + .08, -.18, C.steel)); s.cyl([dx, 1.95, -.32], .22, .12, C.dark, { axis: 'z', n: 12 }); s.rod([dx + .72, 1.7, -.4], [dx + .72, 2.3, -.4], .05, C.galv); }); s.box(x - .9, .42, zz - .12, x + .9, 1, zz, 0x2b2d2f, { c: .04 }); s.rod([x - .3, .72, zz - .22], [x + .3, .72, zz - .22], .05, C.steel); } else s.pic('black', [x, 2, zz - .02], 1.9, 1.6); });
  // gauges and level glass
  s.pic('gauge', [0, yc + 2.55, F - .28], .8, .8); if (hi) { s.cyl([0, yc + 2.55, F - .27], .46, .3, C.brass, { axis: 'z', n: 20 }); [-1, 1].forEach(k => { s.box(k * 2.75 - .14, yc - .1, F - .2, k * 2.75 + .14, yc + 1.5, F + .1, C.brass, { c: .03 }); s.pic('level', [k * 2.75, yc + .7, F - .21], .2, 1.3); s.wheel([k * 2.75, yc - .3, F - .15], .12, 'z'); }); }
  // steam dome, safety valves, main pipe on posts
  s.lathe([[1.15, 0], [1.15, 1.5], [.95, 1.95], [.4, 2.15], [0, 2.2]], 24, 0xc2c7c8, { at: [0, yc + r - .3, -2], lo: 8 }); const yp = 13.4, px = 6.6;
  s.pipe([[0, yc + r + 1.7, -2], [0, yp, -2], [px, yp, -2], [px, yp, 12]], .36, 0xcdd0cc, { n: 12, R: .9 });
  if (hi) { s.flange([0, 12.1, -2], .62); s.valve([2.9, yp, -2], .36, 'x', 'y', C.red); s.flange([px, yp, 4], .6, 'z'); s.flange([px, yp, 11.95], .6, 'z'); }
  [1.5, 10].forEach(z => { s.bar([px, .25, z], [px, yp - .4, z], .4, .4, C.blue, { up: [1, 0, 0] }); if (hi) { s.box(px - .6, yp - .5, z - .3, px + .6, yp - .34, z + .3, C.blue); s.box(px - .5, .25, z - .5, px + .5, .35, z + .5, C.steel); s.bolts([[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]].map(([a, b]) => [px + a, .35, z + b])); } }); s.box(px - .7, 0, .8, px + .7, .25, 10.7, C.concrete, RM);
  if (hi) { [1.6, 2.9].forEach(z => { s.cyl([0, yc + r - .1, z], .24, .9, C.steel, { n: 10 }); s.lathe([[.34, 0], [.34, .3], [.2, .34], [.2, 1], [.08, 1.05], [.08, 1.3], [0, 1.3]], 12, C.brass, { at: [0, yc + r + .8, z] }); s.bar([0, yc + r + 1.9, z], [1.5, yc + r + 1.8, z], .08, .14, C.steel); s.cyl([1.4, yc + r + 1.4, z], .2, .3, C.dark, { n: 10 }); s.pipe([[0, yc + r + 1, z], [-.7, yc + r + 1, z], [-.7, yc + r + 2.6, z]], .12, C.steel, { n: 8 }); });
    s.lathe([[.85, 0], [.85, .3], [.95, .32], [.95, .45], [0, .5]], 20, C.steel, { at: [0, yc + r - .08, 6] }); s.bolts([...Array(10)].map((_, i) => [Math.cos(i * .628) * .82, yc + r + .37, 6 + Math.sin(i * .628) * .82]), .06, .1, C.dark); }
  // access ladder and rail on the drum
  s.ladder([-X - .4, -4], [-1, 0], .25, 6.5, { off: .5, top: 0 }); if (hi) { s.deck(-4.7, -5.2, -2.9, 7.6, 7.3); s.rail([[-4.7, 7.3, -3], [-4.7, 7.3, 7.6], [-2.9, 7.3, 7.6]], { h: 3.3 }); }
  // husk bin with screw feeder, right of the doors; blower on the other side
  s.sub([-7.6, 0, -7.6], [0, 0, 0], () => { s.frus(0, 0, 3.2, .9, .9, 6.6, 3.8, 3.8, C.green); s.box(-1.9, 6.6, -1.9, 1.9, 9.4, 1.9, C.green, { c: .05 }); if (hi) { [-1.95, 1.95].forEach(k => { s.box(-1.95, 6.5, k - .06, 1.95, 6.75, k + .06, C.dark); s.box(-1.95, 9.2, k - .1, 1.95, 9.45, k + .1, C.dark); s.box(k - .1, 9.2, -1.95, k + .1, 9.45, 1.95, C.dark); [-.65, .65].forEach(e => s.box(e - .08, 6.7, k - .1, e + .08, 9.2, k + .1, C.green)); }); s.add(new THREE.ConeGeometry(2, .9, 14).toNonIndexed(), 0xc59a55, roughMat(), [0, 9.35, 0]); } [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => s.bar([a * 1.75, 0, b * 1.75], [a * 1.75, 6.7, b * 1.75], .24, .24, C.dark)); if (hi) { s.bar([-1.75, .6, -1.75], [1.75, 5.6, -1.75], .1, .16, C.dark); s.bar([-1.75, .6, 1.75], [-1.75, 5.6, -1.75], .1, .16, C.dark); } s.cyl([-1, 2.75, 0], .5, 4.1, C.galv, { axis: 'x', n: 14 }); s.motor([-1, 2.75, 0], 'x', -1, .38, 1.1); });
  s.sub([-7.3, 0, 3], [0, 0, 0], () => { s.box(-1.5, 0, -1.5, 1.6, .5, 1.5, C.concrete, RM); s.cyl([-.4, 2.1, -.55], 1.35, 1.1, C.blue, { axis: 'z', n: 24, lo: 8 }); s.prism([[-.2, 2.4, -.5], [-.2, 3.45, -.5], [-.2, 3.45, .5], [-.2, 2.4, .5]], [[2.8, 1.9, -.6], [2.8, 3.1, -.6], [2.8, 3.1, .6], [2.8, 1.9, .6]], C.blue); if (hi) { s.motor([-.4, 2.1, .55], 'z', 1, .45, 1.3, C.green); s.box(-.9, .5, .5, .1, 1.65, 1.6, C.dark); s.cyl([-.4, 2.1, -.75], .6, .25, C.galv, { axis: 'z' }); s.pic('fins', [-.4, 2.1, -.76], .8, .8); } });
  // feed pump and water line
  if (hi) { s.box(5, .25, -9, 7.2, .7, -5.6, C.concrete, { ...RM, c: .04 }); s.lathe([[0, 0], [.55, 0], [.55, .5], [.3, .6], [0, .6]], 16, C.green, { at: [6, 1.35, -8.4], rot: [Math.PI / 2, 0, 0] }); s.motor([6, 1.35, -7.8], 'z', 1, .42, 1.4); s.box(5.6, .7, -8.3, 6.4, 1, -6.4, C.dark); s.pipe([[6, 1.8, -8.2], [6, 5.2, -8.2], [6, 5.2, -4], [6, 8.2, -4], [3, 8.2, -4]], .16, C.steel); s.valve([6, 3.4, -8.2], .16, 'y', '-z'); s.pic('panel', [X + .74, 3.8, 2.4], 1.7, 2.1, '+x'); s.box(X, 2.7, 1.5, X + .73, 4.9, 3.3, 0x9da3a4, { c: .05 }); }
  // chimney with flanges, soot at the top, ladder and guys
  const cz = 10.7, cr = 1.25, top = 60, sm = p => shade(0x8b8f90, 1 - .72 * Math.max(0, (p.y - 42) / 18) - .12 * noise(p.x * 2, p.y * .4, p.z * 2)); const seg = [[1.9, 6.9], [1.9, 7.2], [cr, 9.2]]; (hi ? [16, 24, 32, 40, 48, 54] : [42]).forEach(y => hi ? seg.push([cr, y - .1], [cr + .22, y - .1], [cr + .22, y + .1], [cr, y + .1]) : seg.push([cr, y])); seg.push([cr, top], [cr - .12, top], [cr - .12, top - 3]);
  s.lathe(seg, 20, sm, { at: [0, 0, cz], lo: 8 }); if (hi) s.lathe([[cr + .5, top - 1.7], [cr + .04, top - 1.2]].reverse(), 24, 0x33302d, { at: [0, 0, cz] });
  s.ladder([cr, cz], [1, 0], 9.5, 52, { off: .55, w: 1.2, top: 0 });
  [[.96, 11.5], [-.96, 11.5], [Math.PI, 11.5]].forEach(([az, q]) => { const x = Math.sin(az), z = -Math.cos(az), e = [x * q, .35, cz + z * q]; s.rod([x * cr, 44, cz + z * cr], e, .05, C.dark, { n: 4 }); if (hi) { s.rod([x * cr, 26, cz + z * cr], e, .045, C.dark, { n: 4 }); s.rod(e, [e[0] - x * .55, 2.3, e[2] - z * .55], .11, C.steel); } s.box(e[0] - .7, 0, e[2] - .7, e[0] + .7, .4, e[2] + .7, C.concrete, { ...RM, c: .06 }); });
  if (hi) s.lathe([[cr + .12, 43.7], [cr + .12, 44.3]], 20, C.dark, { at: [0, 0, cz] });
  return s.done('boiler');
}
