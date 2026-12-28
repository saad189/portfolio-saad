// Steel-frame mill shed / godown, 60 × 40 ft, 24 ft to the eaves. The long side faces the yard (−z).
import { finish, rng } from './kit.js';
import { drift } from './_surfaces.js';
import { builder, signs } from './_building.js';

export const variants = ['godown', 'open side'];

export function build({ variant = 'godown', lod = 0, seed = 1 } = {}) {
  const b = builder(lod), far = b.far, r = rng(seed), W = 60, D = 40, E = 24, RISE = 6, P = 7, open = variant === 'open side';
  const wall = open ? 'sheetGrey' : 'sheetWhite', roof = open ? 'sheetRust' : 'sheetBlue', trim = open ? 0x5e6a66 : 0x2f5f86, frame = open ? 0x8a4a34 : 0x7e8a90;
  b.box('concrete', [W + 5, .45, D + 5], [0, 0, 0], { bev: .12, color: drift(.15, 40) });
  const S = b.sides(W, D, .45), bays = [0, 15, 30, 45, 60], H = E - .45, top = x => H + RISE * (1 - Math.abs(x - D / 2) / (D / 2));
  // openings per wall: h = clear height, from the floor
  const gates = { front: open ? [] : [{ x: 22.5, y: 0, w: 12, h: 14 }, { x: 52, y: 0, w: 11, h: 14 }], back: [{ x: 37.5, y: 0, w: 11, h: 13 }], left: [{ x: 20, y: 0, w: 14, h: 16 }], right: [] };
  const doors = { front: open ? [] : [{ x: 7.5, y: 0, w: 3.6, h: 7 }], back: [], left: [], right: [{ x: 7, y: 0, w: 3.6, h: 7 }] };

  Object.entries(S).forEach(([k, s], i) => {
    const long = k === 'front' || k === 'back', L = long ? W : D, holes = [...gates[k], ...doors[k]]; if (open && k === 'front') return;
    s.wall('brick', { x0: long ? 0 : .8, x1: long ? L : L - .8, y1: P, t: .8, holes, off: i * 2.25 });
    // piers in every bay, standing 5 in proud, with a sloping concrete ledge between
    const piers = (long ? bays : [0, 13, 27, 40]).filter(x => !holes.some(h => Math.abs(x - h.x) < h.w / 2 + .6));
    piers.forEach(x => { const c = Math.min(L - .8, Math.max(.8, x)); s.box('brick', [1.6, P + .6, .5], [c, 0, -.2], { bev: .05, off: [c * 1.5, (P + .6) / 2] }); far || s.box('concrete', [1.8, .3, .75], [c, P + .6, -.15], { bev: .06 }); });
    let x = 0; [...holes].sort((p, q) => p.x - q.x).concat({ x: L + .1, w: 0, h: 99 }).forEach(h => { if (h.h > P) { const e = h.x - h.w / 2 - .1; if (e > x) s.box('concrete', [e - x, .28, .55], [(x + e) / 2, P - .02, .05], { rot: [-.12, 0, 0] }); x = h.x + h.w / 2; } });
    s.ribbed(wall, { x1: L, y0: P + .1, y1: long ? H : top, brk: long ? [] : [D / 2], holes, z: .28, inner: open, off: i * 5, color: drift(.1, 50) });
    s.dirt('drip', { x1: L, y0: H - 9, y1: H - .3, holes, z: .1, off: i * 4, color: 0x7b6a55 }); s.dirt('splash', { x1: L, y0: 0, y1: 3.2, holes, off: i * 3 }); s.dirt('splash', { x1: L, y0: P + .1, y1: P + 3, holes, z: .12, off: i * 7, color: 0x9a8468 });
    [0, L].forEach(x => s.box('steel', [.5, H - P, .5], [x + (x ? -.2 : .2), P, .2], { color: trim }));
    gates[k].forEach((h, j) => {
      s.shutter(h, { color: [0x9fb0b6, 0xa8adaa, 0x8fa6b2][(i + j) % 3], deep: .5, guide: 0x4d565b });
      [-1, 1].forEach(q => s.box('concrete', [.9, h.h + .1, 1.3], [h.x + q * (h.w / 2 + .4), 0, .3], { bev: .08 })); s.box('concrete', [h.w + 2.6, 1.1, 1.4], [h.x, h.h + .95, .3], { bev: .08 });
      // canopy on brackets, and a ramp
      const c = s.frame(0, h.h + 3.75, 0); c.g.rotation.x = Math.PI / 2 - .14; c.ribbed(roof, { x0: h.x - h.w / 2 - 2, x1: h.x + h.w / 2 + 2, y0: -5, y1: 0, inner: true }); s.box('steel', [h.w + 4, .5, .16], [h.x, h.h + 2.72, -4.95], { color: trim });
      if (!far) [-1, 0, 1].forEach(q => { const X = h.x + q * (h.w / 2 + 1.2); s.bar('steel', [X, h.h + 1, -.1], [X, h.h + 2.85, -4.2], .18, .18, { color: frame }); s.bar('steel', [X, h.h + 3.35, 0], [X, h.h + 2.9, -4.7], .16, .2, { color: frame }); });
      s.box('concrete', [h.w + 1.5, .3, 5], [h.x, -.32, -3.6], { rot: [-.07, 0, 0] }); s.lamp(h.x, h.h + 5.6, { reach: 2.2 });
      s.dirt('drip', { x0: h.x - h.w / 2 - 1.3, x1: h.x + h.w / 2 + 1.3, y0: h.h - 2, y1: h.h + 2, z: -.42, holes: [h], off: 7 });
    });
    doors[k].forEach(h => { s.door(h, { color: 0x3c7a9a, plain: true }); s.box('concrete', [h.w + 1.6, .3, 2.4], [h.x, h.h + .5, -.9], { bev: .05 }); });
    // louvres high up, rust running from them
    (long ? [7.5, 22.5, 37.5, 52.5] : [10, 30]).forEach(x => { if (far) return s.box('steel', [9, 2.4, .2], [x, H - 4, .15], { color: 0x54707f }); s.louvre({ x, y: H - 4, w: 9, h: 2.4 }, { z: .14, color: open ? 0x6d7a76 : 0x5b86a6 }); s.dirt('drip', { x0: x - 4.5, x1: x + 4.5, y0: H - 9, y1: H - 4.1, z: .08, color: 0x9a5c36, off: x * 1.7 }); });
  });

  // roof: two ribbed slopes with clear strips, edge trims, gutters
  const over = 2, a = Math.atan2(RISE, D / 2), run = (D / 2 + over) / Math.cos(a), Y = E + RISE + .25;
  [0, Math.PI].forEach((turn, i) => {
    const f = b.frame(0, 0, 0, turn), s = f.frame(-W / 2 - over, Y, 0); s.g.rotation.set(Math.PI / 2 - a, 0, 0); const L = W + 2 * over;
    s.ribbed(roof, { x1: L, y0: -run, y1: 0, inner: true, off: i * 6, color: drift(.16, 45) });
    [12, 28, 44].forEach(x => { if (far) return s.quads(wall, q => q.strip(x + .5, -.05, x + 3.5, -.05, -run + 3, -3, -3), { color: 0xbfd8d2 }); s.ribbed(wall, { x0: x + .5, x1: x + 3.5, y0: -run + 3, y1: -3, z: -.05, color: 0xbfd8d2 }); });
    [0, L].forEach(x => s.box('steel', [.35, run, .9], [x, -run, .15], { color: trim }));
    const gy = Y - run * Math.sin(a) - .55, gz = -run * Math.cos(a) - .15;
    if (far) f.box('steel', [L, .6, .6], [0, gy, gz], { color: trim });
    else { [[.08, .6, -.3], [.6, .08, 0], [.08, .5, .3]].forEach(([w, h, z]) => f.box('steel', [L, h, w], [0, gy, gz + z], { color: trim })); for (let x = -W / 2; x <= W / 2; x += 6) f.box('steel', [.12, .12, .7], [x, gy + .54, gz], { color: frame }); }
    (far ? [] : [-W / 2 + .9, 0, W / 2 - .9]).forEach(x => { if (open && !turn && !x) return; f.downpipe(x, gy - 1.4, .6, { z: -D / 2 - .75, neck: [x, gy + .1, gz], color: trim, r: .2 }); });
  });
  b.box('steel', [W + 2 * over, .16, 1.9], [0, Y + .16, 0], { color: trim });
  // ridge ventilators
  [-19, 0, 19].forEach(x => {
    b.box('steel', [11, 1.7, 2.6], [x, Y - .25, 0], { color: open ? 0x4e4640 : 0x3b4a52 });
    if (!far) [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) b.box('steel', [10.8, .07, .5], [x, Y + .3 + k * .42, s * 1.45], { color: 0xaab3b5, rot: [s * .6, 0, 0] }); [-5.4, 0, 5.4].forEach(q => b.box('steel', [.2, 1.7, .5], [x + q, Y - .2, s * 1.4], { color: trim })); });
    [-1, 1].forEach(s => b.box(far ? 'steel' : roof, [12, .12, 2.6], [x, Y + 1.62, s * 1.2], { rot: [s * .3, 0, 0], color: far ? trim : undefined })); b.box('steel', [12, .16, .5], [x, Y + 2.02, 0], { color: trim });
  });

  // steel frames: seen from outside only when a side is open
  if (open) {
    const F = b.frame(-W / 2, .45, 0); b.box('concrete', [W - .4, .1, D - .4], [0, .45, 0], { color: 0xd8d0c2 });
    bays.forEach(x => {
      const X = Math.min(W - 1.1, Math.max(1.1, x));
      [-1, 1].forEach(s => { const z = s * (D / 2 - 1.3); if (far) F.box('steel', [.7, H, 1], [X, 0, z], { color: frame }); else { F.box('steel', [.12, H, 1], [X, 0, z], { color: frame }); [-1, 1].forEach(q => F.box('steel', [.8, H, .12], [X, 0, z + q * .5], { color: frame })); F.box('concrete', [1.8, .9, 1.9], [X, 0, z], { bev: .1 }); }
        F.bar('steel', [X, H - .7, z], [X, H + RISE - .9, 0], .5, .9, { color: frame }); if (!far) F.bar('steel', [X, H - 5, z], [X, H + .4, z - s * 5], .3, .4, { color: frame }); });
      if (!far) { F.bar('steel', [X, H - .9, -D / 2 + 1], [X, H - .9, D / 2 - 1], .3, .4, { color: frame }); [-10, 0, 10].forEach(z => F.bar('steel', [X, H - .8, z], [X, H + RISE * (1 - Math.abs(z) / 20) - 1.2, z], .25, .25, { color: frame })); }
    });
    if (!far) for (let i = -4; i <= 4; i++) if (i) F.bar('steel', [.6, H + RISE * (1 - Math.abs(i) / 4.4) - .3, i * 4.4], [W - .6, H + RISE * (1 - Math.abs(i) / 4.4) - .3, i * 4.4], .2, .35, { color: frame });
    // a sheeted fascia over the open side
    S.front.ribbed(wall, { x1: W, y0: H - 4, y1: H, z: .05, inner: true }); S.front.dirt('drip', { x1: W, y0: H - 4, y1: H, z: -.12, color: 0x8a5a38 }); S.front.box('steel', [W, .35, .5], [W / 2, H - 4.2, .15], { color: trim });
    // sacks in stacks, a few left on the floor
    [[-20, 9, 4], [-8.5, 10, 3], [13, 9, 4]].forEach(([x, z, n]) => { if (far) return b.box('plasterWhite', [9.4, n * 1.02, 6.2], [x, .5, z], { color: 0xe6d3a4 }); for (let y = 0; y < n; y++) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (y === n - 1 ? r() > .4 : i || j) b.sack([x + i * 3.15 + (r() - .5) * .2, .55 + y * 1.02, z + j * 2.05], { size: [3.2, 1.12, 2.1], m: 'plasterWhite', color: [0xdcc79c, 0xcdb486, 0xe6dcc6][Math.floor(r() * 3)], turn: (r() - .5) * .14 }); });
  } else {
    const f = S.front, m = signs('shed-sign', [['GODOWN 1', '#2f5f86', '#f4efe0'], ['NO SMOKING', '#f0e9d8', '#b03a2e']]);
    f.board(m, 0, 2, [9, 2.6], [37.4, 10.6, -.05]); f.board(m, 1, 2, [3.6, 1.1], [12.6, 4.6, -.12]);
    if (!far) {   // fire buckets, meter box with conduit, pallets against the wall
      f.box('steel', [6.4, .16, .3], [37.5, 5, -.35], { color: 0x8a2c22 }); [-2.3, -.8, .8, 2.3].forEach(q => f.cyl('steel', .38, .95, [37.5 + q, 3.75, -.6], { top: .55, seg: 10, color: 0xc23a2b }));
      f.box('steel', [1.5, 2, .5], [3, 4, -.5], { color: 0x9aa6a4, bev: .06 }); f.pipe('steel', [[3, 6, -.45], [3, 7.9, -.45], [3, 7.9, -.1], [3, 19, -.1]], .07, { color: 0x6d7678 });
    }
    [[31.6, 0], [32.4, .1]].forEach(([x, t], k) => { const p = f.frame(x + 1, .1, -1.5 - k * .55); p.g.rotation.x = .28 + t; if (far) p.box('steel', [4, 4, .4], [0, 0, 0], { color: 0xa88658 }); else { [.3, 1.1, 1.9, 2.7, 3.5].forEach(y => p.box('steel', [4, .45, .1], [0, y - .2, 0], { color: 0xb08d5c })); [-1.7, 0, 1.7].forEach(q => p.box('steel', [.3, 3.8, .35], [q, .1, .22], { color: 0x96754a })); } });
  }
  return finish(b.g, 'shed');
}
