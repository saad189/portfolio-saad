// Nili-Ravi water buffalo: near-black barrel, tightly curled horns, white blaze, socks and tail switch, often pale "wall" eyes.
import * as THREE from 'three';
import { rng } from './kit.js';
import { V3, lerp, ss, rgb, mix, flipX, noise, chain, field, skin, thin, dress, blade, tube, put, tuft, upper, solid, shanks, centred, hoof, eye, sideOf, hide, headFrame, frameGroup, once, turnOf } from './_quadruped.js';

export const variants = ['standing', 'grazing', 'lying'];

const front = (dz = 0) => [[.5, 3.3, -1.3, .24, .55], [.64, 2.55, -1.55, .26, .42], [.61, 1.95, -1.3 + dz * .3, .225, .34], [.56, 1.5, -1.33 + dz * .6, .155, .2], [.54, 1.14, -1.37 + dz * .8, .162, .182], [.54, .94, -1.34 + dz * .85, .115, .13], [.54, .58, -1.33 + dz, .098, .115], [.54, .4, -1.33 + dz, .135, .152], [.54, .22, -1.4 + dz, .112, .122], [.54, .13, -1.43 + dz, .125, .145]];
const hind = (dz = 0) => [[.5, 3.3, 2.05, .34, .66], [.68, 2.65, 1.9, .33, .7], [.67, 2.1, 1.84, .26, .48], [.59, 1.72, 2.16 + dz * .3, .155, .25], [.54, 1.44, 2.48 + dz * .6, .128, .185], [.53, 1.2, 2.48 + dz * .7, .118, .152], [.53, .62, 2.39 + dz, .098, .122], [.53, .4, 2.36 + dz, .135, .154], [.53, .22, 2.28 + dz, .112, .122], [.53, .13, 2.24 + dz, .125, .145]];
const leg = t => [ss(.45, .95, t), 0];

