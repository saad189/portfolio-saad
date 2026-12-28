// Beetal goat: tall and slim, long hanging ears, roman nose, twisted horns, beard.
import * as THREE from 'three';
import { rng } from './kit.js';
import { V3, lerp, ss, rgb, mix, flipX, noise, chain, field, skin, thin, dress, blade, tube, put, tuft, upper, solid, shanks, centred, hoof, eye, sideOf, hide, headFrame, frameGroup, once, turnOf, cycle } from './_quadruped.js';

export const variants = ['standing', 'browsing', 'lying', 'kid'];

const front = (dz = 0) => [[.2, 2.45, -.72, .12, .27], [.27, 1.98, -.84, .125, .2], [.26, 1.6, -.7 + dz * .3, .098, .155], [.235, 1.24, -.74 + dz * .6, .064, .082], [.225, .92, -.77 + dz * .8, .07, .08], [.225, .76, -.75 + dz * .85, .046, .055], [.225, .42, -.745 + dz, .038, .049], [.225, .27, -.745 + dz, .058, .068], [.225, .14, -.78 + dz, .046, .054], [.225, .08, -.8 + dz, .052, .066]];
const hind = (dz = 0) => [[.19, 2.45, .95, .15, .31], [.265, 2.05, .88, .15, .33], [.275, 1.66, .84, .115, .23], [.245, 1.36, 1.04 + dz * .3, .066, .115], [.225, 1.12, 1.23 + dz * .6, .054, .084], [.225, .95, 1.24 + dz * .7, .05, .068], [.225, .45, 1.17 + dz, .04, .052], [.225, .27, 1.15 + dz, .058, .07], [.225, .14, 1.1 + dz, .046, .054], [.225, .08, 1.08 + dz, .052, .066]];
const leg = t => [ss(.45, .95, t), 0];

