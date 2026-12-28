// Small village mosque, about 40 × 34 ft with 45 ft minarets: a five-arch prayer hall behind a walled court.
import * as THREE from 'three';
import { finish } from './kit.js';
import { drift } from './_surfaces.js';
import { builder, opening } from './_building.js';

export const variants = ['white + green', 'one minaret'];   // one minaret = the compound's: hall 34 × 24 ft + a 5.6 ft arcade, green dome, four small corner domes, the minaret by itself at the outer corner of the court
const PI = Math.PI;

export function build({ variant = variants[0], lod = 0 } = {}) {
  const one = variant === 'one minaret', b = builder(lod), far = b.far, W = 34, Z0 = one ? -13.1 : -4, A = one ? 5.6 : 4.2, D = one ? 24 + A : 20.5, PL = 1.8, H = 16.5, white = 'plasterWhite', green = 0x2f7d58, light = 0x8fc3a0, warm = 0xfaf6ec, gold = 0xd9b04a;
  // platform with a banded edge and steps, court floor
  if (!far) b.box('concrete', [40, .3, 35], [0, 0, 0], { color: drift(.2, 30) }); b.box(white, [39, PL - .3, 34], [0, .3, 0], { color: warm }); b.box(white, [39.5, .3, 34.5], [0, PL - .28, 0], { bev: .08, color: light });
  b.box('concrete', [38, .1, 33], [0, PL, 0], { color: drift(.12, 20, 0xf6efe2) }); [[0, 3], [.6, 2], [1.2, 1]].forEach(([y, d]) => b.box('concrete', [10, .6, d], [0, y, -17.2 - d / 2], { bev: .06, color: 0xf4ecdf }));
  b.sides(39, 34).front.dirt('splash', { x1: 39, y0: .3, y1: PL - .1 }); b.sides(39, 34).right.dirt('splash', { x1: 34, y0: .3, y1: PL - .1, off: 9 });

  // eight-pointed star made of two turned squares
  const star = (f, x, y, s, c = green, z = -.05) => { if (far) return; f.box(white, [s, s, .14], [x, y - s / 2, z], { color: c }); f.box(white, [s, s, .14], [x, y - s / 2, z - .02], { color: c, rot: [0, 0, PI / 4] }); if (s !== 1) f.box(white, [s * .5, s * .5, .1], [x, y - s / 4, z - .1], { color: warm, rot: [0, 0, PI / 8] }); };
  const arch = (x, w, h, y = PL + .1) => ({ x, y, w, h, arch: 'point' });
  // a raised moulding that follows an arch
  const mould = (f, h, t, z, color, d = .16) => { if (far) return; const n = 5, O = opening({ ...h, w: h.w + 2 * t, h: h.h + t * 1.3 }, n), I = opening(h, n); f.quads(white, q => { for (let i = 1; i < O.length; i++) { const [a, c, e, g] = [O[i], O[i - 1], I[i - 1], I[i]], Z = z - d; q.add([...g, Z], [...e, Z], [...c, Z], [...a, Z], g, e, c, a); q.add([...c, z], [...a, z], [...a, Z], [...c, Z], c, a, a, c); if (d > .16) q.add([...g, z], [...e, z], [...e, Z], [...g, Z], g, e, e, g); } }, { color }); };

  // hall: thick arcade in front, doors and coloured glass behind it
  const S = b.sides(W, D, 0, 0, Z0 + D / 2), base = PL + .1, side = [arch(4.6, 4.4, 9.4), arch(10.2, 4, 9.4), arch(23.8, 4, 9.4), arch(29.4, 4.4, 9.4)], mid = arch(17, 7, 13);
  { const f = S.front; f.wall(white, { x1: W, y0: base, y1: H, t: 1.4, holes: [...side, mid], color: warm }); side.forEach(h => mould(f, h, .38, 0, green));
    if (!far) f.wall(white, { x0: 1, x1: W - 1, y0: base, y1: H - .6, t: .5, z: A, holes: [...side, mid].map(h => ({ ...h, w: h.w - 1, h: h.h - 1.6 })), color: 0xe9efe2 });
    [...side, mid].forEach(h => { const k = { ...h, w: h.w - 1, h: h.h - 1.6 }, spring = h === mid ? 7.6 : 5.6; if (far) { f.pane('glass', h, -.06, { color: 0x4d6a5c }); return; }
      f.pane('steel', k, A + .3, { color: 0x2c6b4e }); const n = h === mid ? 4 : 2; for (let i = 0; i < n; i++) { const x = k.x - k.w / 2 + k.w * (i + .5) / n; [[.4, 2.2], [3, 2.2]].forEach(([y, q]) => f.box('steel', [k.w / n - .45, q, .12], [x, base + y, A + .22], { color: 0x3f8a66, bev: h === mid ? .04 : 0 })); } f.box('steel', [k.w, .25, .2], [k.x, base + spring, A + .2], { color: warm });
      const fan = [0xd8b968, 0x6f9fb0, 0xb8705c, 0x6f9fb0, 0xd8b968]; fan.forEach((c, i) => (h === mid || i % 4) && f.box('glass', [.5, k.h - spring - 1.4 - Math.abs(i - 2) * .55, .1], [k.x + (i - 2) * k.w * .165, base + spring + .4, A + .22], { color: c })); });
    f.box('concrete', [W - 2, .08, A - .2], [W / 2, base, A / 2 + .3], { color: 0xefe6d6 });
    // tall centre frame
    const y1 = 21.5, x0 = 11.8, x1 = 22.2, F = b.frame(-W / 2, 0, Z0 - 1.3); F.wall(white, { x0, x1, y0: base, y1, t: 1.6, holes: [mid], color: warm }); mould(F, mid, .5, 0, green, .2); if (far) F.pane('glass', mid, -.06, { color: 0x4d6a5c });
    [x0 + .45, x1 - .45].forEach(x => { F.box(white, [.55, y1 - base - 1.6, .22], [x, base, -.08], { color: green }); }); F.box(white, [x1 - x0 - .3, .5, .22], [17, y1 - 1.7, -.08], { color: green });
    for (let i = 0; i < 5; i++) star(F, 13.4 + i * 1.8, 17.2, .85); [13.35, 20.65].forEach(x => star(F, x, 14.4, 1, gold)); F.coping(white, x0, x1, y1, 1.6, { h: far ? 1 : .45, over: .3, color: light });
    for (let i = 0; i < 7; i++) merlon(F, x0 + .9 + i * 1.43, y1 + .45, .8); F.dirt('drip', { x0, x1, y0: y1 - 4.5, y1, holes: [mid], off: 4 }); F.dirt('splash', { x0, x1, y0: base, y1: base + 3, holes: [mid] });
    side.forEach((h, i) => star(f, h.x, 13.2, 1.15, i % 3 ? green : gold)); (far ? [] : [1.4, 7.4, 26.6, 32.6]).forEach(x => f.box(white, [.6, H - base, .2], [x, base, -.08], { color: light })); }
  function merlon(f, x, y, w) { if (far) return; const q = new THREE.Shape(opening({ x: 0, y: 0, w, h: 1.4, arch: 'point' }, 2).map(p => new THREE.Vector2(...p))); f.add(white, new THREE.ExtrudeGeometry(q, { depth: .4, bevelEnabled: false }), [x, y, .15], { color: warm }); }
  // sides and back. at: windows, feet back from the front; the compound's arcade is open at both ends
  const at = one ? [10.5, 17.6, 24.7] : null, sideHoles = k => (at ? at.map(x => k === 'left' ? D - x : x) : [6, 11, 16]).map(x => ({ x, y: 5, w: 2.8, h: 6.6, arch: 'point' })), end = k => one ? [{ x: k === 'left' ? D - 3.5 : 3.5, y: base, w: 3, h: 8.8, arch: 'point' }] : [];
  ['right', 'left'].forEach((k, i) => { const f = S[k], hs = sideHoles(k); f.wall(white, { x0: k === 'left' && one ? 0 : 1.4, x1: k === 'left' && one ? D - 1.4 : D, y0: base, y1: H, t: 1, holes: [...hs, ...end(k)], color: warm, off: i * 5 }); hs.forEach(h => { f.window(h, { color: green, cols: 1, deep: .55, stain: true }); mould(f, h, .3, 0, light, .12); }); end(k).forEach(h => { mould(f, h, .3, 0, green, .14); if (far) f.pane('glass', h, -.03, { color: 0x4d6a5c }); }); if (!far && !one) f.box(white, [D, .7, .16], [D / 2, base, -.06], { color: green }); });
  { const f = S.back; f.wall(white, { x0: 1, x1: W - 1, y0: base, y1: H, t: 1, color: warm, off: 3 }); f.box(white, [W, .7, .16], [W / 2, base, -.06], { color: green }); b.lathe(white, far ? [[3, 0], [3, 12], [0, 14.3]] : [[3, 0], [3, 11.5], [3.3, 11.7], [3.3, 12.2], [2.6, 13.4], [1.4, 14.2], [0, 14.5]], [0, .3, Z0 + D - .4], { seg: 16, color: warm }); b.lathe(white, [[3.12, 10.6], [3.12, 11.2]], [0, .3, Z0 + D - .4], { seg: 16, color: green }); [7, 27].forEach(x => { const h = { x, y: 9, w: 2, h: 3.4, arch: 'point' }; f.pane('glass', h, -.03, { color: 0x3d5550 }); mould(f, h, .3, 0, light, .14); }); if (!far) f.downpipe(4, H - .5, .6, { color: 0xbfc4ba }); }
  Object.entries(S).forEach(([k, f], i) => { const L = i < 2 ? W : D, hs = k === 'front' ? [...side, { x: 17, y: 0, w: 10.4, h: 30 }] : i > 1 ? [...sideHoles(k), ...end(k)] : [];
    f.dirt('drip', { x1: L, y0: H - 6, y1: H - .1, holes: hs, off: i * 4 }); f.dirt('splash', { x1: L, y0: base, y1: base + 3.4, holes: hs, off: i * 6, z: -.16 });
    if (k !== 'front') { f.box(white, [L + .8, .55, 1.2], [L / 2, H, .2], { bev: .1, color: light }); f.wall(white, { x1: L, y0: H + .5, y1: H + (far ? 2.8 : 2), t: .6, color: warm }); for (let x = 1; x < L; x += 2.9) merlon(f, x, H + 2, 1.3); }
    else [[0, 11.7], [22.3, W]].forEach(([p, q]) => { f.box(white, [q - p + .4, .55, 1.4], [(p + q) / 2, H, .2], { bev: .1, color: light }); f.wall(white, { x0: p, x1: q, y0: H + .5, y1: H + (far ? 2.8 : 2), t: .6, color: warm }); for (let x = p + 1; x < q; x += 2.3) merlon(f, x, H + 2, 1.3); }); });
  b.box('concrete', [W - 1, .4, D - 1], [0, H + .1, Z0 + D / 2], { color: drift(.2, 24) });

  // dome on its drum, two small ones beside it
  const finial = (x, y, z, s) => { if (far) return b.add('steel', new THREE.ConeGeometry(.32 * s, 3.6 * s, 4), [x, y + 1.6 * s, z], { color: gold }); b.lathe('steel', [[.3, 0], [.15, .4], [.5, .9], [.12, 1.5], [.28, 1.9], [.05, 3]].map(([p, q]) => [p * s, q * s]), [x, y, z], { seg: 6, color: gold }); b.add('steel', new THREE.TorusGeometry(.45 * s, .08 * s, 3, 8, PI * 1.5), [x, y + 3.4 * s, z], { color: gold, rot: [0, 0, PI * .75] }); };
  const domed = one ? { color: green, groove: 0x235a40 } : { color: warm, groove: 0x4f9b74 };
  { const z = Z0 + (one ? A + 12 : 10.8), y = H + .4; b.lathe(white, far ? [[7.7, 0], [7.7, 4], [8.2, 4.8], [7.2, 4.9]] : [[8.4, 0], [8.4, .7], [7.7, .9], [7.7, 4], [8.2, 4.2], [8.2, 4.8], [7.2, 4.9]], [0, y, z], { seg: 24, color: warm }); b.lathe(white, [[7.76, 3.1], [7.76, 3.75]], [0, y, z], { seg: 24, color: green });
    if (!far) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, f = b.frame(Math.sin(a) * 7.75, y, z + Math.cos(a) * 7.75, a + PI), h = { x: 0, y: 1.1, w: 1.3, h: 1.9, arch: 'point' }; f.pane('glass', h, -.04, { color: 0x4a6c62 }); }
    b.dome(white, 7.3, 9.4, [0, y + 4.8, z], { ribs: 24, rings: 9, ...domed }); finial(0, y + 13.9, z, 1.1);
    const small = one ? [-13.9, 13.9].flatMap(x => [[x, Z0 + A + 2.4, .7], [x, Z0 + D - 3.2, .7]]) : [[-12, z + 1, 1], [12, z + 1, 1]], by = (k, P) => P.map(([r, h]) => [r * k, h * k]);
    small.forEach(([x, z, k]) => { b.lathe(white, by(k, far ? [[3, 0], [2.8, 2.35]] : [[3, 0], [3, 1.8], [3.3, 1.9], [3.3, 2.3], [2.6, 2.35]]), [x, y, z], { seg: 16, color: warm }); if (!far) b.lathe(white, by(k, [[3.05, 1], [3.05, 1.4]]), [x, y, z], { seg: 16, color: green }); b.dome(white, 2.7 * k, 3.5 * k, [x, y + 2.3 * k, z], { ribs: 10, rings: 5, ...domed }); if (!far) finial(x, y + 5.7 * k, z, .6 * k); }); }

  // minarets
  (one ? [1] : [-1, 1]).forEach(s => { const x = one ? 18.4 : s * 17.2, z = one ? -19.8 : Z0 - .4, P = [x, PL, z],   // by itself it stands on the ground
      T = b.sides(4.6, 4.6, 0, x, z);
    if (one) b.box(white, [5.2, PL, 5.2], [x, 0, z], { bev: .1, color: warm }); if (!far) b.box(white, [5, 1.4, 5], P, { bev: .15, color: light }); b.box(white, [4.6, far ? 17 : 15.6, 4.6], [x, far ? PL : PL + 1.4, z], { color: warm }); b.box(white, [5.2, .6, 5.2], [x, 18.4, z], { bev: .15, color: green });
    Object.values(T).forEach((f, i) => { if (i === 1 && !one) return; const h = { x: 2.3, y: 4.6, w: 2.2, h: 8.6, arch: 'point' }; if (!far) { mould(f, h, .3, 0, green, .16); f.pane(white, h, -.03, { color: 0xd6e6d4 }); star(f, 2.3, 15.3, 1, gold); } f.dirt('drip', { x1: 4.6, y0: 13, y1: 18.4, off: i * 5 + s, z: -.02 }); f.dirt('splash', { x1: 5, x0: -.4, y0: PL, y1: PL + 3, off: i * 7, z: -.24 }); });
    const oct = { seg: 8, flat: true, turn: PI / 8 }; b.lathe(white, far ? [[2.2, 0], [1.85, 10], [3.1, 12.2], [1.5, 12.4]] : [[2.3, 0], [2.1, 1], [1.95, 1.1], [1.85, 10], [2.1, 10.3], [2.1, 10.8], [2.5, 11.2], [2.95, 11.9], [3.1, 12], [3.1, 12.4], [1.5, 12.4]], [x, 19, z], { ...oct, color: warm });
    (far ? [] : [[2.02, 3.2, .4], [1.98, 6.8, .4], [2.18, 10.35, .4]]).forEach(([r, y, h]) => b.lathe(white, far ? [[r, 0], [r, h]] : [[r - .1, 0], [r, .06], [r, h]], [x, 19 + y, z], { ...oct, color: green }));
    if (far) b.lathe(white, [[2.95, 0], [2.95, 1.9]], [x, 31.4, z], { ...oct, color: green }); else for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI, c = (i + 1.5) / 8 * 2 * PI, p = [x + Math.sin(a) * 2.9, 31.4, z + Math.cos(a) * 2.9], q = [x + Math.sin(c) * 2.9, 31.4, z + Math.cos(c) * 2.9], up = (v, h) => [v[0], v[1] + h, v[2]]; b.bar('steel', up(p, 1.9), up(q, 1.9), .16, .16, { color: green }); b.bar('steel', p, up(p, 2.1), .18, .18, { color: green }); b.bar('steel', up(p, .35), up(q, .35), .08, .08, { color: green }); b.bar('steel', up(p, .4), up(q, 1.85), .06, .06, { color: light });
      b.cyl(white, .17, 4.2, [x + Math.sin(a) * 1.45, 34.4, z + Math.cos(a) * 1.45], { seg: 6, open: true, color: warm }); }
    b.lathe(white, far ? [[1.5, 0], [1.6, 3.2]] : [[1.5, 0], [1.45, 3], [1.75, 3.2], [1.75, 3.5], [0, 3.5]], [x, 31.2, z], { ...oct, color: warm }); if (far) b.lathe(white, [[1.5, 0], [1.5, 4.2]], [x, 34.4, z], { ...oct, color: 0x8b9a8c });
    b.lathe(white, far ? [[2.05, 0], [1.6, .6]] : [[0, 0], [1.9, 0], [2.05, .15], [2.05, .5], [1.6, .6]], [x, 38.4, z], { ...oct, color: green }); b.dome(white, 1.65, 3, [x, 39, z], { ribs: 10, rings: 5, ...domed }); finial(x, 41.9, z, .72);
    if (!far) [[-1, -1], [1, -1]].forEach(([i, j]) => { b.lathe('steel', [[.08, 0], [.12, .5], [.3, .9], [.62, 1.2]], [x + i * 1.6, 33.7, z + j * 2.1], { seg: 6, color: 0x7f8a8a, rot: [-PI / 2, 0, i * .5] }); b.lathe('steel', [[.6, 1.19], [.1, .7]], [x + i * 1.6, 33.7, z + j * 2.1], { seg: 6, color: 0x3a4242, rot: [-PI / 2, 0, i * .5] }); }); });

  // court: low openwork wall, gate posts, wudu taps under a tin shade on one side
  const court = b.sides(38.4, 33.4, 0), low = (f, x0, x1) => { const hs = far ? [] : Array.from({ length: Math.floor((x1 - x0 - 1.4) / 1.95) }, (_, i) => ({ x: x0 + 1.5 + i * 1.95, y: base + .8, w: .95, h: 1.5, arch: 'point' })); f.wall(white, { x0, x1, y0: base, y1: base + 2.9, t: .5, holes: hs, color: warm }); f.coping(white, x0, x1, base + 2.9, .5, { over: .12, h: .28, color: light }); f.dirt('splash', { x0, x1, y0: base, y1: base + 2, holes: hs, off: x0 }); if (!far) f.dirt('drip', { x0, x1, y0: base + 1, y1: base + 2.9, holes: hs, off: x1 }); };
  low(court.front, 0, 13.6); low(court.front, 24.8, 38.4); low(court.right, .5, one ? 3.4 : 9.8); low(court.left, one ? 30 : 23.6, 32.9);
  [-5.6, 5.6].forEach(x => { b.box(white, [1.5, 4.6, 1.5], [x, base, -16.4], { bev: .1, color: warm }); b.box(white, [1.8, .4, 1.8], [x, base + 4.6, -16.4], { bev: .1, color: green }); if (!far) b.dome(white, .75, 1.2, [x, base + 5, -16.4], { ribs: 6, rings: 3, color: warm }); });
  if (!one) { const f = b.frame(-18.6, base, -15.6, -PI / 2), L = 9;       // faces the court (+x); the compound has its own taps under a canopy
    f.box(white, [L, 3.4, .5], [L / 2, 0, 0], { color: 0x9ccbb0 }); if (!far) f.box(white, [L, .5, .56], [L / 2, 2.6, 0], { color: green }); if (!far) f.box('concrete', [L, .1, 1.2], [L / 2, 0, -1.8], { color: 0x9fa9a2 }); f.box('concrete', [L, .8, 1], [L / 2, 0, -.7], { bev: .06, color: 0xe9e4d6 });
    if (!far) { f.pipe('steel', [[.3, 2.2, -.36], [L - .3, 2.2, -.36]], .07, { color: 0xc9cfcc }); for (let i = 0; i < 6; i++) { const x = .9 + i * 1.44; f.bar('steel', [x, 2.2, -.36], [x, 2.05, -.8], .1, .1, { color: 0xd8dcd8 }); f.bar('steel', [x, 2.05, -.76], [x, 1.8, -.78], .09, .09, { color: 0xd8dcd8 }); f.box('steel', [.3, .06, .08], [x, 2.24, -.6], { color: 0x3f86b0 }); f.cyl('concrete', .5, 1.15, [x, 0, -2.7], { seg: 8, color: 0xf2ecde }); } }
    const c = f.frame(0, 7.7, .3); c.g.rotation.x = PI / 2 - .16; c.ribbed('sheetGreen', { x0: -.4, x1: L + .4, y0: -4.4, y1: 0, inner: true }); [.2, L - .2].forEach(x => { f.bar('steel', [x, 0, -3.6], [x, 6.95, -3.6], .22, .22, { color: green }); if (far) return; f.bar('steel', [x, 3.4, 0], [x, 7.6, 0], .22, .22, { color: green }); f.bar('steel', [x, 7.55, .1], [x, 6.9, -4], .16, .2, { color: green }); }); }
  if (!far) {        // shoes left by the steps, a rack, a rolled mat and a lamp over the door
    const R = b.frame(8.6, base, -14.6); [0, 1.1, 2.2].forEach(y => R.box('steel', [4.4, .08, 1], [0, y + .15, 0], { color: 0x7d8a84 })); [-2.2, 2.2].forEach(x => R.box('steel', [.1, 2.6, 1], [x, 0, 0], { color: 0x7d8a84 })); const cs = [0x4a3324, 0x8a5a34, 0x2f3335, 0x9a7a4e];
    for (let i = 0; i < 13; i++) { const x = -1.8 + (i % 5) * .85, y = .23 + Math.floor(i / 5) * 1.1; [-.14, .14].forEach(q => R.box('steel', [.2, .22, .75], [x + q, y, -.05], { color: cs[i % 4] })); }
    [[2.6, -15.2, .3], [3.7, -14.7, -.2], [-3, -15, .1], [-3.9, -14.4, .6]].forEach(([x, z, t], i) => [-.17, .17].forEach(q => b.box('steel', [.22, .18, .8], [x + q, base, z + q - (one ? .8 : 0)], { color: cs[i], rot: [0, t, 0] }))); b.frame(-W / 2, 0, Z0 - 1.3).lamp(17, 15.6, { color: 0x2f5f4a, reach: 1.3 });
  }
  return finish(b.g, 'mosque');
}
