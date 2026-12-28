// Two-product fuel dispenser: steel cabinet on a plinth, display both sides, two hoses with nozzles in their holsters. No real brand.
import { yard, C, shade, roughMat } from './_steel.js';
export const variants = ['default'];
export function build({ lod = 0, seed = 1 } = {}) {
  const s = yard(lod, seed), { hi } = s, M = { m: roughMat() }, W = 0xe4e2da, G = 0x1f6b3b, R = 0xa8352a, X = 1.1, Z = .72;
  s.box(-1.5, 0, -1, 1.5, .3, 1, C.concrete, { ...M, c: .05 });
  s.box(-X, .3, -Z, X, .55, Z, 0x2f3437, { c: .03 }); s.box(-X, .55, -Z, X, 3.55, Z, W, { c: .05 }); s.box(-X - .02, 3.1, -Z - .02, X + .02, 3.3, Z + .02, G); if (hi) s.box(-X - .02, 2.98, -Z - .02, X + .02, 3.05, Z + .02, R);
  s.box(-X + .06, 3.55, -Z + .06, X - .06, 3.7, Z - .06, 0x2f3437); s.box(-X, 3.7, -Z, X, 5.55, Z, W, { c: .07 });
  [-1, 1].forEach(k => s.box(k * (X - .16), 5.5, -.22, k * (X - .02), 6.2, .22, 0x9aa1a4)); s.box(-X - .15, 6.2, -Z - .05, X + .15, 6.95, Z + .05, G, { c: .1 });
  ['-z', '+z'].forEach(f => { const k = f === '-z' ? -1 : 1, z = v => k * (Z + v); s.pic('fuel', [0, 4.75, z(.035)], 1.55, 1.2, f); s.pic('petrol', [-.52, 6.58, k * (Z + .06)], 1, .52, f); s.pic('diesel', [.55, 6.58, k * (Z + .06)], 1, .52, f); if (!hi) return;
    const b = (x0, y0, x1, y1, a, c, col, o = {}) => s.box(x0, y0, z(a), x1, y1, z(c), col, { c: .02, ...o }); b(-.9, 4.05, -.8, 5.42, 0, .08, 0x2a2e31); b(.8, 4.05, .9, 5.42, 0, .08, 0x2a2e31); b(-.9, 5.35, .9, 5.45, 0, .12, 0x2a2e31); b(-.9, 4.03, .9, 4.14, 0, .08, 0x2a2e31); b(-.95, .8, .95, 2.85, 0, .035, shade(W, .97)); for (let i = 0; i < 5; i++) b(-.7, 1 + i * .12, .7, 1.05 + i * .12, .03, .05, 0x3a4043); s.pic('warn', [.55, 2.35, z(.045)], .5, .5, f); s.cyl([-.75, 2.2, k > 0 ? z(.03) : z(.07)], .06, .04, C.dark, { axis: 'z', n: 10 }); s.bolts([[-.85, .9], [.85, .9], [-.85, 2.75], [.85, 2.75]].map(([x, y]) => [x, y, z(.035)]), .035, .03, C.steel, k > 0 ? 'z' : '-z'); for (let i = 0; i < 4; i++) b(-.5 + i * .27, 3.82, -.32 + i * .27, 3.98, 0, .04, i > 2 ? G : 0x555c60); });
  // both sides: holster, nozzle, hose from the top swing arm
  [-1, 1].forEach(k => { const x = v => k * (X + v), col = k < 0 ? G : R; s.box(x(0), 3.0, -.24, x(.2), 4.35, .24, 0x2a2e31, { c: .04 }); s.rod([x(-.2), 5.95, 0], [x(.36), 6.05, 0], .06, C.steel, { n: 8, cap: true });
    if (!hi) { s.pipe([[x(.36), 6.05, 0], [x(.42), 2.2, .3], [x(.36), 1.2, .1], [x(.26), 3.5, -.1]], .06, C.black, M); s.box(x(.16), 3.4, -.14, x(.36), 4.2, .14, col, M); return; }
    // nozzle: body, spout down into the holster, trigger guard
    s.bar([x(.3), 3.5, 0], [x(.3), 4.12, 0], .15, .2, col, { ...M, up: [k, 0, 0], c: .04 }); s.pipe([[x(.3), 4.05, 0], [x(.27), 4.38, 0], [x(.12), 4.42, 0], [x(.08), 4.1, 0]], .05, C.galv, { n: 8, R: .12 }); s.pipe([[x(.36), 4, 0], [x(.52), 3.92, 0], [x(.52), 3.56, 0], [x(.36), 3.5, 0]], .024, C.dark, { ...M, n: 5, R: .08, k: 3 }); s.bar([x(.38), 3.92, 0], [x(.45), 3.6, 0], .06, .03, C.galv); s.cyl([x(.3), 3.34, 0], .075, .18, C.galv, { n: 10 });
    const Q = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = [x(.38), 6.02], b = [x(.3), 3.36], sag = Math.sin(t * Math.PI); Q.push([a[0] + (b[0] - a[0]) * t + k * (.12 * sag + .1 * Math.sin(t * 6.28)), t < .62 ? 6.02 - (6.02 - 1.15) * Math.sin(t / .62 * 1.5708) ** 1.15 : 3.36 - (3.36 - 1.15) * Math.max(0, Math.cos((t - .62) / .38 * 1.5708)) ** 1.6, .42 * Math.max(0, Math.sin(t * Math.PI)) ** 1.5]); } s.pipe(Q, .055, 0x202225, { ...M, n: 8, R: .001, k: 0 }); s.cyl([x(.38), 5.88, 0], .08, .2, C.galv, { n: 10 }); });
  if (hi) { s.box(-X + .1, 6.94, -Z + .15, X - .1, 7.02, Z - .15, shade(G, .8)); [[-1.3, -.8], [1.3, -.8], [1.3, .8], [-1.3, .8]].forEach(([x, z]) => s.bolts([[x, .3, z]], .05, .06)); }
  return s.done('dispenser', { dust: 1.2, amount: .35, wear: .1 });
}