function pose(variant, yaw, lod) {
  const kid = variant === 'kid', lying = variant === 'lying', reach = variant === 'browsing', dy = lying ? -1.45 : 0, b = kid ? .82 : 1, c = [], feet = [], legs = [];
  c.push(chain([[0, 2.2, -.98, .19, .29], [0, 2.22, -.66, .31 * b, .53 * b], [0, 2.2, -.15, .4 * b, .6 * b], [0, 2.14, .35, .455 * b, .62 * b], [0, 2.2, .8, .41 * b, .55 * b], [0, 2.34, 1.12, .32 * b, .42 * b], [0, 2.4, 1.3, .2, .27, .18]].map(r => [r[0], r[1] + dy, ...r.slice(2)]), { k: .06 }));
  c.push(chain([[0, 2.68 + dy, -.72, .06, .1], [0, 2.72 + dy, -.2, .05, .07], [0, 2.68 + dy, .8, .05, .06]], { k: .16 }));
  for (const s of [-1, 1]) {
    c.push(chain([[s * .25 * b, 2.68 + dy, .84, .06, .05]], { k: .2 }), chain([[s * .11, 2.54 + dy, 1.4, .055, .055]], { k: .18 }));
    if (!lying) for (const [rows, z] of [[front(s < 0 ? .07 : reach ? -.2 : -.08), 0], [hind(s < 0 ? -.17 : .06), 1]]) { const own = s < 0 ? flipX(rows) : rows; legs.push(own); c.push(chain(upper(own, lod), { k: z ? .13 : .1, tone: leg })); if (z) { const q = rows[4]; c.push(chain([[s * q[0], q[1] + .07, q[2] + .055, .03, .075, .028]], { k: .05, tone: () => leg(.5) })); } const e = rows.at(-1); feet.push([s * e[0], e[2] - .01]); }
  }
  if (!kid && !lying) c.push(chain([[0, 1.62, .72, .15, .12], [0, 1.5, .92, .2, .2], [0, 1.66, 1.08, .15, .15]], { k: .09, tone: () => [0, 1] }));
  const poll = reach ? [-Math.sin(yaw) * .4, 3.95, -1.62] : lying ? [-Math.sin(yaw) * .5, 2.32, -1.5] : kid ? [-Math.sin(yaw) * .45, 3.5, -1.36] : [-Math.sin(yaw) * .5, 3.72, -1.42], pitch = reach ? -.12 : lying ? .6 : .72, M = headFrame(poll, pitch, yaw * 1.4, 0, kid ? 1.25 : 1), H = (x, y, z) => V3(x, y, z).applyMatrix4(M).toArray();
  c.push(chain(reach ? [[0, 2.42, -.72, .2, .4], [poll[0] * .2, 2.85, -1.02, .16, .29], [poll[0] * .6, 3.35, -1.3, .125, .2], [...H(0, -.16, .06), .11, .16]] : [[0, 2.42 + dy, -.7, .2, .4], [poll[0] * .15, 2.8 + dy, -1.0, .16, .3], [poll[0] * .6, (kid ? 3.08 : 3.22) + dy, -1.2, .125, .215], [...H(0, -.15, .07), .11, .17]], { k: .15 }));
  c.push(chain([[0, 1.98 + dy, -.98, .1, .2], [0, 1.72 + dy, -.68, .13, .15]], { k: .16 }));
  const h = (rows, o) => lod || c.push(chain(rows, { M, sub: 2, ...o }));                                                // the far version has its own head
  h([[0, -.13, .03, .125, .14], [0, -.1, -.13, .145, .135], [0, -.075, -.3, .115, .13], [0, -.085, -.46, .09, .115], [0, -.125, -.61, .083, .1], [0, -.16, -.69, .08, .075]], { k: .05, tone: t => [ss(.8, .98, t), 0] });
  h([[0, -.26, .0, .08, .1], [0, -.275, -.2, .072, .08], [0, -.245, -.42, .055, .055], [0, -.235, -.62, .06, .045]], { k: .05, tone: t => [ss(.8, 1, t) * .6, 0] });
  for (const s of [-1, 1]) { h([[s * .105, -.03, -.15, .036, .028, .07]], { k: .05 }); h([[s * .085, -.2, -.07, .045, .085, .085]], { k: .05 }); h([[s * .045, -.12, -.7, .034, .03, .036]], { k: .03, tone: () => [1, 0] }); h([[s * .055, -.115, -.755, .02, .013, .04]], { k: .012, cut: true }); }
  if (lying) for (const s of [-1, 1]) {
    const m = r => s < 0 ? flipX(r) : r;
    c.push(chain(m([[.2, 1.0, -.72, .12, .27], [.28, .62, -.8, .12, .2], [.27, .28, -.78, .092, .13], [.24, .115, -1.12, .068, .078], [.22, .085, -1.22, .066, .066], [.19, .075, -1.02, .046, .05], [.17, .07, -.74, .042, .048], [.165, .07, -.62, .054, .056]]), { k: .11, tone: leg }));
    c.push(chain(m([[.2, 1.0, .92, .17, .3], [.33, .72, .82, .16, .3], [.44, .42, .52, .115, .2], [.45, .2, .86, .075, .115], [.41, .12, 1.12, .054, .075], [.4, .09, .95, .047, .056], [.4, .07, .6, .042, .048], [.4, .07, .47, .054, .056]]), { k: .11, tone: leg }));
  }
  return { c, M, feet, legs, kid, lying, reach, dy };
}

