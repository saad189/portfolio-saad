import * as THREE from 'three';
import { rng, finish } from './kit.js';
import { V, person, pick, turban, scarf, grid, tube, shade, blend, mix, step, clamp, wave, rot } from './_figure.js';

export const variants = ['raking', 'carrying', 'shovelling', 'standing', 'walking', 'sweeping', 'carrying jute'];

// a pose may have a tool that runs from a (top of the handle) to b (the working end), and arms that hold it at a share of the way down; a sack that is not on the
// back; how full the shovel is and where its load has flown to. js/work/people.js of the compound builds the figure in many such poses, one after the other
const RAKE = { a: [.98, 3.95, .4], b: [-.1, .42, -4.1] }, SHOVEL = { a: [.85, 3.0, -.05], b: [-.15, .5, -2.35] }, BROOM = { a: [.62, 4.1, -.1], b: [-.25, .62, -2.5] };
const long = (t) => Math.hypot(...dir(t)), LONG = { raking: long(RAKE), shovelling: long(SHOVEL), sweeping: long(BROOM) };
function on(t, k) { return t.a.map((v, i) => v + (t.b[i] - v) * k); } function dir(t) { return t.b.map((v, i) => v - t.a[i]); }
const POSE = {
  raking: { pelvis: [.05, 2.86, .3], hips: [20, -10, 0], chest: [38, -26, 0], head: [26, 6, 0], feet: [{ at: [.42, .72], yaw: 24, lift: 14 }, { at: [-.32, -.55], yaw: 6 }],
    tool: RAKE, arms: [{ hold: .1, d: [-1, -.1, 0], n: [0, -1, -.4], curl: 1, elbow: [.9, .2, 1] }, { hold: .3, d: [1, -.3, 0], n: [0, -1, -.4], curl: 1, elbow: [-1, -.2, .3] }] },
  carrying: { pelvis: [0, 2.74, .34], hips: [26, 0, 0], chest: [47, 0, 0], head: [30, 6, 0], feet: [{ at: [.27, .78], yaw: 8, lift: 24 }, { at: [-.27, -.5], yaw: 6 }],
    arms: [{ at: [.88, 4.5, -.5], d: [-.12, .6, .75], n: [-1, .1, .1], curl: .4, elbow: [1, -.3, -1] }, { at: [-.88, 4.5, -.5], d: [.12, .6, .75], n: [1, .1, .1], curl: .4, elbow: [-1, -.3, -1] }] },
  shovelling: { pelvis: [.05, 2.62, .5], hips: [32, -8, 0], chest: [54, -26, 0], head: [34, 4, 0], feet: [{ at: [.5, .55], yaw: 26 }, { at: [-.42, -.42], yaw: 8 }],
    tool: SHOVEL, arms: [{ hold: .06, d: [-1, -.2, 0], n: [0, -1, -.6], curl: 1, elbow: [.7, .5, 1] }, { hold: .36, d: [1, -.2, 0], n: [0, -1, -.5], curl: 1, elbow: [-1, 0, .4] }] },
  standing: { pelvis: [.07, 3.03, 0], hips: [0, 0, 5], chest: [-1, 4, -4], head: [4, 14, 0], feet: [{ at: [.3, 0], yaw: 12 }, { at: [-.42, -.2], yaw: 26 }],
    arms: [{ off: [.17, -1.73, .14] }, { at: [-.78, 3.22, .0], d: [.55, -.35, -.75], n: [.8, 0, .55], curl: .35, elbow: [-1, .1, .8] }] },
  walking: { pelvis: [0, 2.96, 0], hips: [3, 7, 0], chest: [4, -8, 0], head: [1, 0, 0], feet: [{ at: [.17, .98], yaw: 6, lift: 32 }, { at: [-.17, -.92], yaw: 6, lift: -16 }],   // the step of man.js
    arms: [{ off: [.14, -1.6, .72], curl: .4 }, { off: [.16, -1.68, -.52], curl: .4 }] },
  sweeping: { pelvis: [.03, 2.95, .15], hips: [14, -8, 0], chest: [26, -18, 0], head: [22, 4, 0], feet: [{ at: [.36, .42], yaw: 20 }, { at: [-.3, -.35], yaw: 6 }],
    tool: BROOM, arms: [{ hold: .12, d: [-1, -.1, 0], n: [0, -1, -.4], curl: 1, elbow: [.9, .1, 1] }, { hold: .42, d: [1, -.3, 0], n: [0, -1, -.4], curl: 1, elbow: [-1, -.2, .3] }] },
};
POSE['carrying jute'] = POSE.carrying;
// the working end stays where the pose has it, the handle keeps its length, the hands go where they hold it
function held(p, L) {
  if (!p.tool) return p; const k = L / long(p.tool), tool = Math.abs(k - 1) < 1e-6 ? p.tool : { a: on({ a: p.tool.b, b: p.tool.a }, k), b: p.tool.b }, axis = dir(tool); return { ...p, tool, arms: p.arms.map(h => h.hold === undefined ? h : { ...h, grip: on(tool, h.hold), axis }) };
}
const WOOD = 0x9a7448;
const pole = (g, t, r, lod) => tube(g, [V(...t.a), V(...t.b)], () => r, { rows: 1, radial: lod ? 3 : 7, color: WOOD });
function box(g, c, x, y, z, color) { // centre and three half axes
  const f = (a, b, n) => grid(g, 1, 1, (i, j) => [c.clone().add(n).addScaledVector(a, i * 2 - 1).addScaledVector(b, j * 2 - 1), color], { from: c }); [[x, y, z], [y, z, x], [z, x, y]].forEach(([a, b, n]) => { f(a, b, n); f(a, b, n.clone().negate()); });
}
function rake(g, lod, T) {
  pole(g, T, .05, lod); const b = V(...T.b), ax = V(...dir(T)).normalize(), side = V(-ax.z, 0, ax.x).normalize();
  const down = V(0, -1, 0).addScaledVector(ax, .25).normalize(), c = V(b.x, b.y - .05, b.z), th = V().crossVectors(side, down);
  box(g, c, side.clone().multiplyScalar(1.1), down.clone().multiplyScalar(lod ? .24 : .13), th.clone().multiplyScalar(.035), shade(WOOD, .85));
  if (!lod) for (let i = 0; i < 9; i++) tube(g, [c.clone().addScaledVector(side, (i - 4) * .255).addScaledVector(down, .1), c.clone().addScaledVector(side, (i - 4) * .255).addScaledVector(down, .255)], s => s > .1 ? .018 : .032, { rows: 1, radial: 5, color: shade(WOOD, .7) });
}
// a bundle of twigs on a stick
function broom(g, lod, T) {
  pole(g, T, .042, lod); const b = V(...T.b), ax = V(...dir(T)).normalize(), side = V(-ax.z, 0, ax.x).normalize(), n = lod ? 1 : 9, straw = 0xb59a5e;
  for (let i = 0; i < n; i++) { const u = lod ? 0 : i / (n - 1) * 2 - 1, e = b.clone().addScaledVector(ax, .5).addScaledVector(side, u * .38).setY(b.y - .56 + .04 * u * u); tube(g, [b.clone().addScaledVector(ax, -.12).addScaledVector(side, u * .05), e], (s, a, L) => lod ? mix(.08, .3, s / L) : mix(.035, .075, s / L), { rows: 1, radial: lod ? 4 : 6, color: shade(straw, .8 + .25 * ((i * 7) % 5) / 5) }); }
}
function shovel(g, lod, r, T, full = 1, flown = [0, 0, 0]) {
  pole(g, T, .052, lod); const b = V(...T.b), a = V(...dir(T)).setY(0).normalize(), x = V(-a.z, 0, a.x), w = wave(r, [3, 5]);
  if (!lod) { const h = V(...T.a); tube(g, [h.clone().addScaledVector(x, -.2), h.clone().addScaledVector(x, .2)], () => .05, { rows: 1, radial: 7, color: shade(WOOD, .8) }); }
  const P = (u, v) => b.clone().addScaledVector(x, u * mix(.32, .36, v) * (v > .8 ? mix(1, .6, (v - .8) / .2) : 1)).addScaledVector(a, v * .95 - .05).add(V(0, .02 - .32 * v + .12 * v * v + .09 * u * u, 0));   // steel blade, turned up at the sides
  const nu = lod ? 2 : 6, nv = lod ? 2 : 5; [0, 1].forEach(k => grid(g, nu, nv, (i, j) => [P(i / nu * 2 - 1, j / nv).add(V(0, -.025 * k, 0)), shade(0x6d7074, k ? .5 : 1)], { from: b.clone().add(V(0, k ? 3 : -3, 0)) }));
  grid(g, lod ? 5 : 14, lod ? 2 : 5, (i, j) => { const n = lod ? 5 : 14, q = (i % n) / n * Math.PI * 2, k = j / (lod ? 2 : 5), p = P(Math.cos(q) * .82 * k, .5 + Math.sin(q) * .4 * k); return [p.lerp(P(0, .5), 1 - full).add(V(0, (.25 * (1 - k * k) + .02 * w(q, k * 4)) * full, 0)).add(V(...flown)), shade(0xc79a4b, .82 + .2 * w(q * 3, k * 9))]; }, { from: b.clone().add(V(0, -3, 0)) }); // paddy
}
// a full 50 kg woven bag lying along the back, over the bowed head. S: off the back by `off` (0 … 1), its middle then at S.at, tipped forward from upright by S.lean
function sack(g, F, lod, r, jute, S) {
  const { J } = F, off = S?.off ?? 0, qs = J.qc.clone().slerp(rot([S?.lean ?? 0, 0, 0]), off), u = V(0, 1, 0).applyQuaternion(qs), n = V(0, 0, 1).applyQuaternion(qs), x = V(1, 0, 0).applyQuaternion(qs), root = J.ribs.clone(), w = wave(r, [2, 3, 5]), PATH = [[-1.1, .34], [-.5, .56], [.1, .68], [.7, .8], [1.45, 1.06]], nu = lod ? 6 : 20, print = pick(r, [0x2f6b3f, 0xa8342c, 0x2b4f8a]), WEAVE = jute ? 0xb08d57 : 0xddd8c8; if (off) root.lerp(V(...S.at).addScaledVector(u, -.18).addScaledVector(n, -.7), off);
  const V0 = lod ? [[0], [0], [.2], [.8], [1], [1]] : [[0], [0], [.02], [.06], [.12], [.2], [.29], [.29, 1], [.36, 1], [.36], [.42], [.42, 2], [.52, 2], [.62, 2], [.62], [.68], [.68, 1], [.75, 1], [.75], [.84], [.91], [.96], [1], [1]], nv = V0.length - 1; // [along, print]
  grid(g, nu, nv, (i, j) => {
    const [v, ink] = V0[j], f = v * 4, k = Math.min(3, Math.floor(f)), q = f - k, s = t => t * t * (3 - 2 * t), a = (i % nu) / nu * Math.PI * 2, e = Math.min(v, 1 - v), full = Math.min(1, e / .17), th = j === 0 || j === nv ? 0 : mix(.04, .4, Math.sqrt(1 - (1 - full) ** 2)), wd = j === 0 || j === nv ? 0 : mix(.7, .8, full), c = Math.cos(a), sn = Math.sin(a), pw = t => Math.sign(t) * Math.abs(t) ** .75;
    const pu = mix(PATH[k][0], PATH[k + 1][0], q), pn = mix(mix(PATH[k][1], PATH[k + 1][1], mix(q, s(q), .4)), .7, off), pleat = (1 - full) * .03 * Math.cos(a * 11) + .022 * w(a, v * 6), P = root.clone().addScaledVector(u, pu).addScaledVector(n, pn + pw(sn) * th + pleat * sn).addScaledVector(x, pw(c) * wd + pleat * c);
    let col = shade(WEAVE, .9 + 4 * pleat + .04 * (i % 2)); if (ink === 1 && !jute) col = shade(print, 1.1); if (ink === 2 && sn > .5) col = blend(print, WEAVE, jute ? .75 : .3); if (e < .02) col = shade(0xb9a67c, .8);
    return [P, col];
  }, { from: root.clone().addScaledVector(n, .8) });
}

