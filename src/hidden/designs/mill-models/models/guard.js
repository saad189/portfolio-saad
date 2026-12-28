import * as THREE from 'three';
import { rng, finish } from './kit.js';
import { V, person, pick, grid, tube, shade, mix, step } from './_figure.js';

export const variants = ['standing', 'saluting'];
const { cos, sin, PI, abs, min } = Math;

const POSE = {
  standing: { pelvis: [0, 3.03, 0], hips: [0, 0, 0], chest: [-3, 0, 0], head: [2, 0, 0], feet: [{ at: [.46, 0], yaw: 16 }, { at: [-.46, 0], yaw: 16 }], // at ease, hands behind the back
    arms: [{ at: [.17, 3.08, .63], d: [-.95, -.25, .1], n: [0, .1, 1], curl: .35, elbow: [1, 0, .35] }, { at: [-.2, 2.98, .56], d: [.95, -.2, .1], n: [0, .1, 1], curl: .35, elbow: [-1, 0, .35] }] },
  saluting: { pelvis: [0, 3.07, 0], hips: [-1, 0, 0], chest: [-4, 0, 0], head: [-1, 0, 0], feet: [{ at: [.2, 0], yaw: 18 }, { at: [-.2, 0], yaw: 18 }],
    arms: [{ at: [.71, 5.1, -.44], d: [-.72, .6, .2], n: [-.1, -.25, -1], curl: .03, flat: true, elbow: [1, -.4, -.1] }, { off: [.1, -1.77, .02], curl: .5 }] },
};
function beret(F, c) {
  const { g, S, W, J, lod } = F, nu = lod ? 8 : 24, T = lod ? [[0, .02, 0], [.6, .09, .12], [1, -1, .2]] : [[0, .012, 0], [.0, .022, 0], [.0, .024, .045], [.35, .06, .09], [.65, .1, .13], [.85, .085, .19], [.95, -.02, .235], [1, -.16, .245], [1, -1, .24]];
  grid(g, nu, T.length - 1, (i, j) => { const a = (i % nu) / nu * 2 * PI, [k, off, h] = T[j], p = S(a > PI ? a - 2 * PI : a, .1), m = Math.hypot(p.x, p.z), side = sin(a), base = mix(.06, .16, .5 + .5 * cos(a)), q = off < -.5 ? 0 : m + off + k * .1 * side; // the crown is pulled down over the right ear
    return [W(V(p.x / m * q + (off < -.5 ? .07 : 0), off < -.5 ? .435 : mix(base + h * 1.25 - k * side * .1, .425, k ** 8 * .85), p.z / m * q)), shade(c, !lod && j < 3 ? .5 : 1)]; }, { from: J.head });
  if (!lod) grid(g, 8, 1, (i, j) => { const q = i / 4 * PI, p = F.S(-.42, .2, .058); return [W(p.add(V(cos(q) * .035 * j, sin(q) * .045 * j + .02, j ? .006 : -.006))), j ? 0x9a7a2e : 0xd9b95a]; }, { from: J.head });
}
function peakedCap(F, c) {
  const { g, S, W, J, lod } = F, nu = lod ? 8 : 24, T = lod ? [[.03, 0], [.05, .2], [-1, .27]] : [[.012, 0], [.03, .0], [.034, .1], [.05, .16], [.03, .225], [-.06, .26], [-1, .275]], at = a => S(a > PI ? a - 2 * PI : a, .11), base = a => mix(.05, .13, .5 + .5 * cos(a));
  grid(g, nu, T.length - 1, (i, j) => { const a = (i % nu) / nu * 2 * PI, p = at(a), m = Math.hypot(p.x, p.z), q = T[j][0] < -.5 ? 0 : m + T[j][0]; return [W(V(p.x / m * q, mix(base(a), .45, T[j][1] / .275), p.z / m * q)), shade(c, j < 2 ? .6 : 1)]; }, { from: J.head });
  const n = lod ? 4 : 12; [0, 1].forEach(k => grid(g, n, lod ? 1 : 3, (i, j) => { const t = i / n * 2 - 1, a = t * 1.05, p = S(a, .11, .025), e = j / (lod ? 1 : 3); return [W(V(p.x * (1 + .06 * e), base(a) - .015 - .075 * e * (1 - .3 * t * t) - k * .012, p.z - .24 * e * Math.sqrt(1 - t * t * .98))), shade(c, k ? .4 : .75)]; }, { from: W(V(0, k ? 2 : -2, 0)) }));
  if (!lod) grid(g, 8, 1, (i, j) => { const q = i / 4 * PI, p = S(0, .11, .05); return [W(V(cos(q) * .04 * j, .22 + sin(q) * .05 * j, p.z + (j ? .012 : 0))), j ? 0x9a7a2e : 0xd9b95a]; }, { from: J.head });
}

