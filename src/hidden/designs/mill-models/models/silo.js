// Corrugated galvanised grain silo, 33 ft across, 45 ft high; flat bottom on a slab or hopper bottom on columns.
import * as THREE from 'three';
import { mat, canvasTex, normalTex } from './kit.js';
import { yard, C, shade, steelMat, roughMat, latheGeo } from './_steel.js';
export const variants = ['flat bottom', 'hopper bottom'];

const corr = () => { // one tile = one curved sheet: 8 waves high, side seam with bolts
  const W = 8, map = canvasTex('silo-sheet', 512, (c, n, r) => {
    for (let y = 0; y < n; y++) { const k = .5 + .5 * Math.sin(y / n * W * 2 * Math.PI), v = 205 + k * 40; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, n, 1); }
    for (let i = 0; i < 70; i++) { const x = r() * n, y = r() * n, l = 40 + r() * 200, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(96,84,66,${r() * .14})`); g.addColorStop(1, 'rgba(96,84,66,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + r() * 14, l); }
    c.fillStyle = 'rgba(40,40,40,.28)'; c.fillRect(0, 0, 5, n); c.fillRect(0, n - 6, n, 6);
    for (let i = 0; i < W * 2; i++) for (const x of [14, 34]) { c.fillStyle = 'rgba(50,52,54,.85)'; c.beginPath(); c.arc(x, (i + .5) * n / W / 2, 4.5, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - 1, (i + .5) * n / W / 2 - 1.5, 2, 0, 7); c.fill(); }
    for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(50,52,54,.7)'; c.beginPath(); c.arc((i + .5) * n / 24, n - 18, 3.5, 0, 7); c.fill(); }
  });
  const h = canvasTex('silo-sheet-h', 512, (c, n) => { for (let y = 0; y < n; y++) { const v = 128 + 120 * Math.sin(y / n * W * 2 * Math.PI); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, n, 1); } }, { data: true });
  return mat('silo-corrugated', { vertexColors: true, map, normalMap: normalTex('silo-sheet-n', h, 7), metalness: .5, roughness: .42 });
};

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const s = yard(lod, seed), { hi, R } = s, hop = variant === 'hopper bottom', r = 16.2, Y0 = hop ? 16.5 : .9, Y1 = 34.2, top = 43.4, N = hi ? 60 : 18, SH = hi ? 12 : 10;
  const P = (az, q, y) => [Math.sin(az) * q, y, -Math.cos(az) * q], out = az => [Math.sin(az), -Math.cos(az)];
  // wall: every sheet gets its own shade of zinc
  const rings = Math.round((Y1 - Y0) / 2.85), prof = [...Array(rings + 1)].map((_, i) => [r, Y0 + (Y1 - Y0) * i / rings]), tone = [...Array(SH * rings)].map(() => .86 + R() * .2 - (R() < .08 ? .12 : 0));
  s.add(latheGeo(hi ? prof : [prof[0], prof[rings]], N, { uvN: SH, uvV: (Y1 - Y0) / rings, tint: (j, i) => shade(0xc0c7ca, hi ? tone[(Math.floor(j / N * SH + (i % 2) * .5) % SH) + i * SH] : .95) }), undefined, corr());
  // roof: 24 pressed panels with raised ribs, drip edge, collar and cap
  const K = 24, e = r + .55, yE = Y1 - .15, sl = (top - yE) / (e - 1.8), yR = q => yE + (e - q) * sl;
  const rt = [...Array(K)].map(() => .9 + R() * .14);
  s.add(latheGeo([[e - .1, yE - .3], [e, yE], ...(hi ? [[9, yR(9)]] : []), [1.8, top]], hi ? 48 : 20, { tint: (j, i) => shade(0xb9c0c3, hi ? rt[j >> 1] : .95) }));
  s.lathe([[0, Y1 - .4], [e - .1, yE - .3]], hi ? 48 : 20, C.dark, { lo: 20 });
  for (let i = 0; i < (hi ? K : 0); i++) { const a = (i + .0) / K * Math.PI * 2; s.bar(P(a, e, yE + .08), P(a, 1.9, top + .08), .16, .26, 0xaab2b5); }
  s.lathe([[1.9, top - .1], [1.9, top + .7], [2.15, top + .72], [2.15, top + .9], [.5, top + 1.5], [0, top + 1.55]], 24, 0xc3c9cb, { lo: 8 });
  if (hi) { s.lathe([[10.2, yR(10.2) + .02], [10.35, yR(10.35) + .3], [10.2, yR(10.2) + .3]], 48, C.steel); [.9, 2.4, 3.95, 5.4].forEach(a => { const p = P(a, 7, yR(7)); s.cyl([p[0], p[1] - .3, p[2]], .55, 1.3, C.galv, { n: 14 }); s.lathe([[.85, 0], [.85, .18], [0, .55]], 14, 0xc3c9cb, { at: [p[0], p[1] + 1, p[2]] }); }); }
  // stiffeners
  const ST = hi ? 24 : hop ? 6 : 8; for (let i = 0; i < ST; i++) { const a = (i + .5) / ST * Math.PI * 2, o = out(a); if (!hi) { s.bar(P(a, r + .08, Y0), P(a, r + .08, Y1), .5, .2, C.galv, { up: [o[0], 0, o[1]] }); continue; } s.bar(P(a, r + .14, Y0), P(a, r + .14, Y1), .34, .3, shade(C.galv, .92 + R() * .12), { up: [o[0], 0, o[1]] }); s.bar(P(a, r + .06, Y0), P(a, r + .06, Y1), .62, .08, C.galv, { up: [o[0], 0, o[1]] }); if (!hop) s.box(...((p) => [p[0] - .4, .8, p[2] - .4, p[0] + .4, .95, p[2] + .4])(P(a, r + .2, 0)), C.steel); }
  // ladder with cage, then up the roof to the hatch
  const la = .62, o = out(la), wl = P(la, r + .3, 0);
  s.ladder([wl[0], wl[2]], o, hop ? 0 : .9, Y1 + .4, { cage: 9, from: Y0, off: .75, top: 3.2 });
  const side = [-o[1], 0, o[0]]; s.ladderLine(P(la, e - .1, yE + .55), P(la, 2.4, yR(2.4) + .55), side, 1.4, C.galv, 1.1);
  if (hi) [-1, 1].forEach(k => { const q = (d, u) => { const p = P(la, d, yR(d) + u); return [p[0] + side[0] * k * 1.1, p[1], p[2] + side[2] * k * 1.1]; }; s.rod(q(e - .3, 2.9), q(2.6, 2.9), .07, C.yellow, { n: 6 }); [e - .3, 12.5, 9, 5.6, 2.6].forEach(d => s.rod(q(d, .1), q(d, 2.9), .06, C.yellow, { n: 5 })); });
  const ha = la + .3, hp = P(ha, 11.6, yR(11.6)); s.sub(hp, [0, -ha, 0], () => s.sub([0, 0, 0], [-Math.atan(sl), 0, 0], () => { s.box(-1.2, 0, -1.2, 1.2, .5, 1.2, C.galv); s.box(-1.35, .5, -1.35, 1.35, .68, 1.35, 0xc9ced0, { c: .05 }); if (hi) { s.rod([-.4, .85, -.9], [.4, .85, -.9], .05, C.dark); s.bolts([[-.9, .68, .9], [.9, .68, .9]], .12, .1); } }));
  if (!hop) {
    s.lathe([[17.6, 0], [17.6, .75], [17.45, .9], [0, .9]], 60, C.concrete, { m: roughMat(), lo: 20 });
    // walk-in door, front
    s.box(-1.75, 1.1, -r - .55, 1.75, 7.6, -r + .7, C.steel); s.box(-1.45, 1.4, -r - .68, 1.45, 7.3, -r - .5, 0xb6bdc0, { c: .06 });
    if (hi) { [2.6, 4.35, 6.1].forEach(y => { s.box(-1.3, y - .1, -r - .82, 1.3, y + .1, -r - .66, C.galv); s.box(-1.6, y - .16, -r - .86, -1.25, y + .16, -r - .6, C.dark); s.wheel([1.05, y, -r - .95], .22, 'z', C.dark); }); s.pic('warn', [.1, 5.25, -r - .69], .9, .9); s.lathe([[0, 0], [.42, 0], [.42, .1], [0, .1]], 16, C.dark, { at: [0, 3.5, -r - .68], rot: [-Math.PI / 2, 0, 0] }); }
    s.box(-2.3, 0, -r - 3.6, 2.3, .45, -r - 1.2, C.concrete, { m: roughMat(), c: .06 });
    // aeration fan
    if (hi) { const a = -.72, q = P(a, r + 3.1, 0); s.sub([q[0], 0, q[2]], [0, -a, 0], () => { s.box(-1.7, 0, -1.6, 1.7, .5, 1.6, C.concrete, { m: roughMat(), c: .05 }); s.lathe([[0, 0], [1.4, 0], [1.4, 1.1], [0, 1.1]], 24, C.blue, { at: [-.55, 2, 0], rot: [0, 0, -Math.PI / 2] }); s.lathe([[1.5, 0], [1.5, .08], [1.3, .08]], 24, C.blue, { at: [-.6, 2, 0], rot: [0, 0, -Math.PI / 2] }); s.prism([[-.55, .8, .2], [.55, .8, .2], [.55, 1.9, .2], [-.55, 1.9, .2]], [[-1.1, .95, 3.2], [1.1, .95, 3.2], [1.1, 2.1, 3.2], [-1.1, 2.1, 3.2]], C.blue); s.motor([.55, 2, 0], 'x', 1, .42, 1.2, C.green); s.box(-.7, .5, -.9, 1.6, 1.1, .9, C.dark); s.cyl([-1, 2, 0], .7, .5, C.galv, { axis: 'x', n: 16 }); s.pic('fins', [-1.01, 2, 0], .95, .95, '-x'); }); }
  } else {
    // ring beam, columns, bracing, cone and slide gate
    s.lathe([[r - .2, Y0 - 1.1], [r + .5, Y0 - 1.1], [r + .5, Y0 - .95], [r + .15, Y0 - .9], [r + .15, Y0 - .15], [r + .5, Y0 - .1], [r + .5, Y0 + .05], [r - .1, Y0 + .05]], 60, C.blue, { lo: 10 });
    const yb = 3.4, L = hi ? 12 : 8, cone = q => yb + (q - 1) / (r - .3 - 1) * (Y0 - 1 - yb), M = hi ? 48 : 16, ct = [...Array(24)].map(() => .84 + R() * .2);
    s.add(latheGeo([[0, yb], [1, yb], ...(hi ? [[8.5, cone(8.5)]] : []), [r - .3, Y0 - 1]], M, { tint: (j, i) => shade(0xb2b9bc, hi ? ct[j >> 1] : .9) }));
    if (hi) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; s.bar(P(a, 1.05, yb - .05), P(a, r - .3, Y0 - 1.05), .12, .22, C.steel); }
    if (hi) s.lathe([[8.6, cone(8.6) - .5], [9, cone(8.6) - .5], [9, cone(9)]], 48, C.blue);
    for (let i = 0; i < L; i++) { const a = (i + .5) / L * 6.2832, b = (i + 1.5) / L * 6.2832, n = out(a), q = r + .1; s.ibeam(P(a, q, .5), P(a, q, Y0 - 1.1), .9, 1, C.blue, { up: [n[0], 0, n[1]] }); const p = P(a, q, 0); s.box(p[0] - 1.1, 0, p[2] - 1.1, p[0] + 1.1, .5, p[2] + 1.1, C.concrete, { m: roughMat(), c: .06 }); if (hi) s.sub([p[0], .5, p[2]], [0, -a, 0], () => { s.box(-.75, 0, -.75, .75, .1, .75, C.steel); s.bolts([[-.6, .1, -.6], [.6, .1, -.6], [.6, .1, .6], [-.6, .1, .6]]); }); if (i % 2 && i !== L / 2 - 1) { const t = hi ? .09 : .12; s.rod(P(a, q, 1.2), P(b, q, Y0 - 1.5), t, C.steel); s.rod(P(b, q, 1.2), P(a, q, Y0 - 1.5), t, C.steel); } else if (hi) s.rod(P(a, q, 9), P(b, q, 9), .11, C.steel); }
    s.lathe([[r + 1.9, 0], [r + 1.9, .28], [0, .28]], 60, shade(C.concrete, .92), { m: roughMat(), lo: 16 });
    s.box(-1.1, yb - .7, -1.1, 1.1, yb, 1.1, C.galv, { c: .05 }); s.box(-1.1, yb - .5, -2.6, 1.1, yb - .3, -1, C.steel); s.frus(0, 0, yb - 1.6, 1, 1, yb - .7, 1.7, 1.7, C.galv);
    if (hi) { s.wheel([0, yb - .4, -2.8], .55, 'z'); s.rod([0, yb - .4, -1], [0, yb - .4, -2.9], .07, C.steel); }
  }
  return s.done('silo', { amount: .4 });
}
