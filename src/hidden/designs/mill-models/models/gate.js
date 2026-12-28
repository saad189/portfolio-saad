// Main mill gate: 30 ft between brick pillars, double steel gate, sign beam, guard cabin and boundary wall. The road is in front (−z).
import * as THREE from 'three';
import { finish } from './kit.js';
import { drift } from './_surfaces.js';
import { builder, signs } from './_building.js';

export const variants = ['open', 'closed'];
const PI = Math.PI;

export function build({ variant = 'open', lod = 0 } = {}) {
  const b = builder(lod), far = b.far, open = variant === 'open', PH = 17, green = 0x2f6b4f, dark = 0x24503c, steel = 0x59646a;
  // drive with a kerb and gate rail
  b.box('slabs', [29.6, .22, 22], [0, 0, 1], { color: drift(.18, 30) }); [-1, 1].forEach(s => b.box('concrete', [.7, .5, 22], [s * 15.1, 0, 1], { bev: .08, color: s ? 0xf0e8d8 : 0xffffff })); b.box('steel', [30, .06, .3], [0, .2, .3], { color: 0x6b5a4c });
  if (!far) for (let i = 0; i < 6; i++) b.box('steel', [4.6, .13, .8], [-12.4 + i * 4.95, .2, -7], { color: i % 2 ? 0x34383a : 0xe0b23a, bev: .05 });   // speed hump

  // pillars
  [-1, 1].forEach(s => { const x = s * 17.2, z = .6, f = b.frame(x - 2, 0, z - 2); b.box('concrete', [5, 1.4, 5], [x, 0, z], { bev: .15 }); b.box('brick', [4, PH - 1.4, 4], [x, 1.4, z], { off: [s * 1.5, PH / 2] });
    [4.6, 9.4, 14].forEach(y => b.box('concrete', [4.3, .5, 4.3], [x, y, z], { bev: .08, color: 0xf3ead8 })); b.box('concrete', [5, .55, 5], [x, PH, z], { bev: .14 }); b.box('concrete', [4.2, .5, 4.2], [x, PH + .55, z], { bev: .12 });
    if (!far) { f.box('concrete', [2.2, 2.9, .2], [2, 5.8, -.06], { bev: .06, color: 0xf3ead8 }); f.box('brick', [1.6, 2.3, .16], [2, 6.1, -.14], { color: 0xd9b59a }); f.lamp(2, 11.4, { reach: 1.6, color: 0x34403c }); }
    b.sides(4, 4, 0, x, z).front.dirt('drip', { x1: 4, y0: PH - 4, y1: PH, z: -.02, off: s * 3 }); b.sides(4, 4, 0, x, z).right.dirt('drip', { x1: 4, y0: PH - 4, y1: PH, z: -.02, off: s * 5 }); [['front', 1], ['right', 6], ['left', 2], ['back', 4]].forEach(([k, o]) => b.sides(5, 5, 0, x, z)[k].dirt('splash', { x1: 5, y0: 0, y1: 1.4, off: o + s })); });

  // sign beam: two trusses side by side carrying the board
  { const y = PH + 1.05, L = 15.4 + 3.6, T = z => { [0, 3].forEach(h => b.bar('steel', [-L, y + h, z], [L, y + h, z], .3, .3, { color: steel })); if (far) return [-L, -L + 5, L - 5, L].forEach(x => b.bar('steel', [x, y, z], [x, y + 3, z], .3, .3, { color: steel })); for (let i = 0; i <= 12; i++) { const x = -L + 2 * L * i / 12; b.bar('steel', [x, y, z], [x, y + 3, z], .18, .18, { color: steel }); if (i < 12) b.bar('steel', [x, i % 2 ? y : y + 3, z], [x + L / 6, i % 2 ? y + 3 : y, z], .14, .14, { color: steel }); } };
    T(-.1); T(1.4); if (!far) for (let i = 0; i <= 12; i += 2) [0, 3].forEach(h => b.bar('steel', [-L + L * i / 6, y + h, -.1], [-L + L * i / 6, y + h, 1.4], .14, .14, { color: steel }));
    const m = signs('gate-signs', [['RICE & FLOUR MILL', '#1f5e3a', '#f7edcf'], ['ALL VEHICLES STOP HERE', '#f1e8d4', '#a8322a'], ['VISITORS: REPORT TO GUARD', '#e7b440', '#33261a'], ['WEIGH FIRST', '#2a6ea3', '#ffffff']]), f = b.frame(0, 0, -.35);
    f.board(m, 0, 4, [27, 3.6], [0, y - .3, 0], { edge: 0xc9a14a }); f.box('steel', [27.3, 3.9, .06], [0, y - .45, .14], { color: dark }); f.box('steel', [28, .3, .5], [0, y + 3.45, -.05], { color: dark }); if (!far) [-9, -3, 3, 9].forEach(x => { f.tube('steel', [[x, y + 3.6, 0], [x, y + 4.5, -.7], [x, y + 4.2, -1.9]], .06, { color: 0x34403c, n: 7 }); f.cyl('steel', .5, .4, [x, y + 3.8, -2], { top: .14, seg: 9, color: 0x34403c }); });
    b.frame(17.2 - 2, 0, -1.4).board(m, 2, 4, [3.3, 1.05], [2, 3, -.05]); b.frame(-17.2 - 2, 0, -1.4).board(m, 1, 4, [3.3, 1.05], [2, 3, -.05]); }

  // gate leaves: x runs from the hinge, sheet below, bars and spear tops above
  const leaf = (f, k) => { const L = 14.88, y = .55, sheetH = 5.6, HT = 11; [[.2, 0], [L - .2, 0], [L / 2, 0]].forEach(([x]) => f.box('steel', [.4, HT, .4], [x, y, 0], { color: green })); [0, sheetH, 8.4, HT - .3].forEach(h => f.box('steel', [L, .35, .36], [L / 2, y + h, 0], { color: green }));
    if (far) { f.box('steel', [L - .4, sheetH, .12], [L / 2, y, 0], { color: 0x3c8262 }); for (let i = 1; i < 10; i++) f.box('steel', [.2, 5.2, .1], [L * i / 10, y + sheetH, 0], { color: green }); return; }
    f.box('steel', [L - .5, sheetH, .08], [L / 2, y, 0], { color: 0x3c8262 }); [0, 1].forEach(p => { const x0 = .4 + p * L / 2, w = L / 2 - .6, cx = x0 + w / 2; for (let i = 1; i < 6; i++) [-.09, .09].forEach(z => f.box('steel', [.22, sheetH - .4, .1], [x0 + w * i / 6, y + .3, z], { color: 0x357556 }));
      [-.2, .2].forEach(z => { f.box('steel', [2.1, 2.1, .1], [cx, y + sheetH / 2 - .9, z], { color: 0xd9b04a, rot: [0, 0, PI / 4], bev: .03 }); f.box('steel', [1.5, 1.5, .14], [cx, y + sheetH / 2 - .6, z], { color: green, rot: [0, 0, PI / 4], bev: .03 }); }); });
    for (let i = 1; i < 26; i++) { const x = L * i / 26, h = 1.15 + Math.sin(i / 26 * PI) * .9; f.box('steel', [.14, HT - sheetH + h, .14], [x, y + sheetH, 0], { color: dark }); f.add('steel', new THREE.ConeGeometry(.17, .55, 4), [x, y + HT + h + .2, 0], { color: 0xd9b04a }); if (i % 2) f.add('steel', new THREE.TorusGeometry(.34, .05, 4, 8), [x + L / 52, y + 7.3, 0], { color: 0xd9b04a }); }
    [1.6, 9].forEach(h => f.cyl('steel', .28, .9, [0, y + h, 0], { seg: 8, color: 0x3d4448 })); f.cyl('steel', .34, .34, [L - .5, .2, 0], { seg: 10, color: 0x3d4448, rot: [PI / 2, 0, 0] });
    f.box('steel', [.7, 1.4, .3], [L - .7, y + 3.8, -.26], { color: 0x3d4448 }); f.dirt('splash', { x0: .3, x1: L - .3, y0: y, y1: y + 2.6, z: -.17 - .1, off: k * 6 }); f.dirt('drip', { x0: .3, x1: L - .3, y0: y + 2.4, y1: y + sheetH, z: -.16, color: 0x6b4a30, off: k * 9 }); };
  const A = open ? 1.42 : 0; leaf(b.frame(-15, 0, .6, -A), 0); { const f = b.frame(15, 0, .6, A); f.g.scale.x = -1; leaf(f, 1); }

  // boundary wall on both sides: plastered brick, piers, sloped coping, wire on angled posts
  [-1, 1].forEach(s => { const L = s > 0 ? 12 : 17, f = b.frame(s > 0 ? 28.1 : -19.2 - L, 0, .1), h = 8, posts = s > 0 ? [.8, 4.4, 8, 11.2] : [.8, 4.6, 8.6, 12.6, 16.2], end = posts.at(-1); f.wall('plasterCream', { x1: L, y1: h, t: .8, off: s * 6 }); f.box('brick', [L, 1.3, 1.1], [L / 2, 0, .4]); f.box('concrete', [L, .16, 1.25], [L / 2, 1.3, .4], { bev: .05 }); f.coping('concrete', 0, L, h, .8, { over: .22, h: .4 });
    (s > 0 ? [.8, 11.4] : [.1, 8.5, 16.6]).forEach(x => { f.box('plasterCream', [1.5, h + .5, 1.5], [x, 0, .4], { bev: .06, color: 0xf0dcc0 }); f.box('concrete', [1.9, .4, 1.9], [x, h + .5, .4], { bev: .1 }); if (!far) f.dirt('splash', { x0: x - .75, x1: x + .75, y0: 0, y1: 2.6, z: -.38, off: x * 3 }); });
    f.dirt('drip', { x1: L, y0: h - 5, y1: h, off: s * 7 }); f.dirt('splash', { x1: L, y0: 1.4, y1: 4.2, off: s * 5 }); const g = f.frame(L, 0, .8, PI); g.dirt('drip', { x1: L, y0: h - 5, y1: h, off: s * 2 }); g.dirt('splash', { x1: L, y0: 0, y1: 3.4, off: s * 8, z: -.2 });
    if (!far) { posts.forEach(x => f.bar('steel', [x, h + .3, .4], [x, h + 2, -.5], .12, .12, { color: 0x6f7a7c })); [0, .5, 1].forEach(t => f.bar('steel', [.8, h + .9 + t * 1.05, .1 - t * .58], [end, h + .9 + t * 1.05, .1 - t * .58], .05, .05, { color: 0x7d8688 })); }
    else f.box('steel', [L - 1, .08, .08], [L / 2, h + 1.8, -.4], { color: 0x7d8688 }); });

  // guard cabin in the line of the wall, with a hatch to the road, a window to the drive and its door inside
  { const w = 8.4, d = 8, cx = 24, cz = 2.6, y0 = .5, y1 = 9.4, S = b.sides(w, d, 0, cx, cz), wl = 'plasterCream'; b.box('concrete', [w + 1.6, y0, d + 1.6], [cx, 0, cz], { bev: .08 });
    const front = [{ x: 4.4, y: 3.6, w: 4.6, h: 3.6 }], left = [{ x: 2.4, y: 3.6, w: 2.8, h: 3.6 }], bk = [{ x: 2.6, y: y0, w: 3, h: 7 }, { x: 6.2, y: 3.8, w: 2.4, h: 3 }];
    S.front.wall(wl, { x1: w, y0, y1, t: .6, holes: front }); S.back.wall(wl, { x1: w, y0, y1, t: .6, holes: bk, off: 3 }); S.left.wall(wl, { x0: .6, x1: d - .6, y0, y1, t: .6, holes: left, off: 6 }); S.right.wall(wl, { x0: .6, x1: d - .6, y0, y1, t: .6, off: 9 });
    S.front.window(front[0], { color: 0x3a5f78, cols: 3, shade: 1.6 }); S.front.box('concrete', [5.6, .22, 1.5], [4.4, 3.4, -.6], { bev: .05 }); S.left.window(left[0], { color: 0x3a5f78, bars: false }); S.back.door(bk[0], { color: 0x2f5f86 }); S.back.window(bk[1], { color: 0x3a5f78 });
    Object.entries(S).forEach(([k, f], i) => { const L = i < 2 ? w : d, hs = { left, front, back: bk }[k] ?? []; f.dirt('drip', { x1: L, y0: y1 - 3.6, y1, holes: hs, off: i * 4 }); f.dirt('splash', { x1: L, y0, y1: y0 + 2.6, holes: hs, off: i * 6 }); if (k !== 'back') f.box('brick', [L, .9, .1], [L / 2, y0, -.02]); });
    b.box('concrete', [w + 2.6, .55, d + 2.6], [cx, y1, cz], { bev: .1, color: drift(.2, 12) }); [['left', d], ['front', w], ['back', w], ['right', d]].forEach(([k, L]) => b.sides(w + 2.6, d + 2.6, 0, cx, cz)[k].box('steel', [L + 2.6, .3, .08], [(L + 2.6) / 2, y1 + .12, -.02], { color: green }));
    b.lathe('steel', far ? [[1.6, 0], [1.6, 2.1], [.4, 2.8], [0, 3]] : [[0, 0], [1.5, 0], [1.6, .3], [1.6, 2.1], [1.1, 2.6], [.4, 2.8], [.4, 3], [0, 3]], [cx + 1.8, y1 + .55, cz + 1.8], { seg: 14, color: 0x4b87b3 });
    if (!far) { S.front.lamp(7.6, 8, { reach: 1.2, color: 0x34403c });
      // guard's chair and a bench by the door
      const c = b.frame(15.9, 0, 11, PI / 2); c.g.position.set(20.5, 0, 9.4); c.box('steel', [1.6, .12, 1.5], [0, 1.5, 0], { color: 0xd8dcd6, bev: .04 }); c.box('steel', [1.6, 1.7, .12], [0, 1.6, .75], { color: 0xd8dcd6, rot: [.14, 0, 0], bev: .04 }); [[-.7, -.6], [.7, -.6], [-.7, .65], [.7, .65]].forEach(([x, z]) => c.box('steel', [.14, 1.5, .14], [x, 0, z], { color: 0xc3c8c2 }));
      // a plastic drum, a stop board on a stand, a fire bucket
      b.lathe('steel', [[0, 0], [.85, 0], [.95, .3], [.95, 2.6], [.8, 2.9], [0, 2.9]], [-17.5, 0, 5], { seg: 14, color: 0x3f7fa6 }); b.cyl('steel', .38, .95, [21, .5, -1.9], { top: .55, seg: 10, color: 0xc23a2b }); b.cyl('steel', .38, .95, [22.3, .5, -1.9], { top: .55, seg: 10, color: 0xc23a2b }); } }
  return finish(b.g, 'gate');
}