function shape(variant, yaw, lod) {
  const S = pose(variant, yaw, lod), f = field(S.c, { ground: S.lying, sharp: 40 }), at = (y, z, r) => { const p = V3(0, y, z).applyMatrix4(S.M); return (a, b, c, g) => Math.hypot(a - p.x, b - p.y, c - p.z) < r * (S.kid ? 1.25 : 1) + g; };
  S.eyeX = [-1, 1].map(s => lod ? 0.125 : sideOf(f, S.M, -.085, -.17, s));
  const head = { M: S.M, h: .05, min: [-.34, -.6, -.95], max: [.34, .22, .26], has: at(-.14, -.32, .45) }, muzzle = { M: S.M, h: .033, min: [-.26, -.46, -.95], max: [.26, .14, -.42], has: at(-.17, -.68, .19) };
  if (lod) { S.skin = thin(skin(f, [{ h: .075 }]), 150, f, 1e-4); S.low = [solid([[0, -.16, .1, .09, .12], [0, -.165, -.14, .145, .175], [0, -.16, -.4, .1, .165], [0, -.175, -.65, .085, .115], [0, -.17, -.75, .05, .055]], { M: S.M, steps: 6, radial: 7 }), ...shanks(S.legs)]; }
  else S.skin = skin(f, S.lying ? [muzzle, head, { h: .066, has: (x, y, z, g) => y < .17 + g }, { h: .078, has: (x, y, z, g) => z < -.75 + g && y > 1.0 - g }, { h: .12 }] : [muzzle, head, { h: .058, has: (x, y, z, g) => y < 1.05 + g }, { h: .082, has: (x, y, z, g) => y < 1.5 + g || z < -.5 + g && y < 1.72 + g || z > .95 - g && y < 1.85 + g || z < -.7 + g && y > 2.5 - g }, { h: .128 }]);
  return S;
}

