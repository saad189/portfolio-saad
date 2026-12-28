// Two roadside shops under one roof, 24 × 18 ft, on a raised step. The road is in front (−z).
import * as THREE from 'three';
import { finish, rng } from './kit.js';
import { drift } from './_surfaces.js';
import { builder, signs } from './_building.js';

export const variants = ['open', 'closed', 'tyres and oil', 'dhaba and rice'];   // the last two and the closed one stand in the compound's shop row
const BOARDS = {
  open: [['GENERAL STORE', 'Flour · Rice · Sugar · Tea'], ['TEA & SNACKS', 'Hot tea · Biscuits · Cold drinks']], closed: [['SHOP 3'], ['SHOP 4']],
  'tyres and oil': [['TYRES & PUNCTURE', 'Repairs · Air · Balancing'], ['LUBRICANTS', 'Engine oil · Grease · Filters']], 'dhaba and rice': [['RICE & FLOUR', 'From our own mill'], ['DHABA', 'Hot tea · Daal · Roti']],
};
const PI = Math.PI;

export function build({ variant = 'open', lod = 0, seed = 1 } = {}) {
  const b = builder(lod), far = b.far, r = rng(seed), open = variant !== 'closed', tyres = variant === 'tyres and oil', W = 24, D = 18, F = 1.1, H = 11.2, TOP = 15.4, pick = a => a[Math.floor(r() * a.length)];
  const wall = 'plasterWhite', blue = 0xa3c6d6, paintA = 0xb7473a, paintB = 0x2f7a5a, goods = [0xd2453b, 0xe9b23c, 0x3f86b8, 0x4f9a5e, 0xf0e6d2, 0xd97a35, 0x8a5aa0, 0xe4e0d6];
  b.box('concrete', [W + 1, F, D + 5.5], [0, 0, -1.9], { bev: .1, color: drift(.22, 20) }); b.box('concrete', [W - 3, .55, 1.3], [0, 0, -D / 2 - 5.3], { bev: .08 });
  const S = b.sides(W, D), bays = [{ x: 6.2, y: F, w: 9.6, h: 8.4 }, { x: 17.8, y: F, w: 9.6, h: 8.4 }];
  S.front.wall(wall, { x1: W, y0: F, y1: TOP, holes: bays, t: .9, color: blue });
  S.right.wall(wall, { x0: .9, x1: D, y0: F, y1: TOP - 1, off: 4, color: blue }); S.left.wall('brick', { x0: 0, x1: D - .9, y0: F, y1: TOP - 1 }); S.back.wall('brick', { x0: .75, x1: W - .75, y0: F, y1: TOP - 1 });
  [6, 18].forEach(x => S.back.louvre({ x, y: 7, w: 2.6, h: 2 }, { color: 0x6d8088 })); S.back.downpipe(12, H - 1, F, { color: 0x8f8a7c });
  ['right', 'left', 'back'].forEach((k, i) => { const L = k === 'back' ? W : D; S[k].coping('concrete', 0, L, TOP - 1, .75, { over: .12 }); S[k].dirt('drip', { x1: L, y0: TOP - 7.5, y1: TOP - 1, off: i * 5 }); S[k].dirt('splash', { x1: L, y0: F, y1: F + 3.6, off: i * 4 }); });
  S.front.coping('concrete', 0, W, TOP, .9, { over: .16 }); S.front.dirt('splash', { x1: W, y0: F, y1: F + 3.2, holes: bays }); S.front.dirt('drip', { x1: W, y0: TOP - 4, y1: TOP, holes: bays });
  b.box('concrete', [W - 1, .5, D - 1], [0, H, 0], { color: drift(.2, 20) });
  // painted pilasters
  [[.55, paintA], [12, 0xf0e6d2], [W - .55, paintB]].forEach(([x, c]) => { S.front.box(wall, [1.1, 8.6, .35], [x, F, -.12], { bev: .06, color: c === 0xf0e6d2 ? 0xc4dce6 : 0x93b9ca }); S.front.box('steel', [1.16, 2.6, .4], [x, F, -.13], { color: c === 0xf0e6d2 ? 0x7d6a58 : c }); });

  const [one, two] = BOARDS[variant], m = signs('shop-signs ' + variant, [[one[0], '#b3392e', '#fff3d6', one[1]], [two[0], '#1f6b4c', '#ffe9a8', two[1]], ['COLD DRINKS', '#2a6ea3', '#ffffff'], ['OPEN DAILY', '#e7b440', '#5a2a1c']]);
  bays.forEach((h, k) => {
    const c = k ? paintB : paintA, f = S.front;
    f.shutter(h, { open: open ? .9 : k ? 0 : 0, color: k ? 0x7fa391 : 0xa9b2b6, hood: false, deep: .4 });
    if (far && open) { f.pane('steel', h, -.03, { color: 0x4a4238 }); f.box('wood', [6, 3, .3], [h.x + (k ? 1 : -1), F, -.2]); [0, 1, 2].forEach(i => f.box('steel', [8.6, .8, .1], [h.x, F + 3.6 + i * 1.4, -.08], { color: [0x9a5a40, 0x55758a, 0x9a8a4a][i] })); }
    f.board(m, k, 4, [10.8, 2.5], [h.x, 12.1, -.12], { edge: k ? 0x174d38 : 0x7a241c });
    if (!far) { [-3.4, 0, 3.4].forEach(q => { f.tube('steel', [[h.x + q, 14.9, .1], [h.x + q, 15.7, -.6], [h.x + q, 15.4, -1.5]], .05, { color: 0x3d4448, n: 6 }); f.cyl('steel', .36, .3, [h.x + q, 15.05, -1.55], { top: .12, seg: 8, color: 0x3d4448 }); }); }
    if (k === 0) {   // striped cloth awning on a pipe frame; rolled half up when closed
      const out = open ? 5.4 : 2.2, y1 = 11.3, y0 = open ? 8.9 : 9.2, n = far ? 8 : 12, x0 = h.x - 5.5, w = 11, a = f.frame(0, 0, 0);
      const cloth = (fill, color) => a.quads(wall, fill, { color });
      for (let i = 0; i < n; i++) { const p = x0 + w * i / n, q = p + w / n, cc = i % 2 ? 0xf3ead6 : 0xc8473a, u = [[p, 0], [q, 0], [q, 5], [p, 5]], mid = (y0 + y1) / 2 - (open ? .25 : .05), mz = -out / 2;
        cloth(s => { s.add([q, y0, -out], [p, y0, -out], [p, mid, mz], [q, mid, mz], ...u); s.add([q, mid, mz], [p, mid, mz], [p, y1, 0], [q, y1, 0], ...u); s.add([p, y0 - .04, -out], [q, y0 - .04, -out], [q, y1 - .04, 0], [p, y1 - .04, 0], ...u);
          s.add([q, y0 - .75, -out - .02], [(p + q) / 2, y0 - 1.05, -out - .02], [(p + q) / 2, y0, -out], [q, y0, -out], ...u); s.add([(p + q) / 2, y0 - 1.05, -out - .02], [p, y0 - .75, -out - .02], [p, y0, -out], [(p + q) / 2, y0, -out], ...u); }, cc); }
      f.dirt('drip', { x0, x1: x0 + w, y0: y0 - .9, y1: y0, z: -out - .05, color: 0x6d5a44 });
      [x0 + .1, x0 + w - .1].forEach(x => { f.bar('steel', [x, y1 - .1, 0], [x, y0 - .1, -out], .1, .1, { color: 0x59646a }); if (open) f.bar('steel', [x, y0, -out + .1], [x, F, -out + .3], .13, .13, { color: 0x59646a, round: true }); else f.bar('steel', [x, 8.2, 0], [x, y0, -out], .08, .08, { color: 0x59646a }); });
    } else {         // sheet-metal canopy on brackets
      const a = f.frame(0, 11.3, 0); a.g.rotation.x = PI / 2 - .2; a.ribbed('sheetRust', { x0: h.x - 5.5, x1: h.x + 5.5, y0: -4.8, y1: 0, inner: true }); f.box('steel', [11.2, .3, .1], [h.x, 10.15, -4.72], { color: 0x5d4334 }); if (!far) [-5, 0, 5].forEach(q => { f.bar('steel', [h.x + q, 9.4, -.05], [h.x + q, 10.4, -4.3], .12, .12, { color: 0x5d4334 }); f.bar('steel', [h.x + q, 11.1, -.05], [h.x + q, 10.35, -4.6], .12, .16, { color: 0x5d4334 }); });
    }
  });
  S.right.board(m, 2, 4, [8, 2.2], [9, 8.4, -.1], { edge: 0x1c4f78 });

  if (!open) {       // shut up for the night: padlocks are on the shutters, a bench and a crate stay out
    S.front.board(m, 3, 4, [2, .7], [6.2, 5.4, .2]);
  } else {
    b.box('concrete', [W - 1.8, .12, D - 1.8], [0, F, 0], { color: 0xb9ab98 }); b.box(wall, [.5, H - F, D - 1.6], [0, F, .2], { color: 0xe6d6bd });
    [-1, 1].forEach(s => {         // painted inside walls, shelves of goods, counter
      const cx = s * 5.9; b.box(wall, [10.6, 9.6, .2], [cx, F, 7.9], { color: 0xf2dfb8 }); b.box(wall, [.15, 9.6, 14], [s * 11.2, F, .8], { color: 0xf2dfb8 });
      if (far) { b.box('wood', [9.6, 6.4, 1.4], [cx, F + 1, 7]); return; }
      for (let y = 0; y < 5; y++) { b.box('wood', [10, .14, 1.5], [cx, F + .8 + y * 1.6, 7]); if (y < 4) for (let x = -4.8; x < 4.4;) { const w = .5 + r() * .7, h = .6 + r() * .75; b.box('steel', [w, h, .7], [cx + x + w / 2, F + .94 + y * 1.6, 6.8], { color: pick(goods) }); x += w + .08; } }
      [-5, 5].forEach(x => b.box('wood', [.16, 7.2, 1.5], [cx + x, F, 7]));
      b.box('wood', [s > 0 ? 5.4 : 6, 3, 1.7], [cx - s * 1.2, F, -5.6], { off: [s * 2, 3] }); b.box('wood', [s > 0 ? 5.8 : 6.4, .16, 2], [cx - s * 1.2, F + 3, -5.6], { color: 0xd9c8ae });
    });
  }
  // outside: the store is on the left as you look out (world −x), the tea stall on the right
  const crate = (x, y, z, fruit, t = 0) => { if (far) return b.box('wood', [2, 1.2, 1.5], [x, y, z], { color: fruit || 0xffffff }); const c = b.frame(x, y, z, t); [[0, -.7, 2, .08], [0, .7, 2, .08]].forEach(([a, d, w, e]) => [.05, .42, .79].forEach(h => c.box('wood', [w, .28, e], [a, h, d]))); [[-1, 0], [1, 0]].forEach(([a]) => c.box('wood', [.1, 1.1, 1.4], [a, 0, 0])); c.box('wood', [1.9, .1, 1.35], [0, fruit ? .65 : .1, 0], { color: fruit || 0xc7b496 }); if (fruit) for (let i = 0; i < 15; i++) c.add('steel', new THREE.IcosahedronGeometry(.23, 0), [-.75 + (i % 5) * .37, .88 + r() * .1, -.42 + Math.floor(i / 5) * .4], { color: new THREE.Color(fruit).multiplyScalar(.85 + r() * .3) }); };
  const openSack = (x, z, fill) => { b.lathe('plasterWhite', [[0, 0], [.75, .05], [.95, .6], [.85, 1.5], [.95, 1.75], [.8, 1.72], [.78, 1.55]], [x, F, z], { seg: 12, color: 0xd3bd92 }); b.cyl('concrete', .82, .35, [x, F + 1.42, z], { top: .15, seg: 12, color: fill }); };
  const bench = (x, z, w, t = 0) => { const c = b.frame(x, F, z, t); c.box('wood', [w, .16, 1.1], [0, 1.45, 0]); [-1, 1].forEach(s => { c.box('wood', [.16, 1.45, 1], [s * (w / 2 - .5), 0, 0]); }); if (!far) c.box('wood', [w - 1, .2, .1], [0, .9, 0]); };
  if (tyres) {       // tyres in stacks and on the wall, oil drums and tins, the air compressor
    const tyre = (x, y, z, o = {}) => b.lathe('steel', far ? [[.5, 0], [1.2, .33], [.5, .66]] : [[.5, 0], [.98, .04], [1.12, .2], [1.12, .46], [.98, .62], [.5, .66]], [x, y, z], { seg: far ? 7 : 14, color: 0x3a3d40, ...o });
    [[-10.3, 4], [-7.9, 5], [-5.5, 2]].forEach(([x, n]) => { for (let i = 0; i < n; i++) tyre(x + (r() - .5) * .12, F + i * .66, -11 + (r() - .5) * .12); }); if (!far) [-3.2, -1.2].forEach(x => tyre(x, F + 1.12, -9.6, { rot: [-PI / 2 + .12, 0, 0] }));
    [[3, 0x2f6db0], [5.1, 0xb8402f], [9.8, 0x2f6db0]].forEach(([x, c], i) => { b.cyl('steel', .95, 2.9, [x, F, -10.6 - (i % 2) * .4], { seg: far ? 7 : 14, color: c }); if (!far) [.95, 1.9].forEach(y => b.cyl('steel', 1, .1, [x, F + y, -10.6 - (i % 2) * .4], { seg: 14, color: c })); });
    if (!far) for (let i = 0; i < 6; i++) b.box('steel', [.55, .8, .4], [5.9 + i * .62, F, -9.6], { color: goods[i] });
    b.cyl('steel', .7, 2.6, [.6, F + .9, -10.6], { seg: 12, color: 0xd97a35 }); bench(7.4, -13.2, 4);
  } else if (open) {
    openSack(-10.2, -11.6, 0xf3e6c0); openSack(-8.2, -11.8, 0xd9a35c); openSack(-6.3, -11.5, 0xc9683f); crate(-3.6, F, -11.6, 0xd4562f); crate(-3.6, F + 1.15, -11.3, 0xe3ad38, .1); crate(-1.2, F, -11.7, 0x7a9a45, -.1);
    b.sack([-10.4, F, -9.7], { color: 0xe7dcc2 }); b.sack([-10.3, F + .85, -9.75], { color: 0xd8c49a, turn: .1 });
    if (!far) { // buckets and packet strips hanging under the awning, a gas cylinder, tea things
      for (let i = 0; i < 6; i++) { const x = -10.8 + i * 1.75, y = 7.1 - (i % 2) * .4; b.cyl('steel', .38, .75, [x, y, -13.9], { top: .5, seg: 9, color: goods[i] }); b.bar('steel', [x, y + .75, -13.9], [x, 8.7, -13.9], .03, .03, { color: 0x555555 }); }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) b.box('steel', [.42, .38, .06], [-9.8 + i * .62, 8.2 - j * .42, -9.3], { color: goods[(i * 3 + 1) % 8] });
      b.lathe('steel', [[0, 0], [.55, .05], [.6, .3], [.6, 1.9], [.35, 2.3], [.12, 2.4], [.12, 2.7], [0, 2.7]], [2.1, F, -10.2], { seg: 12, color: 0xc23a2b });
      b.box('concrete', [3, 2.4, 1.8], [4.6, F, -11.2], { bev: .08 }); b.cyl('steel', .75, .16, [4, F + 2.4, -11.2], { seg: 12, color: 0x2f3335 }); b.lathe('steel', [[0, 0], [.6, 0], [.68, .3], [.5, .8], [.2, .95], [.08, 1.1], [0, 1.12]], [4, F + 2.56, -11.2], { seg: 12, color: 0xb9beb9 }); b.tube('steel', [[4.55, F + 2.95, -11.2], [4.9, F + 3.2, -11.2], [5.05, F + 3.5, -11.2]], .07, { color: 0xb9beb9, n: 4 }); [5.3, 5.6, 5.9].forEach((x, i) => b.cyl('steel', .13, .32, [x, F + 2.4, -11.5 + (i % 2) * .4], { top: .16, seg: 7, color: 0xf0e6d2 }));
      b.box('steel', [2.6, 3.1, 2], [10.2, F, -10.4], { bev: .1, color: 0xd8443a }); b.box('steel', [2.4, .12, 1.8], [10.2, F + 3.1, -10.4], { color: 0xf1ede2 });
    }
    bench(7, -13.2, 5);
  } else { bench(7.2, -10.4, 5); crate(-9.8, F, -10.3); crate(-9.7, F + 1.15, -10.3, 0, .12); if (!far) b.lathe('steel', [[0, 0], [.55, .05], [.6, .3], [.6, 1.9], [.35, 2.3], [.12, 2.4], [.12, 2.7], [0, 2.7]], [10.9, F, -9.9], { seg: 12, color: 0xc23a2b }); }
  if (!far) {        // meters, cables to the street, starter bars and bricks on the roof
    S.right.box('steel', [1.1, 1.5, .4], [2.4, 6.4, -.2], { color: 0x8f9a98, bev: .05 }); S.right.box('steel', [1.1, 1.5, .4], [3.8, 6.4, -.2], { color: 0x8f9a98, bev: .05 }); [2.4, 3.8].forEach(x => S.right.pipe('steel', [[x, 7.9, -.12], [x, 13.6, -.12]], .05, { color: 0x33383a }));
    for (let i = 0; i < 14; i++) b.box('brick', [.75, .25, .37], [7 + (i % 4) * .8 + r() * .1, H + .5 + Math.floor(i / 4) * .25, -5 + r() * .12], { rot: [0, r() * .2, 0], off: [i, i * .25] }); b.box('steel', [3, .1, 5], [-6, H + .52, -3], { color: 0x9a6b4a, rot: [0, .3, 0] });
  }
  return finish(b.g, 'shop');
}
