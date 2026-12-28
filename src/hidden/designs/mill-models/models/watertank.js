// Roof water tank: ribbed plastic tank with a screw lid on an angle-iron stand, with inlet, outlet, valve and overflow.
import { yard, C, shade, roughMat, steelMat } from './_steel.js';
export const variants = ['black', 'blue', 'white'];
export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const s = yard(lod, seed), { hi } = s, M = { m: roughMat() }, col = { black: 0x2a2c2f, blue: 0x2369a6, white: 0xe3e1d8 }[variant], r = 2.3, y0 = 2.1, f = 2.05;
  // stand
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const x = a * f, z = b * f; if (hi) { s.box(x, 0, z, x - a * .28, 1.95, z - b * .04, 0x626a6e); s.box(x, 0, z, x - a * .04, 1.95, z - b * .28, 0x626a6e); s.box(x + a * .14, 0, z + b * .14, x - a * .42, .05, z - b * .42, C.steel); } else s.bar([x, 0, z], [x, 1.95, z], .22, .22, 0x626a6e); });
  [-1, 1].forEach(k => { s.box(-f - .02, 1.75, k * f - .06, f + .02, 2, k * f + .06, 0x626a6e); s.box(k * f - .06, 1.75, -f, k * f + .06, 2, f, 0x626a6e); if (hi) { s.bar([-f, .25, k * f], [f, 1.7, k * f], .04, .2, 0x6d7478); s.bar([k * f, .25, f], [k * f, 1.7, -f], .04, .2, 0x6d7478); } });
  if (hi) for (let i = 0; i < 6; i++) { const x = -f + .3 + i * (2 * f - .6) / 5; s.box(x - .24, 1.98, -2.3, x + .24, y0 + .02, 2.3, shade(C.wood, .8 + s.R() * .3), M); } else s.box(-2.3, 1.95, -2.3, 2.3, y0, 2.3, C.wood, M);
  // tank: five moulded ribs, shoulder, neck and lid
  const P = [[0, y0], [r - .15, y0], [r, y0 + .14]]; if (hi) for (let i = 0; i < 5; i++) { const y = y0 + .42 + i * .68; P.push([r, y], [r + .07, y + .06], [r + .07, y + .2], [r, y + .26]); }
  P.push([r, y0 + 3.5], [r - .1, y0 + 3.75], [r - .55, y0 + 4.08], [1.05, y0 + 4.32], ...(hi ? [[.98, y0 + 4.34], [.98, y0 + 4.5]] : []), [1.12, y0 + 4.5], [1.12, y0 + 4.72], [.95, y0 + 4.8], [0, y0 + 4.86]);
  s.lathe(hi ? P : [[r, y0], [r, y0 + 3.5], [r - .55, y0 + 4.08], [1.1, y0 + 4.32], [1.1, y0 + 4.7], [0, y0 + 4.86]], 36, p => shade(col, (variant === 'black' ? 1 : .9) + .14 * Math.max(0, (p.y - y0) / 5)), { ...M, lo: 10 });
  if (hi) { for (let i = 0; i < 18; i++) { const a = i * .349; s.bar([Math.cos(a) * 1.13, y0 + 4.52, Math.sin(a) * 1.13], [Math.cos(a) * 1.13, y0 + 4.7, Math.sin(a) * 1.13], .07, .05, col, { ...M, up: [Math.cos(a), 0, Math.sin(a)] }); } s.box(-.5, y0 + 4.83, -.07, .5, y0 + 4.95, .07, col, { ...M, c: .02 }); for (let i = 0; i < 8; i++) { const a = i * .785 + .39, q = (R, y) => [Math.cos(a) * R, y, Math.sin(a) * R]; s.bar(q(r - .5, y0 + 4.06), q(1.2, y0 + 4.28), .16, .09, col, M); }
    // pipes: outlet with valve at the front, inlet up the side, overflow
    s.pipe([[.6, y0 + .3, -r + .1], [.6, y0 + .3, -r - .42], [.6, 0, -r - .42]], .07, 0xd4d1c4, { n: 8, R: .2 }); s.valve([.6, 1.1, -r - .42], .08, 'y', '-z', C.brass); s.cyl([.6, y0 + .3, -r - .05], .16, .12, C.dark, { axis: 'z', n: 10 });
    s.pipe([[-r - .28, 0, .5], [-r - .28, y0 + 3.2, .5], [-r + .2, y0 + 3.2, .5]], .06, C.steel, { n: 8, R: .22 }); s.box(-r - .36, y0 + 1.6, .42, -r + .02, y0 + 1.68, .58, C.steel); s.valve([-r - .28, 1.2, .5], .07, 'y', '-x', C.brass); s.pipe([[r - .2, y0 + 3.3, .3], [r + .35, y0 + 3.3, .3], [r + .35, y0 + 2.7, .3]], .07, 0xd4d1c4, { n: 8, R: .16 }); }
  return s.done('watertank', { dust: 1, amount: .25, wear: .14 });
}