// [hide, patch, how much patch (−2 = none), patch size, dark points]
const COATS = [['#1a1514', '#dccdb4', -.2, 2.0, 1], ['#6b3216', '#dfd0b6', -.16, 1.7, 1], ['#171313', '#dccdb4', -2, 1, 1], ['#7a3f1d', '#17110f', -.35, 1.8, 0], ['#dccfb9', '#5b2c16', -.12, 1.9, 0], ['#8a4a24', '#dfd0b6', -2, 1, 1]];

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const r = rng(seed), kind = (r(), cycle(seed - (variant === 'kid' ? 1 : 0), COATS.length)), turn = turnOf(r()), s0 = seed === 1 ? 7 : Math.floor(r() * 1e6), [A, B, amount, freq, points] = COATS[kind];
  const S = once(`goat ${variant} ${turn} ${lod}`, () => shape(variant, turn, lod)), inv = S.M.clone().invert(), q = V3(), group = new THREE.Group();
  const base = rgb(A), alt = rgb(B), ink = rgb('#120d0b'), black = rgb('#050303'), nose = rgb('#2c2220'), cream = rgb('#c9b79f'), pinkC = rgb('#b5806c'), horn = [rgb('#2e2721'), rgb('#8b7b66')], inner = rgb('#a8796a'), paleHide = base[0] > .3;
  const patch = ([x, y, z]) => { q.set(x, y, z).applyMatrix4(inv); const Y = y - S.dy, face = q.z < .1 && Math.abs(q.y + .15) < .26 && Math.abs(q.x) < .25, f = noise(x * freq + 3, Y * freq, z * freq * .8, s0) * .66 + (lod ? 0 : noise(x * 5, Y * 5, z * 5, s0 + 1) * .12 + noise(x * 14, Y * 14, z * 14, s0 + 2) * .04) + amount; return face ? f - .35 * ss(.06, -.12, q.z) : f - ss(1.25, .75, Y) * (points ? .7 : 0); };
  const coat = ({ p: [x, y, z], n, dark, pink }, side) => {
    q.set(x, y, z).applyMatrix4(inv); let c = side ? alt : base; const Y = y - S.dy, pale = c[0] > .3, soft = noise(x * 2.4, Y * 2.4, z * 2.4, 3) * .5 + noise(x * 9, Y * 9, z * 9, 4) * .25;
    c = mix(c, pale ? rgb('#a8937a') : ink, .12 + soft * .16); c = mix(c, pale ? rgb('#8f7a63') : ink, ss(.1, -.9, n[1]) * .4); if (points && !side) c = mix(c, ink, dark * .75 + ss(2.55, 2.8, Y) * ss(-1, -.6, z) * .5); c = mix(c, pinkC, pink * .75);
    if (q.z < .12 && Math.abs(q.y + .15) < .24) {
      const w = noise(q.x * 18, q.y * 18, q.z * 18) * .02;
      c = mix(c, points ? cream : nose, ss(-.5, -.62, q.z + w) * .4); c = mix(c, nose, ss(-.655, -.7, q.z + w - q.y * .1) * ss(-.24, -.18, q.y)); c = mix(c, ink, ss(.095, .035, Math.hypot(q.y + .085, (q.z + .17) * .75)) * ss(.07, .11, Math.abs(q.x)) * .5);
      c = mix(c, black, ss(.036, .014, Math.hypot(Math.abs(q.x) - .055, (q.y + .115) * 1.3, (q.z + .745) * .7))); if (q.z < -.42) c = mix(c, black, ss(.017, .004, Math.abs(q.y + .2 + (q.z + .6) * .1)) * ss(-.44, -.52, q.z) * .8);
    }
    return c;
  };
  put(group, dress(S.skin, coat, patch), hide()); S.low?.forEach(g => put(group, dress(g, coat, patch), hide()));
  const H = frameGroup(group, S.M), dk = mix(base, ink, points ? .55 : .3), down = V3(0, -1, 0).transformDirection(inv), ear = (s, a, out, dn, w) => [s * out, -.1 + a + down.y * dn, .02 + down.z * dn, w];
  for (const s of [-1, 1]) {
    eye(H, [s * S.eyeX[s < 0 ? 0 : 1], -.085, -.17], .043, { lod, iris: '#5a3c16', white: '#1d120b', slit: down, lid: '#' + new THREE.Color(...mix(base, ink, .7)).getHexString() });
    const el = S.kid ? .72 : 1; put(H, blade([ear(s, .03, .1, 0, .04), ear(s, .03, .185, .06 * el, .075), ear(s, .02, .215, .3 * el, .115), ear(s, .01, .2, .56 * el, .12), ear(s, 0, .2, .76 * el, .075), ear(s, 0, .215, .84 * el, .02)], { face: [s * -.35, 0, -1], cup: u => lerp(.8, .25, u), thick: .02, steps: lod ? 4 : 11, cols: lod ? 2 : 5, color: (u, w, fr) => fr ? mix(inner, dk, ss(.35, .95, Math.abs(w)) * .8 + u * .2) : mix(paleHide ? alt : base, ink, .2 + u * .3) }), hide());
    if (!S.kid) put(H, tube([[s * .06, -.01, .0, .05, .062], [s * .1, .06, .09, .05, .062], [s * .19, .09, .21, .045, .058], [s * .27, .07, .32, .037, .048], [s * .3, .1, .43, .028, .036], [s * .36, .18, .49, .017, .021], [s * .42, .25, .5, .004, .004]], { steps: lod ? 4 : 14, radial: lod ? 3 : 7, ring: .08, rings: 13, color: t => mix(horn[1], horn[0], .25 + .3 * Math.sin(t * 80) * .3 + ss(.4, 1, t) * .5) }));
  }
  if (!S.kid) tuft(H, [0, -.27, -.5], [down.x * .42, down.y * .42, down.z * .42], { n: 5, lod, floor: false, spread: .025, r: .028, color: t => mix(dk, ink, t * .5) });
  const t0 = S.lying ? [0, 1.02, 1.42] : [0, 2.5, 1.42]; tuft(group, t0, S.lying ? [.05, -.3, .38] : [.02, .3, .3], { n: 5, lod, spread: .045, r: .05, color: t => mix(base, ink, .2 + t * .5) });
  const hoofC = [rgb('#1c1613'), rgb('#4a3d33')]; for (const [x, z] of S.feet) hoof(group, [x, z], .085, hoofC, { lod });
  if (S.lying && !lod) for (const s of [-1, 1]) { hoof(group, [s * .165, -.56], .062, hoofC, { turn: Math.PI, y: .035, tilt: .5 }); hoof(group, [s * .4, .42], .062, hoofC, { y: .035, tilt: .5 }); }
  if (!lod && !S.kid && !S.lying) for (const s of [-1, 1]) put(group, tube([[s * .09, 1.42, .9, .045], [s * .115, 1.28, .87, .036], [s * .125, 1.18, .85, .018]], { steps: 3, radial: 6, color: t => mix(pinkC, rgb('#6d473c'), t) }));
  group.scale.setScalar(1.05); if (S.kid) group.scale.set(.56, .54, .47);
  return centred(group, 'goat');
}
