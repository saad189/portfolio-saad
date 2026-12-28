// Bucket elevator: two casings, drive head on a railed platform, boot, caged ladder, discharge spout. Origin = middle of the two legs.
import { yard, C, roughMat } from './_steel.js';
export const variants = ['tall', 'short'];
export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const s = yard(lod, seed), { hi } = s, H = variant === 'short' ? 30 : 50, G = 0x5d8a70, G2 = 0x4d755f, Y = H - 6, lx = 1.35, w = .62, d = .8;
  s.box(-3.6, 0, -2.3, 3.6, .55, 2.3, C.concrete, { m: roughMat(), c: .08 });
  // boot with clean-out door, tension screws and intake hopper
  s.prism([[-2.1, .55, -.95], [2.1, .55, -.95], [2.5, 1.2, -.95], [2.5, 3.6, -.95], [-2.5, 3.6, -.95], [-2.5, 1.2, -.95]], [[-2.1, .55, .95], [2.1, .55, .95], [2.5, 1.2, .95], [2.5, 3.6, .95], [-2.5, 3.6, .95], [-2.5, 1.2, .95]], G2);
  s.box(-2.65, 3.5, -1.1, 2.65, 3.7, 1.1, G);
  s.prism([[2.4, 1.9, -.6], [2.4, 3.1, -.6], [2.4, 3.1, .6], [2.4, 1.9, .6]], [[3.7, 3.4, -.75], [3.7, 4.3, -.75], [3.7, 4.3, .75], [3.7, 3.4, .75]], G); s.frus(3.75, 0, 3.6, .8, 1.4, 5, 2, 2.2, G);
  if (hi) { s.box(2.7, 4.95, -1.15, 4.8, 5.1, 1.15, G2); [-1, 1].forEach(k => { s.cyl([0, 2, k > 0 ? .95 : -1.25], .42, .3, C.dark, { axis: 'z', n: 14 }); s.box(-.5, 1.3, k * 1.0 - .04, .5, 3.1, k * 1.0 + .04, C.steel); s.rod([0, 2.4, k * 1.12], [0, 3.6, k * 1.12], .06, C.galv); s.box(-1.9, 1.2, k * .97 - .05, -.8, 2.4, k * .97 + .05, C.galv, { c: .03 }); s.bolts([[-1.8, 1.3], [-.9, 1.3], [-1.8, 2.3], [-.9, 2.3]].map(([x, y]) => [x, y, k * 1.02]), .06, .07, C.dark, k > 0 ? 'z' : '-z'); }); }
  // legs, flanged every 8 ft, tied together
  const hiY = Y + .2, joints = []; for (let y = 11.5; y < hiY - 4; y += 8) joints.push(y);
  [-lx, lx].forEach(x => { s.box(x - w, 3.6, -d, x + w, hiY, d, G, { c: .05 }); if (hi) { [7.6, 7.6 + 16].filter(y => y < Y - 3).forEach(y => { s.box(x - .42, y - 1, -d - .1, x + .42, y + 1, -d, G2, { c: .03 }); s.bolts([-1, 1].flatMap(a => [-1, 0, 1].map(b => [x + a * .33, y + b * .85, -d - .1])), .045, .07, C.galv, '-z'); }); } joints.forEach(y => { s.box(x - w - .14, y - .1, -d - .14, x + w + .14, y + .1, d + .14, G2); if (hi) s.bolts([-1, -.33, .33, 1].flatMap(a => [-1, 1].map(b => [x + a * w * .9, y + .1, b * (d + .07)])), .05, .05, C.galv); }); });
  if (hi) joints.forEach(y => { s.box(-lx + w, y - .08, -.5, lx - w, y + .08, .5, C.steel); s.bar([-lx + w, y - 3.8, -d * .7], [lx - w, y - .2, -d * .7], .1, .18, C.steel); });
  // head
  const prof = [[-2.35, Y], [2.35, Y], [2.55, Y + 2.2], [2.35, Y + 3.5], [1.75, Y + 4.45], [.9, Y + 5], [-.9, Y + 5], [-1.75, Y + 4.45], [-2.35, Y + 3.5], [-2.55, Y + 2.2]], hd = 1.05;
  s.prism(prof.map(([x, y]) => [x, y, -hd]), prof.map(([x, y]) => [x, y, hd]), G); s.box(-2.5, Y - .15, -hd - .15, 2.5, Y + .1, hd + .15, G2);
  if (hi) { [-1, 1].forEach(k => prof.forEach(([x, y], i) => { const q = prof[(i + 1) % prof.length]; s.bar([x, y, k * hd], [q[0], q[1], k * hd], .2, .1, G2); })); [-1, 1].forEach(k => { s.box(-.55, Y + 1.7, k * (hd + .02), .55, Y + 2.3, k * (hd + .5), C.steel, { c: .05 }); s.cyl([0, Y + 2.65, k > 0 ? hd + .05 : -hd - .5], .4, .45, C.dark, { axis: 'z', n: 14, c: .05 }); }); s.box(-.9, Y + 4.95, -.5, .9, Y + 5.12, .5, C.galv, { c: .04 }); }
  // gear motor on the front of the head
  s.rod([0, Y + 2.65, -hd], [0, Y + 2.65, -hd - 1.4], .14, C.galv); s.box(-.6, Y + 1.8, -hd - 1.55, .6, Y + 3.3, -hd - .75, C.blue, { c: .12 }); s.motor([-.6, Y + 2.2, -hd - 1.15], 'x', -1, .5, 1.6, C.blue); if (hi) { s.bar([.4, Y + 1.9, -hd - 1.15], [.4, Y + .1, -hd - .1], .12, .2, C.steel); s.pic('plate', [.0, Y + 2.7, -hd - 1.56], .5, .35); }
  // discharge hood and spout
  s.prism([[2.45, Y + .6, -.8], [2.45, Y + 2.6, -.8], [2.45, Y + 2.6, .8], [2.45, Y + .6, .8]], [[3.9, Y - .5, -.5], [4.7, Y + .5, -.5], [4.7, Y + .5, .5], [3.9, Y - .5, .5]], G);
  const a = [4.25, Y + .05, 0], b = [8.6, Y - 6.2, 0], q = t => a.map((v, i) => v + (b[i] - v) * t); s.rod(a, b, .5, 0xb3babd, { n: 14, cap: true });
  if (hi) { [.02, .5, .985].forEach(t => s.sub(q(t), [0, 0, -Math.PI + Math.atan2(b[0] - a[0], a[1] - b[1])], () => s.flange([0, 0, 0], .68, 'y', C.steel, { t: .16 }))); }
  if (hi) s.rod(q(.995), q(1.012), .43, C.black, { n: 14, cap: true });
  s.bar([lx + w, Y - 7.5, 0], q(.62), .16, .2, C.steel); s.bar([lx + w, Y - 3.2, 0], q(.6), .12, .14, C.steel);
  // platform with ladder opening, knee braces
  const yP = Y - .5, x0 = -5.2, x1 = 3.3, zF = -4, zB = 2.6;
  if (hi) { s.deck(x0, -4, x1, -1, yP); s.deck(x0, 1, x1, zB, yP); s.deck(-2.6, -1, -2.05, 1, yP); [[-1.1, -3.6], [-1.1, 2.4], [1.1, -3.6], [1.1, 2.4]].forEach(([x, z]) => s.bar([x * 1.6, yP - 4, z > 0 ? d : -d], [x * 1.6, yP - .4, z], .16, .2, C.blue)); s.bar([x0 + .1, yP - .4, 0], [-lx - w, yP - 4.4, 0], .16, .2, C.blue); s.deck(x0, -1, x0 + .35, 1, yP); } else s.deck(x0, zF, x1, zB, yP);
  s.rail([[x0, yP, zF], [x1, yP, zF], [x1, yP, zB], [x0, yP, zB], [x0, yP, zF]], { gap: 3.4 });
  s.ladder([-lx - w, 0], [-1, 0], .55, yP, { off: 1.5, w: 1.4, cage: 8.5, top: 0 });
  if (hi) { s.pic('warn', [-lx, 5, -d - .02], .8, .8); s.pipe([[-lx - .3, .55, d + .12], [-lx - .3, Y + 1.2, d + .12], [-lx - .3, Y + 1.2, hd + .1]], .06, C.dark, { n: 6, R: .3 }); }
  return s.done('elevator');
}