function pose(variant, yaw, lod) {
  const lying = variant === 'lying', graze = variant === 'grazing', dy = lying ? -1.55 : 0, c = [], feet = [], legs = [];
  c.push(chain([[0, 2.95, -2.05, .46, .62], [0, 3.0, -1.4, .82, 1.08], [0, 2.95, -.5, 1.06, 1.27], [0, 2.86, .5, 1.24, 1.32], [0, 2.95, 1.4, 1.16, 1.2], [0, 3.15, 2.2, .86, .9], [0, 3.15, 2.65, .54, .6, .36]].map(r => [r[0], r[1] + dy, ...r.slice(2)]), { k: .1 }));
  c.push(chain([[0, 3.9 + dy, -1.85, .16, .16], [0, 4.1 + dy, -1.3, .15, .16], [0, 4.2 + dy, -.6, .13, .14], [0, 4.14 + dy, .8, .1, .1], [0, 4.0 + dy, 2.2, .12, .12]], { k: .4 }));                      // the ridge of the back
  for (const s of [-1, 1]) {
    c.push(chain([[s * .74, 3.8 + dy, 1.75, .14, .12]], { k: .4 }), chain([[s * .32, 3.36 + dy, 2.92, .13, .13]], { k: .35 }));
    if (!lying) for (const [rows, z] of [[front(s < 0 ? .14 : -.16), 0], [hind(s < 0 ? -.32 : .1), 1]]) { const own = s < 0 ? flipX(rows) : rows; legs.push(own); c.push(chain(upper(own, lod), { k: z ? .24 : .2, tone: leg })); if (z) { const q = rows[4]; c.push(chain([[s * q[0], q[1] + .12, q[2] + .12, .065, .14, .06]], { k: .1, tone: () => leg(.5) })); } const e = rows.at(-1); feet.push([s * e[0], e[2] - .03]); }
  }
  if (!lying) c.push(chain([[0, 1.82, 1.15, .36, .24], [0, 1.72, 1.6, .46, .38], [0, 1.95, 2.02, .38, .34]], { k: .16, tone: () => [0, 1] }));
  const poll = graze ? [-Math.sin(yaw) * .5, 1.75, -3.2] : lying ? [-Math.sin(yaw) * .8, 2.75, -3.0] : [-Math.sin(yaw) * .8, 4.12, -3.12], pitch = graze ? 1.22 : lying ? .5 : .62, M = headFrame(poll, pitch, yaw * (graze ? .8 : 1.3), graze ? yaw * .3 : 0), H = (x, y, z) => V3(x, y, z).applyMatrix4(M).toArray();
  c.push(chain(graze ? [[0, 3.2, -1.4, .5, .88], [0, 2.85, -2.05, .38, .66], [poll[0] * .5, 2.35, -2.65, .3, .5], [...H(0, -.3, .16), .25, .38]] : [[0, 3.2 + dy, -1.4, .5, .9], [poll[0] * .1, 3.4 + dy, -2.05, .38, .7], [poll[0] * .5, 3.65 + dy, -2.6, .3, .53], [...H(0, -.3, .12), .25, .4]], { k: .3 }));
  c.push(chain([[0, 2.35 + dy, -2.2, .2, .4], [0, 1.98 + dy, -1.6, .26, .32]], { k: .35 }));                                                                           // brisket
  const h = (rows, o) => lod || c.push(chain(rows, { M, sub: 2, ...o }));                                                // the far version has its own head
  h([[0, -.29, .08, .28, .3], [0, -.22, -.26, .33, .31], [0, -.21, -.6, .265, .28], [0, -.24, -.95, .21, .225], [0, -.28, -1.24, .235, .2], [0, -.3, -1.4, .235, .17]], { k: .1, tone: t => [ss(.72, .95, t), 0] });
  h([[0, -.56, .02, .18, .22], [0, -.58, -.44, .155, .18], [0, -.5, -.88, .125, .12], [0, -.48, -1.27, .16, .09]], { k: .09, tone: t => [ss(.8, 1, t) * .6, 0] });
  for (const s of [-1, 1]) { h([[s * .25, -.08, -.29, .085, .06, .15]], { k: .12 }); h([[s * .2, -.46, -.14, .1, .19, .2]], { k: .12 }); h([[s * .14, -.235, -1.44, .085, .072, .09]], { k: .07, tone: () => [1, 0] }); h([[s * .165, -.225, -1.555, .05, .034, .1]], { k: .03, cut: true }); }
  h([[0, -.02, -.02, .24, .09, .16]], { k: .16 });
  if (lying) for (const s of [-1, 1]) {
    const m = r => s < 0 ? flipX(r) : r;
    c.push(chain(m([[.5, 1.75, -1.3, .24, .55], [.66, .95, -1.45, .26, .42], [.62, .48, -1.45, .2, .28], [.54, .25, -2.1, .155, .17], [.49, .17, -2.24, .15, .15], [.45, .16, -1.95, .115, .12], [.41, .15, -1.45, .1, .11], [.4, .15, -1.2, .125, .13]]), { k: .22, tone: leg }));
    c.push(chain(m([[.5, 1.75, 2.0, .36, .62], [.86, 1.25, 1.75, .34, .62], [1.12, .7, 1.2, .24, .4], [1.12, .34, 1.9, .17, .24], [1.02, .23, 2.36, .125, .16], [1.0, .18, 2.05, .11, .12], [1.02, .15, 1.35, .1, .11], [1.02, .15, 1.05, .125, .13]]), { k: .22, tone: leg }));
  }
  return { c, M, feet, legs, lying, graze, dy };
}