export function build({ variant = variants[0], lod = 0, seed = 1, pose } = {}) {
  const g = new THREE.Group(), r = rng(seed * 13 + 1); r(); const navy = r() < .6, top = navy ? pick(r, [0x262e3e, 0x333c4e]) : pick(r, [0x9c8a62, 0x8f7f5c]), bottom = navy ? 0x181b24 : pick(r, [0x7d6d4b, 0x4a4636]), leather = 0x17130f;
  const F = person(g, { r, lod, pose: pose || POSE[variant], top, bottom, uniform: { waist: .1, boots: true }, skin: pick(r, [0xa9714a, 0x96603d, 0xb98058, 0x84522f]), hair: r() < .3 ? 0x8d877f : 0x2a1d15, hat: true, build: 1 + r() * .12, belly: r() < .4 ? .1 : 0, moustache: r() < .85, beard: r() < .2 ? .025 : 0, leather }), { J, at } = F;
  (r() < .6 ? beret : peakedCap)(F, navy ? pick(r, [0x181c28, 0x6e1f24]) : pick(r, [0x3f4a2e, 0x6e1f24]));
  const nb = lod ? 8 : 24, belt = lod ? [[.18, .06], [.03, .06]] : [[.19, .0], [.18, .03], [.04, .03], [.03, .0]];
  grid(g, nb, belt.length - 1, (i, j) => [at(belt[j][0], (i % nb) / nb * 2 * PI, belt[j][1]), leather], { from: J.pelvis });
  if (!lod) {
    const patch = (y0, y1, a0, a1, off, c, nx = 3, ny = 2) => grid(g, nx + 2, ny + 2, (i, j) => { const u = min(1, Math.max(0, (i - 1) / nx)), v = min(1, Math.max(0, (j - 1) / ny)), rim = i === 0 || j === 0 || i === nx + 2 || j === ny + 2; return [at(mix(y0, y1, v), mix(a0, a1, u), rim ? .0 : off), shade(c, rim ? .7 : 1)]; }, { from: J.ribs });
    patch(.185, .035, -.13, .13, .05, 0xb9974a, 2, 1);                                                       // buckle
    [1, -1].forEach(s => { patch(1.28, 1, s * .32, s * .82, .022, shade(top, .94)); patch(1.3, 1.22, s * .3, s * .84, .034, shade(top, .86), 3, 1); }); // breast pockets with flaps
    patch(1.4, 1.34, -.35, -.72, .03, 0xe4e0d4, 2, 1);                                                          // name plate
    [1.5, 1.3, 1.1, .9, .7, .5, .3].forEach(y => grid(g, 6, 1, (i, j) => { const q = i / 3 * PI; return [at(y + sin(q) * .02 * j, cos(q) * .05 * j, .022), shade(top, j ? .5 : .7)]; }, { from: J.ribs }));
    [1, -1].forEach(s => grid(g, 12, 2, (i, j) => { const k = i / 12, a = s * mix(.12, 1.15, k); return [at(mix(1.72, 1.82, 0) - (j - 1) * .06 + .05 * (1 - k), a, j === 1 ? .035 : .01), shade(top, j === 1 ? 1.12 : .8)]; }, { from: J.ribs })); // open collar
    [1, -1].forEach(s => grid(g, 4, 4, (i, j) => { const p = V(s * mix(.25, .5, j / 4), mix(-.13, -.2, (j / 4) ** 2), .02 + (i / 4 - .5) * .17); return [p.add(V(0, i % 4 ? .035 : 0, 0)).applyQuaternion(J.qc).add(J.neck), shade(navy ? 0x141b2b : 0x5d5236, i % 4 ? 1 : .8)]; }, { from: J.ribs })); // shoulder straps
    const wp = [[1.35, -.9], [1.18, -.7], [1.1, -.55], [1.17, -.4], [1.3, -.32]].map(([y, a]) => at(y, a, .04)); tube(g, wp, () => .013, { rows: 10, radial: 4, color: 0xd6d0c0 });                                              // whistle cord
  }
  g.scale.setScalar(.98 + r() * .05); return finish(g, 'guard');
}