export function build({ variant = variants[0], lod = 0, seed = 1, pose } = {}) {
  const g = new THREE.Group(), r = rng(seed * 11 + 5); r(); const top = pick(r, [0xb9ad93, 0x7f8a8c, 0x8a7458, 0x6f7a86, 0x7c7058, 0xa89f8e, 0x5f6b62]), carry = variant.startsWith('carrying'), P = held(pose || POSE[variant], LONG[variant]), wrap = r() < .6 || carry, cloth = pick(r, [0xb5452f, 0xc9b98d, 0x4f6a7c, 0xd8d0bc, 0x8c6a35]);
  const F = person(g, { r, lod, pose: P, top, bottom: r() < .4 ? pick(r, [0x9a917c, 0x6b6558, 0x5b6470]) : top, skin: pick(r, [0x96603d, 0x84522f, 0x774a2c, 0xa06a44]), hair: r() < .2 ? 0x8d877f : 0x2a1d15, hat: wrap, build: .93 + r() * .1, moustache: r() < .75, beard: r() < .35 ? .02 + r() * .03 : 0, dust: .5 + r() * .25, sleeve: .42, hem: 1.4, leather: pick(r, [0x4a3322, 0x33302c, 0x5b4630]) });
  if (wrap) turban(F, cloth, { size: .72, low: 1, tail: carry ? 0 : 1 }); else scarf(F, cloth);
  if (variant === 'raking') rake(g, lod, P.tool); else if (variant === 'shovelling') shovel(g, lod, r, P.tool, P.full, P.flown); else if (variant === 'sweeping') broom(g, lod, P.tool); else if (carry) sack(g, F, lod, r, variant === 'carrying jute', P.sack);
  g.scale.setScalar(.94 + r() * .07); return finish(g, 'worker');
}