function shape(variant, yaw, lod) {
  const S = pose(variant, yaw, lod), f = field(S.c, { ground: S.lying }), at = (y, z, r) => { const p = V3(0, y, z).applyMatrix4(S.M); return (a, b, c, g) => Math.hypot(a - p.x, b - p.y, c - p.z) < r + g; };
  S.eyeX = [-1, 1].map(s => lod ? 0.3 : sideOf(f, S.M, -.17, -.36, s));
  const head = { M: S.M, h: .092, min: [-.72, -1.2, -1.85], max: [.72, .42, .5], has: at(-.3, -.7, .93) }, muzzle = { M: S.M, h: .06, min: [-.52, -.85, -1.85], max: [.52, .25, -.9], has: at(-.32, -1.4, .4) };
  if (lod) { S.skin = thin(skin(f, [{ h: .15 }]), 250, f); S.low = [solid([[0, -.32, .22, .2, .28], [0, -.34, -.3, .33, .39], [0, -.34, -.85, .22, .275], [0, -.36, -1.35, .25, .22], [0, -.36, -1.56, .19, .14]], { M: S.M, steps: 6, radial: 7 }), ...shanks(S.legs)]; }
  else S.skin = skin(f, S.lying ? [muzzle, head, { h: .125, has: (x, y, z, g) => y < .36 + g }, { h: .208 }] : [muzzle, head, { h: .112, has: (x, y, z, g) => y < 1.15 + g }, { h: .14, has: (x, y, z, g) => y < 1.62 + g || z > 1.9 - g && y < 2.15 + g }, { h: .215 }]);
  return S;
}

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const r = rng(seed), turn = turnOf(r()), s0 = Math.floor(r() * 1e6), brown = r() * .5, wall = r() < .5, sock = [.95, .55, 1.15, .75].map(q => q + (r() - .5) * .5), wide = .8 + r() * .5;
  const S = once(`buffalo ${variant} ${turn} ${lod}`, () => shape(variant, turn, lod)), inv = S.M.clone().invert(), q = V3(), group = new THREE.Group();
  const base = mix(rgb('#211d1d'), rgb('#33261f'), brown), white = rgb('#dcd3c4'), ink = rgb('#0b0909'), black = rgb('#040303'), dust = rgb('#5d5044'), pinkC = rgb('#7d5a50'), nose = rgb('#2a2424'), horn = [rgb('#15110f'), rgb('#4a423a')];
  const patch = ([x, y, z]) => {                                                                                       // > 0 = white
    q.set(x, y, z).applyMatrix4(inv); const n = noise(x * 5, y * 5, z * 5, s0) * .1 + noise(x * 2, y * 2, z * 2, s0 + 1) * .1;
    if (q.z < .3 && q.z > -1.9 && Math.abs(q.y + .3) < .5 && Math.abs(q.x) < .5) return Math.max(.2 * wide - Math.hypot(q.x * 1.25, (q.z + .3) * .62) - Math.max(0, -.1 - q.y) * 1.5 + n * .5, -1);
    if (S.lying) return -1; return sock[(z > .3 ? 2 : 0) + (x > 0 ? 1 : 0)] - y + n * 1.2;
  };
  const coat = ({ p: [x, y, z], n, dark, pink }, side) => {
    q.set(x, y, z).applyMatrix4(inv); if (side) return mix(white, rgb('#8d7b66'), ss(.6, .1, y) * .45 + Math.max(0, noise(x * 4, y * 4, z * 4, 2)) * .15);
    const Y = y - S.dy, soft = noise(x * 1.3, Y * 1.3, z * 1.3, 3) * .5 + noise(x * 5, Y * 5, z * 5, 4) * .25; let c = mix(base, dust, Math.max(0, .1 + soft * .16 + ss(.2, .95, n[1]) * .16)); c = mix(c, ink, ss(0, -.9, n[1]) * .5);
    c = mix(c, dust, dark * (q.length() < 1.9 ? 0 : .22)); c = mix(c, pinkC, pink * .7);
    if (q.z < .3 && Math.abs(q.y + .33) < .45) {
      const w = noise(q.x * 8, q.y * 8, q.z * 8) * .04; c = mix(c, dust, ss(-.95, -1.12, q.z + w) * .45); c = mix(c, nose, ss(-1.2, -1.32, q.z + w - q.y * .1)); c = mix(c, ink, ss(.2, .08, Math.hypot(q.y + .17, (q.z + .36) * .75)) * ss(.18, .25, Math.abs(q.x)) * .5);
      c = mix(c, black, ss(.09, .035, Math.hypot(Math.abs(q.x) - .165, (q.y + .225) * 1.25, (q.z + 1.52) * .7))); if (q.z < -.85) c = mix(c, black, ss(.04, .008, Math.abs(q.y + .42 + (q.z + 1.3) * .1)) * ss(-.88, -1.05, q.z) * .8);
    }
    return c;
  };
  put(group, dress(S.skin, coat, patch), hide('animalSkin', .58));
  S.low?.forEach(g => put(group, dress(g, coat, patch), hide('animalSkin', .58)));
  const H = frameGroup(group, S.M), dk = mix(base, ink, .4);
  for (const s of [-1, 1]) {
    eye(H, [s * S.eyeX[s < 0 ? 0 : 1], -.17, -.36], .085, { lod, iris: wall ? '#a9b4b8' : '#2a1608', lid: '#120e0d' });
    put(H, blade([[s * (lod ? .1 : .24), -.24, .04, .06], [s * .42, -.27, .06, .13], [s * .62, -.36, .08, .165], [s * .78, -.5, .07, .12], [s * .86, -.62, .05, .03]], { face: [s * .2, -.5, -1], cup: u => lerp(.9, .3, u), thick: .045, steps: lod ? 3 : 8, cols: lod ? 2 : 5, color: (u, w, fr) => fr ? mix(rgb('#6b4c44'), dk, ss(.3, .95, Math.abs(w)) * .8 + u * .2) : mix(base, dust, .15) }), hide('animalSkin', .58));
    put(H, tube([[s * (lod ? .02 : .15), -.05, .06, .11, .13], [s * .31, -.03, .15, .105, .13], [s * .45, -.1, .33, .092, .115], [s * .52, -.29, .47, .08, .096], [s * .54, -.5, .44, .066, .076], [s * .55, -.58, .3, .052, .058], [s * .55, -.5, .185, .038, .04], [s * .54, -.38, .2, .01, .01]], { steps: lod ? 6 : 22, radial: lod ? 4 : 8, side: [1, 0, 0], ring: .045, rings: 12, color: t => mix(horn[1], horn[0], ss(.1, .7, t) * .8 + ss(.1, 0, t) * .4) }));
  }
  const tail = S.lying ? [[0, 1.95, 2.85, .1], [.1, 1.6, 3.06, .07], [.25, .8, 3.2, .05], [.48, .26, 3.24, .045], [.8, .11, 3.34, .04]] : [[0, 3.5, 2.86, .12], [0, 3.38, 3.08, .085], [.02, 2.7, 3.16, .058], [.07, 1.95, 3.08, .045], [.08, 1.3, 3.02, .04]];
  put(group, tube(tail, { steps: lod ? 4 : 14, radial: lod ? 4 : 7, color: () => dk })); const e = tail.at(-1);
  tuft(group, [e[0], e[1] + (S.lying ? 0 : .1), e[2]], S.lying ? [.6, 0, .1] : [.03, -.72, -.03], { lod, r: .072, spread: .08, color: t => mix(dk, white, ss(.12, .35, t)) });
  const hoofC = [rgb('#1b1715'), rgb('#38302a')]; for (const [x, z] of S.feet) hoof(group, [x, z], .185, hoofC, { lod });
  if (S.lying && !lod) for (const s of [-1, 1]) { hoof(group, [s * .4, -1.04], .16, hoofC, { turn: Math.PI, y: .07, tilt: .5 }); hoof(group, [s * 1.02, .94], .16, hoofC, { y: .07, tilt: .5 }); }
  if (!lod && !S.lying) for (const [x, z] of [[.22, 1.4], [-.22, 1.4], [.2, 1.8], [-.2, 1.8]]) put(group, tube([[x * .95, 1.52, z, .065], [x, 1.34, z, .055], [x * 1.02, 1.22, z, .034]], { steps: 3, radial: 6, color: t => mix(pinkC, rgb('#4d3630'), t) }));
  return centred(group, 'buffalo');
}
