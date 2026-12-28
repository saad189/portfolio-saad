// Sahiwal / Cholistani cow: hump, dewlap, short horns, drooping ears.
import * as THREE from 'three';
import { rng } from './kit.js';
import { V3, lerp, ss, rgb, mix, flipX, noise, chain, field, skin, thin, dress, blade, tube, put, tuft, upper, solid, shanks, centred, hoof, eye, sideOf, hide, headFrame, frameGroup, once, turnOf, cycle } from './_quadruped.js';

export const variants = ['standing', 'grazing', 'lying', 'calf'];

const front = (dz = 0) => [[.42, 3.35, -1.1, .2, .46], [.56, 2.68, -1.34, .23, .36], [.54, 2.1, -1.1 + dz * .3, .19, .3], [.49, 1.62, -1.15 + dz * .6, .125, .165], [.47, 1.24, -1.19 + dz * .8, .132, .15], [.47, 1.04, -1.16 + dz * .85, .09, .108], [.47, .6, -1.15 + dz, .072, .092], [.47, .39, -1.15 + dz, .108, .126], [.47, .2, -1.21 + dz, .086, .098], [.47, .12, -1.24 + dz, .1, .12]];
const hind = (dz = 0) => [[.4, 3.45, 1.95, .3, .56], [.56, 2.85, 1.8, .28, .6], [.57, 2.3, 1.74, .21, .4], [.5, 1.88, 2.08 + dz * .3, .12, .2], [.46, 1.56, 2.36 + dz * .6, .1, .15], [.46, 1.32, 2.36 + dz * .7, .094, .125], [.46, .64, 2.27 + dz, .074, .098], [.46, .39, 2.24 + dz, .108, .128], [.46, .2, 2.17 + dz, .086, .098], [.46, .12, 2.13 + dz, .1, .12]];
const legTone = t => [ss(.45, .95, t), 0];

