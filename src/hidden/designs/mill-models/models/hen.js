// Desi hen and rooster: comb, wattles, layered wings, tail feathers, yellow legs.
import * as THREE from 'three';
import { rng, mat, finish, canvasTex, normalTex } from './kit.js';
import { V3, lerp, ss, rgb, mix, headFrame, turnOf, cycle, noise, chain, field, skin, dress, solid, blade, tube, put, gloss, once } from './_quadruped.js';

export const variants = ['hen', 'pecking', 'rooster'];

const plumage = () => {
  const t = canvasTex('henFeathers', 256, (g, n) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, n, n); const c = 8, w = n / c;                      // overlapping feather tips pointing at the tail (+u)
    for (let i = c; i >= -1; i--) for (let j = -1; j <= c; j++) { const x = i * w, y = (j + (i & 1) * .5) * w, G = g.createRadialGradient(x, y + w / 2, w * .2, x, y + w / 2, w * 1.02); G.addColorStop(0, '#ededed'); G.addColorStop(.7, '#ffffff'); G.addColorStop(.88, '#d8d4d0'); G.addColorStop(1, '#aea69d'); g.fillStyle = G; g.beginPath(); g.ellipse(x, y + w / 2, w * 1.0, w * .56, 0, 0, 7); g.fill(); } }, { repeat: [2.7, 2.7] });
  return mat('henFeathers', { vertexColors: true, roughness: .68, map: t, normalMap: normalTex('henFeathersN', t, .8) });
};

// tone: dark = wing, pink = neck hackle
function shape(variant, yaw, lod) {
  const cock = variant === 'rooster', peck = variant === 'pecking', a = peck ? .42 : cock ? -.14 : 0, turn = ([x, y, z, ...r]) => { const Y = y - .5, C = Math.cos(a), S = Math.sin(a); return [x, .5 + Y * C + z * S, z * C - Y * S, ...r]; }, T = rows => rows.map(turn);
  const body = T([[0, .66, -.21, .085, .1], [0, .57, -.12, .165, .19], [0, .54, .05, .2, .205], [0, .59, .22, .15, .15], [0, .69, .36, .07, .07]]), neck = peck ? [turn([0, .64, -.13, .12, .13]), [0, .4, -.36, .078, .085], [0, .22, -.46, .052, .055]] : cock ? [turn([0, .64, -.13, .13, .15]), [0, .9, -.24, .095, .1], [0, 1.1, -.25, .058, .062]] : [turn([0, .63, -.13, .12, .14]), [0, .81, -.225, .078, .086], [0, .93, -.255, .052, .056]];
  const H = V3(0, peck ? .145 : cock ? 1.16 : .985, peck ? -.5 : cock ? -.275 : -.28), pitch = peck ? .95 : .06, M = headFrame(H.toArray(), pitch, yaw);
  const S = { M, turn, cock, peck, feet: [[-.095, cock ? -.05 : -.03], [.095, .05]] }, head = [[0, 0, .01, .048, .052], [0, .002, -.035, .044, .046], [0, -.006, -.075, .026, .028]];
  if (lod) { S.low = [solid(body, { steps: 5, radial: 7 }), solid([...neck, ...head.slice(1).map(r => [...V3(...r).applyMatrix4(M).toArray(), r[3], r[4]])], { steps: 5, radial: 5 })]; return S; }
  const c = [chain(body, { k: .05 }), chain(neck, { k: .07, tone: t => [0, ss(.05, .3, t)] }), chain(head, { M, k: .03, tone: () => [0, 1] })];
  for (const s of [-1, 1]) { const [x, z] = S.feet[s < 0 ? 0 : 1]; c.push(chain([[x * 1.05, .48, .02, .085, .11], [x * 1.05, .36, z * .5, .058, .07], [x, .3, z + .01, .036, .038]], { k: .05 })); }
  const f = field(c, { sharp: 70 }), h = V3(0, .0, -.03).applyMatrix4(M); S.skin = skin(f, [{ M, h: .021, min: [-.1, -.1, -.16], max: [.1, .1, .1], has: (x, y, z, g) => Math.hypot(x - h.x, y - h.y, z - h.z) < .075 + g }, { h: .06 }]); return S;
}