function pose(variant, yaw, lod) {
  const calf = variant === 'calf', lying = variant === 'lying', graze = variant === 'grazing', dy = lying ? -1.88 : 0, c = [], feet = [], legs = [];
  const b = calf ? .8 : 1;
  c.push(chain([[0, 2.95, -1.78, .4, .56], [0, 3.0, -1.2, .66 * b, .95 * b], [0, 2.96, -.4, .86 * b, 1.05 * b], [0, 2.88, .5, .99 * b, 1.09 * b], [0, 2.95, 1.3, .93 * b, 1.0 * b], [0, 3.2, 2.05, .72 * b, .78 * b], [0, 3.3, 2.45, .46, .52, .36]].map(r => [r[0], r[1] + dy, ...r.slice(2)]), { k: .1 }));
  for (const s of [-1, 1]) {
    c.push(chain([[s * .56 * b, 3.76 * (calf ? .97 : 1) + dy, 1.55, .12, .1]], { k: .4 }), chain([[s * .26, 3.62 + dy, 2.62, .11, .11]], { k: .35 }));
    if (!lying) for (const [rows, z] of [[front(s < 0 ? .12 : -.14), 0], [hind(s < 0 ? -.3 : .1), 1]]) { const own = s < 0 ? flipX(rows) : rows; legs.push(own); c.push(chain(upper(own, lod), { k: z ? .22 : .17, tone: legTone })); if (z) { const q = rows[4]; c.push(chain([[s * q[0], q[1] + .12, q[2] + .1, .055, .13, .05]], { k: .1, tone: () => legTone(.5) })); } const e = rows.at(-1); feet.push([s * e[0], e[2] - .02]); }
  }
  if (!calf) c.push(chain([[0, 3.9 + dy, -.62, .14, .14], [0, 4.1 + dy, -.98, .2, .3], [0, 4.06 + dy, -1.3, .19, .28], [0, 3.86 + dy, -1.6, .13, .2]], { k: .26 }));
  if (!calf && !lying) c.push(chain([[0, 2.02, 1.15, .3, .22], [0, 1.95, 1.5, .37, .33], [0, 2.1, 1.85, .3, .3]], { k: .16, tone: () => [0, 1] }));
  // neck + head
  const poll = graze ? [-Math.sin(yaw) * .5, 1.42, -2.95] : lying ? [-Math.sin(yaw) * .8, 2.72, -2.6] : [-Math.sin(yaw) * .8, 4.42, -2.72], pitch = graze ? 1.28 : lying ? .72 : .78, M = headFrame(poll, pitch, yaw * (graze ? .8 : 1.3), graze ? yaw * .3 : 0, calf ? 1.16 : 1), H = (x, y, z) => V3(x, y, z).applyMatrix4(M).toArray();
  const neck = graze ? [[0, 3.35, -1.2, .36, .72], [0, 2.95, -1.85, .27, .52], [poll[0] * .5, 2.22, -2.45, .22, .4], [...H(0, -.26, .16), .2, .3]] : [[0, 3.3 + dy, -1.2, .36, .72], [poll[0] * .1, 3.64 + dy, -1.85, .28, .55], [poll[0] * .5, 3.95 + dy, -2.3, .23, .44], [...H(0, -.24, .12), .2, .32]];
  c.push(chain(neck, { k: .3 }));
  if (!calf) c.push(chain(graze ? [[...H(0, -.52, .2), .07, .07], [poll[0] * .4, 1.95, -2.2, .075, .24], [0, 2.05, -1.75, .085, .34], [0, 2.05, -1.25, .11, .24], [0, 2.1, -.8, .12, .14]] : [[...H(0, -.52, .05), .07, .08], [poll[0] * .45, 3.2 + dy, -2.42, .075, .24], [poll[0] * .1, 2.62 + dy, -2.12, .085, .34], [0, 2.14 + dy, -1.6, .11, .28], [0, 2.1 + dy, -.9, .12, .16]], { k: .18, sub: 4 }), chain(graze ? [[...H(0, -.6, .2), .05, .05], [poll[0] * .45, 1.7, -2.28, .07, .07], [0, 1.76, -1.8, .075, .075], [0, 1.84, -1.3, .08, .08], [0, 1.98, -.85, .08, .08]] : [[...H(0, -.56, .0), .05, .05], [poll[0] * .45, 3.02 + dy, -2.62, .07, .07], [poll[0] * .1, 2.42 + dy, -2.38, .075, .075], [0, 1.92 + dy, -1.78, .08, .08], [0, 1.95 + dy, -.95, .08, .08]], { k: .12, sub: 4 }));
  const h = (rows, o) => lod || c.push(chain(rows, { M, sub: 2, ...o }));                                                // the far version has its own head
  h([[0, -.25, .06, .23, .26], [0, -.2, -.24, .28, .27], [0, -.2, -.52, .22, .24], [0, -.22, -.8, .172, .195], [0, -.24, -1.04, .19, .175], [0, -.25, -1.17, .19, .15]], { k: .1, tone: t => [ss(.72, .95, t), 0] });
  h([[0, -.48, .02, .15, .19], [0, -.5, -.38, .13, .16], [0, -.42, -.75, .1, .1], [0, -.405, -1.06, .13, .08]], { k: .09, tone: t => [ss(.8, 1, t) * .6, 0] });
  for (const s of [-1, 1]) { h([[s * .21, -.07, -.27, .075, .055, .13]], { k: .1 }); h([[s * .17, -.4, -.12, .09, .17, .17]], { k: .1 }); h([[s * .115, -.19, -1.22, .07, .062, .08]], { k: .06, tone: () => [1, 0] }); h([[s * .135, -.185, -1.32, .042, .03, .085]], { k: .03, cut: true }); }
  h([[0, .0, .04, .17, .08]], { k: .14 });
  if (lying) {
    for (const s of [-1, 1]) {
      const m = r => s < 0 ? flipX(r) : r;
      c.push(chain(m([[.4, 1.5, -1.15, .22, .5], [.52, .8, -1.25, .23, .38], [.5, .42, -1.25, .17, .24], [.44, .2, -1.85, .125, .14], [.4, .14, -1.98, .12, .12], [.36, .13, -1.7, .09, .095], [.33, .12, -1.25, .085, .09], [.32, .12, -1.05, .1, .11]]), { k: .22, tone: legTone }));
      c.push(chain(m([[.4, 1.6, 1.8, .32, .55], [.66, 1.1, 1.55, .3, .55], [.86, .62, 1.05, .2, .34], [.88, .3, 1.7, .14, .2], [.8, .2, 2.12, .1, .13], [.78, .16, 1.85, .09, .1], [.8, .13, 1.2, .08, .09], [.8, .13, .95, .1, .11]]), { k: .22, tone: legTone }));
    }
  }
  return { c, M, feet, legs, calf, lying, graze, dy };
}