// hen: [body, wing, neck, tail] · rooster: [breast, wing, hackle, tail]
const HENS = [['#8f5a2c', '#6e3f1d', '#c98f45', '#2a1a12'], ['#5e3018', '#40200f', '#a8622c', '#16100d'], ['#d9cbb2', '#c4b293', '#e8dcc6', '#a8977c'], ['#231d1c', '#1a1616', '#4c3a24', '#100e0e'], ['#b97a3a', '#9a5f2a', '#d8a45c', '#3a2415']];
const COCKS = [['#1f1a18', '#7a2412', '#d0702a', '#10201b'], ['#2a1510', '#6b1d10', '#c9882f', '#0f1a20'], ['#d6c7ac', '#a8602c', '#dcb87c', '#1b2521']];

export function build({ variant = variants[0], lod = 0, seed = 1 } = {}) {
  const r = rng(seed), look = turnOf(r()) * 1.7, S = once(`hen ${variant} ${look} ${lod}`, () => shape(variant, look, lod)), set = S.cock ? COCKS : HENS, [bodyC, wingC, neckC, tailC] = set[cycle(seed - 1, set.length)].map(rgb), s0 = Math.floor(r() * 1e5);
  const group = new THREE.Group(), red = rgb('#a81712'), redDk = rgb('#6d0f0c'), leg = rgb('#d09a2e'), legDk = rgb('#8a5f1a'), ink = rgb('#0c0908'), inv = S.M.clone().invert(), q = V3();
  const coat = ({ p: [x, y, z], n, dark, pink }) => { q.set(x, y, z).applyMatrix4(inv); let c = mix(bodyC, wingC, dark); const f = noise(x * 22, y * 22, z * 22, s0); if (lod) { pink = S.peck ? ss(-.2, -.32, z) : ss(.62, .76, y) * ss(.05, -.12, z); if (Math.abs(x) > .15 && y > .45) c = wingC; }
    if (S.cock) c = mix(c, neckC, ss(.55, .72, y) * ss(-.2, .05, z) * .8);                                                               // saddle
    c = mix(c, neckC, pink); c = mix(c, ink, .06 + f * .1 + ss(.1, -.9, n[1]) * .4 + dark * ss(.15, .33, z) * .45); if (q.length() < .13) c = mix(c, red, ss(.045, .012, Math.hypot(q.y + .004, q.z + .04)) * ss(.015, .03, Math.abs(q.x)) * .95); return c; };
  if (lod) S.low.forEach(g => put(group, dress(g, coat), plumage())); else put(group, dress(S.skin, coat), plumage());

  // head: comb, beak, wattles, eyes
  const H = new THREE.Group(); S.M.decompose(H.position, H.quaternion, H.scale); group.add(H); const k = S.cock ? 1.55 : 1, R = t => mix(redDk, red, ss(0, .5, t));
  put(H, tube([[0, .002, -.07, .02, .022], [0, .0, -.105, .013, .014], [0, -.012, -.135, .003, .003]], { steps: lod ? 1 : 4, radial: lod ? 3 : 6, color: t => mix(leg, legDk, .2 + t * .4) }));
  if (lod) put(H, blade([[0, .04, -.075, .015 * k], [0, .052, -.02, .036 * k], [0, .04, .04, .012]], { face: [1, 0, 0], cup: 0, thick: .014, steps: 2, cols: 1, color: () => red }));
  else {
    put(H, tube([[0, .042, -.08, .009, .012], [0, .052, -.03, .011, .018 * k], [0, .044, .035, .008, .014]], { steps: 5, radial: 5, color: () => red }));
    for (const [z, h, l] of [[-.072, .03, -.008], [-.046, .044, -.004], [-.018, .05, .004], [.01, .044, .012], [.034, .03, .02]]) put(H, tube([[0, .045, z, .0075, .014], [0, .05 + h * k * .55, z + l * .6, .006, .011], [0, .05 + h * k, z + l * 1.4, .002, .003]], { steps: 3, radial: 4, color: R }));
    for (const s of [-1, 1]) {
      put(H, tube([[s * .014, -.022, -.074, .007, .009], [s * .018, -.045 * k ** .5, -.074, .009, .017 * k], [s * .017, -.045 - .03 * k, -.068, .008, .018 * k], [s * .016, -.055 - .042 * k, -.064, .002, .004]], { steps: 4, radial: 5, side: [1, 0, 0], color: () => red }));
      const g = new THREE.SphereGeometry(.0125, 7, 5), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) c.push(...(p.getX(i) * s > .0078 ? ink : rgb('#c0641a'))); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); put(H, g, gloss()).position.set(s * .037, .01, -.045);
    }
  }
  // tail
  const sheen = rgb('#1c4a3d'), at = p => S.turn(p), tail = (rows, w, side) => put(group, blade(rows.map(q => [...q.slice(0, 3), q[3] * (lod ? 1.7 : 1)]), { face: [side || .01, .12, 0], cup: .22, thick: .008, steps: lod ? 2 : S.cock ? 8 : 4, cols: 2, color: (u, e) => mix(mix(tailC, ink, .25 + .3 * (1 - u)), S.cock ? sheen : neckC, (S.cock ? .55 : .12) * u * (1 - e * e * .6)) }), plumage());
  if (S.cock) for (let i = 0, n = lod ? 3 : 8; i < n; i++) { const s = i % 2 ? 1 : -1, t = i / (n - 1), x = s * (.01 + t * .07), up = 1 - t * .55, len = 1 - t * .3; tail([[x * .4, .66, .27, .02], [x, .67 + .24 * up, .27 + .1 * len, .034], [x * 1.5, .7 + .37 * up, .3 + .25 * len, .036], [x * 1.9, .64 + .33 * up, .32 + .42 * len, .03], [x * 2.1, .5 + .2 * up + (i % 3) * .03, .33 + .5 * len, .004]].map(at), 0, s); }
  else for (let i = 0, n = lod ? 2 : 9; i < n; i++) { const s = i % 2 ? 1 : -1, t = i / (n - 1), x = s * (.008 + t * .055); tail([[x * .5, .66, .27, .02], [x, .76 - t * .03, .39 - t * .02, .04], [x * 1.7, .87 - t * .12, .5 - t * .03, .036], [x * 2, .915 - t * .15, .535 - t * .03, .012]].map(at), 0, s); }
  for (const s of [-1, 1]) put(group, blade([[s * .125, .6, -.16, .04], [s * .182, .59, -.06, .105], [s * .206, .58, .09, .12], [s * .165, .585, .24, .085], [s * .115, .61, .36, .015]].map(at), { face: [s, .12, 0], cup: -.54, thick: .035, steps: lod ? 3 : 7, cols: lod ? 2 : 4,
    color: (u, e) => mix(mix(wingC, ink, .05 + ss(.55, .9, u) * .5 + ss(.05, 0, Math.abs(u - .5)) * .25), neckC, ss(.45, .1, u) * (S.cock ? .1 : .25)) }), plumage());
  if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(group, blade([[s * .2, .57 - i * .035, .14, .02], [s * .178, .56 - i * .03, .26, .03], [s * (.125 + i * .014), .585 - i * .034, .41 - i * .04, .006]].map(at), { face: [s, .25, 0], cup: -.15, thick: .01, steps: 3, cols: 2, color: (u, e) => mix(mix(wingC, ink, .25 + u * .45), tailC, u * .5) }), plumage());   // flight feathers
  // legs + toes
  for (const [x, z] of S.feet) {
    const C = t => mix(leg, legDk, .15 + .25 * Math.abs(Math.sin(t * 26)));
    put(group, tube([lod ? [x, .44, z + .012, .03] : [x, .33, z + .012, .021], [x, .17, z + .022, .0155], [x, .035, z, .017], [x, .014, z - .012, .014]], { steps: lod ? 2 : 4, radial: lod ? 3 : 5, color: C }));
    for (const [a, l] of lod ? [[0, .12]] : [[-.5, .115], [0, .135], [.5, .115], [Math.PI - .2, .06]]) { const dx = -Math.sin(a), dz = -Math.cos(a); put(group, tube([[x, .022, z, .014], [x + dx * l * .5, .016, z + dz * l * .5, .0115], [x + dx * l * .88, .011, z + dz * l * .88, .009], [x + dx * l * 1.12, .004, z + dz * l * 1.12, .002]], { steps: lod ? 1 : 3, radial: lod ? 3 : 4, side: [dz || .01, 0, -dx], color: t => t > .85 ? legDk : C(t) })); }
    if (S.cock && !lod) put(group, tube([[x, .12, z + .025, .009], [x * .9, .125, z + .06, .003]], { steps: 1, radial: 4, color: () => legDk }));
  }
  const o = finish(group, 'hen'), b = new THREE.Box3().setFromObject(o), dz = -(b.min.z + b.max.z) / 2; o.children.forEach(m => m.geometry.translate(0, 0, dz)); return o;
}