function shape(variant, yaw, lod) {
  const S = pose(variant, yaw, lod), f = field(S.c, { ground: S.lying }), hc = V3(0, -.25, -.6).applyMatrix4(S.M); S.eyeX = [-1, 1].map(s => lod ? 0.25 : sideOf(f, S.M, -.15, -.33, s));
  const head = { M: S.M, h: .094, min: [-.62, -1.05, -1.65], max: [.62, .36, .42], has: (x, y, z, g) => Math.hypot(x - hc.x, y - hc.y, z - hc.z) < (S.calf ? .93 : .8) + g };
  const mc = V3(0, -.27, -1.18).applyMatrix4(S.M), muzzle = { M: S.M, h: .055, min: [-.45, -.7, -1.6], max: [.45, .2, -.75], has: (x, y, z, g) => Math.hypot(x - mc.x, y - mc.y, z - mc.z) < (S.calf ? .38 : .33) + g };
  if (lod) { S.skin = thin(skin(f, [{ h: .13 }]), 202, f, 2e-4); S.low = [solid([[0, -.26, .2, .17, .24], [0, -.3, -.28, .28, .34], [0, -.3, -.75, .175, .235], [0, -.3, -1.12, .2, .2], [0, -.28, -1.31, .13, .11]], { M: S.M, steps: 6, radial: 7 }), ...shanks(S.legs)]; return S; }
  const flap = { h: .112, has: (x, y, z, g) => !S.calf && Math.abs(x - S.M.elements[12] * .3) < .17 + g && z < -.95 + g && y < (S.graze ? 2.15 : 3.35 + S.dy) + g };
  S.skin = skin(f, S.lying ? [muzzle, head, flap, { h: .13, has: (x, y, z, g) => y < .26 + g }, { h: .2 }] : [muzzle, head, flap, { h: .103, has: (x, y, z, g) => y < 1.3 + g }, { h: .135, has: (x, y, z, g) => y < 1.8 + g || z > 1.75 - g && y < 2.4 + g || !S.calf && y > 3.95 - g && z < -.4 + g }, { h: S.calf ? .185 : .235 }]); return S;
}

const COATS = [   // [hide, patch, how much patch, patch size, low patches only]
  ['#8a4323', '#dfcdb0', 0, 1.0, 1], ['#a3572c', '#efe6d8', -.42, 1.2, 1], ['#d8c9b0', '#6e3218', -.22, 1.5, 0], ['#6f3119', '#e6d9c8', -.62, 1.1, 1], ['#dccfba', '#2c1f1a', -.3, 1.9, 0], ['#b0683a', '#f0e7da', .1, .9, 1],
];

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const r = rng(seed), kind = (r(), cycle(seed - 1, COATS.length)), turn = turnOf(r()), [A, B, amount, freq, low] = COATS[kind], base = rgb(A), alt = rgb(B), ink = rgb('#1b110d'), pinkC = rgb('#c98d78'), nose = rgb('#4b3730'), cream = rgb('#cbb69c'), black = rgb('#070403'), horn = [rgb('#2b221c'), rgb('#8d7c66')], s0 = Math.floor(r() * 1e6);
  const S = once(`cow ${variant} ${turn} ${lod}`, () => shape(variant, turn, lod)), inv = S.M.clone().invert(), q = V3(), group = new THREE.Group();
  const patch = ([x, y, z]) => { q.set(x, y, z).applyMatrix4(inv); const inHead = ss(.5, -.1, q.z) * ss(1.3, .8, q.length() * .7); const Y = y - S.dy;
    let f = noise(x * freq * .9 + 5, Y * freq, z * freq * .8, s0) * .62 + (lod ? 0 : noise(x * 2.6, Y * 2.6, z * 2.6, s0 + 1) * .2 + noise(x * 8, Y * 8, z * 8, s0 + 2) * .03) + amount; if (low) f += (2.75 - Y) * .3 + (S.lying && y < .5 ? .6 : 0); 
    return lerp(f, Math.max(.16 - Math.abs(q.x) * 1.3 - Math.abs(q.z + .45) * .16 + noise(q.x * 7, q.y * 7, q.z * 7, s0) * .05 - ss(-.8, -.95, q.z) - ss(-.22, -.42, q.y) * .6, -1) + (low ? 0 : -.3), inHead); };
  const coat = ({ p: [x, y, z], n, dark, pink }, side) => {
    q.set(x, y, z).applyMatrix4(inv); let c = side ? alt : base; const Y = y - S.dy, light = side === !!low;                                                          // light = this spot is the pale colour
    const soft = noise(x * 1.4, Y * 1.4, z * 1.4, 3) * .5 + noise(x * 5, Y * 5, z * 5, 4) * .22; c = mix(c, light ? rgb('#b9a68e') : ink, .1 + soft * .12);
    c = mix(c, ink, dark * (light ? .22 : .5)); c = mix(c, light ? rgb('#a98f74') : ink, ss(.1, -.9, n[1]) * .38);                                                       // lower legs, underside
    if (!light) c = mix(c, ink, ss(3.75, 4.15, Y) * .22);
    c = mix(c, pinkC, pink * .8);
    if (q.z < .3 && Math.abs(q.y + .28) < .36) {
      const w = noise(q.x * 9, q.y * 9, q.z * 9) * .04, ex = Math.hypot(q.y + .15, (q.z + .33) * .75);
      c = mix(c, cream, ss(-.8, -.96, q.z + w) * .55); c = mix(c, nose, ss(-1.0, -1.1, q.z + w - q.y * .12));                                                // pale ring, then the bare nose
      c = mix(c, ink, ss(.19, .07, ex) * ss(.15, .22, Math.abs(q.x)) * .55);
      c = mix(c, black, ss(.075, .03, Math.hypot(Math.abs(q.x) - .135, (q.y + .185) * 1.25, (q.z + 1.29) * .7)));                                                 // nostrils
      if (q.z < -.72) c = mix(c, black, ss(.034, .006, Math.abs(q.y + .352 + (q.z + 1.1) * .1)) * ss(-.74, -.9, q.z) * .8); }                                       // mouth
    return c;
  };
  put(group, dress(S.skin, coat, patch), hide());
  S.low?.forEach(g => put(group, dress(g, coat, patch), hide()));
  const H = frameGroup(group, S.M), skinC = base, dk = mix(skinC, ink, low ? .45 : .2);
  for (const s of [-1, 1]) {
    eye(H, [s * S.eyeX[s < 0 ? 0 : 1], -.15, -.33], .08, { lod, open: S.calf ? 1.3 : 1, lid: '#' + new THREE.Color(...mix(base, ink, .72)).getHexString() });
    put(H, blade([[s * (lod ? .1 : .18), -.13, .08, .05], [s * .34, -.16, .12, .1], [s * .5, -.29, .1, .145], [s * .6, -.48, .02, .13], [s * .65, -.66, -.07, .03]], { face: [s * .25, -.35, -1], cup: u => lerp(.9, .25, u), thick: .035, steps: lod ? 3 : 8, cols: lod ? 2 : 5, color: (u, w, fr) => fr ? mix(rgb('#b98470'), dk, ss(.45, .95, Math.abs(w)) * .8 + u * .2) : mix(skinC, ink, .15 + u * .3) }), hide());
    if (!S.calf) put(H, tube([[s * (lod ? .04 : .13), -.04, .06, .08], [s * .25, .0, .1, .072], [s * .35, .1, .17, .054], [s * .39, .24, .26, .032], [s * .35, .36, .34, .007]], { steps: lod ? 3 : 11, radial: lod ? 3 : 8, side: [0, 0, 1], ring: .06, rings: 7, color: t => mix(horn[1], horn[0], ss(.35, .9, t) * .9 + ss(.12, 0, t) * .5) }));
  }
  const y0 = S.dy, sway = S.lying ? .35 : .06, tail = S.lying ? [[0, 1.85, 2.62, .085], [.08, 1.6, 2.82, .06], [.22, .8, 2.95, .045], [.42, .24, 2.98, .04], [.72, .09, 3.08, .035]] : [[0, 3.68, 2.66, .1], [0, 3.6, 2.86, .072], [sway * .3, 2.9, 2.95, .05], [sway, 2.1, 2.88, .038], [sway * 1.2, 1.4, 2.84, .034]];
  put(group, tube(tail, { steps: lod ? 4 : 11, radial: lod ? 4 : 7, color: t => mix(skinC, ink, .12 + t * .4) }));
  const e = tail.at(-1), tip = S.lying ? [.55, 0, .1] : [.04, -.72, -.03];
  tuft(group, [e[0], e[1] + (S.lying ? 0 : .1), e[2]], tip, { lod, color: t => mix(ink, dk, .3 - t * .2) });
  for (const [x, z] of S.feet) hoof(group, [x, z], .15, [rgb('#1d1613'), rgb('#4a3a30')], { lod });
  if (S.lying) for (const s of [-1, 1]) if (!lod) { hoof(group, [s * .32, -.92], .14, [rgb('#1d1613'), rgb('#3a2c25')], { turn: Math.PI, y: .06, tilt: .5 }); hoof(group, [s * .8, .85], .14, [rgb('#1d1613'), rgb('#3a2c25')], { y: .06, tilt: .5 }); }
  if (!lod && !S.calf && !S.lying) for (const [x, z] of [[.17, 1.35], [-.17, 1.35], [.16, 1.66], [-.16, 1.66]]) put(group, tube([[x * .95, 1.8, z, .055], [x, 1.62, z, .045], [x * 1.02, 1.52, z, .03]], { steps: 4, radial: 6, color: t => mix(pinkC, rgb('#8d5a4b'), t) }));
  if (S.calf) group.scale.set(.62, .62, .56);
  return centred(group, 'cow');
}
