// How a body moves: walking, carrying, lifting, raking, shovelling, sweeping, at a valve or a panel, talking, waving a truck in, writing.
// A figure is built once in every pose of a movement, by the same model code that builds it for the catalogue, so knees and elbows bend, the hands stay on
// the tool and the cloth hangs as it should. Where each corner is in each pose goes into a small picture on the graphics card, and the shader goes from one
// pose to the next. A man costs four numbers a frame: how far he is in two movements (say the stroke of the rake and his steps) and how much of each.
//
//   LOOKS    for a model and variant: how it stands at rest, and its movements
//   look()   which variant of a model does a kind of work (js/work.js asks for each step of a person)
//   move()   the four numbers for a man at this moment
//   body()   prepares the meshes of a figure (js/motion.js, once for each). The poses are built a few at a time after that; until they are there he stands at rest
// A pose is written as in ../../../mill-models/models/_figure.js and worker.js. Feet: front = -z, up = y, his right = +x. New work: a movement here, its name in DOES.
import * as THREE from 'three';
import * as worker from '../../../mill-models/models/worker.js';
import * as man from '../../../mill-models/models/man.js';
import * as woman from '../../../mill-models/models/woman.js';
import * as guard from '../../../mill-models/models/guard.js';
import { grid } from '../../../mill-models/models/_figure.js';

const MODELS = { worker, man, woman, guard }, TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, smooth = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, frac = (v) => v - Math.floor(v);

// ---------- poses between poses ----------
// numbers, lists and objects of the same shape: fn on every number of them
const zip = (fn, ...p) => typeof p[0] === 'number' ? fn(...p) : Array.isArray(p[0]) ? p[0].map((_, i) => zip(fn, ...p.map(q => q[i]))) : Object.fromEntries(Object.keys(p[0]).map(k => [k, zip(fn, ...p.map(q => q[k]))]));
// a smooth way through [[time, pose], …], n steps from 0 to 1; never beyond the poses named, so a rake does not go into the ground. loop: the end is the start
function through(n, keys, loop) {
  const N = keys.length, K = (i) => loop ? [keys[(i + N) % N][0] + Math.floor(i / N), keys[(i + N) % N][1]] : keys[clamp(i, 0, N - 1)], out = [];
  for (let s = 0; s <= n; s++) {
    const t = s / n; let i = 0; while (i < (loop ? N - 1 : N - 2) && K(i + 1)[0] <= t) i++;
    const k = [-1, 0, 1, 2].map(j => K(i + j)), [t0, t1, t2, t3] = k.map(q => q[0]), h = t2 - t1, u = clamp((t - t1) / h, 0, 1);
    out.push(zip((a, b, c, d) => {
      const e = (c - b) / h, slope = (x) => x * e <= 0 ? 0 : Math.sign(e) * Math.min(Math.abs(x + e) / 2, 3 * Math.abs(x), 3 * Math.abs(e)), m1 = slope(t1 > t0 ? (b - a) / (t1 - t0) : 0), m2 = slope(t3 > t2 ? (d - c) / (t3 - t2) : 0);
      return b + (c - b) * u * u * (3 - 2 * u) + h * (m1 * u * (1 - u) ** 2 - m2 * u * u * (1 - u));
    }, ...k.map(q => q[1])));
  }
  return out;
}

// ---------- the parts of a pose ----------
// an arm by where the wrist is from the shoulder: out, up, front. s: 1 right, -1 left
const arm = (s, off, { d = [0, -1, -.15], n = [-1, 0, .25], curl = .35, elbow = [.35, -.2, 1] } = {}) => ({ off, d: [d[0] * s, d[1], d[2]], n: [n[0] * s, n[1], n[2]], curl, elbow: [elbow[0] * s, elbow[1], elbow[2]] });
const feet = (rx, rz, ry, lx, lz, ly) => [{ at: [rx, rz], yaw: ry, lift: 0, y: 0 }, { at: [lx, lz], yaw: ly, lift: 0, y: 0 }];
const STAND = { pelvis: [.03, 3.03, 0], hips: [0, 0, 2], chest: [-1, 0, -2], head: [2, 4, 0], feet: feet(.25, .05, 10, -.27, -.06, 13), arms: [arm(1, [.16, -1.68, .14]), arm(-1, [.18, -1.68, .16])] };
const by = (p, q) => ({ ...p, ...q });
// one double step, p from 0 (left foot in front, just down) to 1. A foot on the ground goes back evenly, so nobody slides. H: half a step, in ft; swing: of the hands
function steps(rest, H, { swing = 0, bob = .06, low = 0 } = {}) {
  const foot = (i, q) => { q = frac(q); const f = rest.feet[i], k = (q - .5) * 2, x = f.at[0] * .72; return q < .5 ? { at: [x, -H + 4 * H * q], yaw: 6, y: 0, lift: q < .1 ? -16 * (1 - q / .1) : 34 * smooth((q - .3) / .2) } : { at: [x, H - 2 * H * smooth(k)], yaw: 6, y: .2 * H * Math.sin(Math.PI * k), lift: 34 - 50 * smooth(k) }; };
  return Array.from({ length: 9 }, (_, j) => {
    const p = j / 8, c = Math.cos(TAU * p), dy = -bob * (.6 + .9 * Math.cos(TAU * 2 * p)) - low, dx = -.05 * Math.sin(TAU * p), a = (n) => rest.arms[n], [x, y, z] = rest.pelvis;
    return { ...rest, pelvis: [x + dx, y + dy, z], hips: [rest.hips[0] + 2, rest.hips[1] + 6 * c, 2.5 * Math.sin(TAU * p)], chest: [rest.chest[0] + 3, rest.chest[1] - 7 * c * (swing ? 1 : .3), -1.5 * Math.sin(TAU * p)], feet: [foot(0, p + .5), foot(1, p)],
      arms: swing ? [arm(1, [.15, -1.66 + .05 * Math.abs(c), .12 + swing * c]), arm(-1, [.16, -1.66 + .05 * Math.abs(c), .12 - swing * c])] : [0, 1].map(n => a(n).at ? { ...a(n), at: [a(n).at[0] + dx, a(n).at[1] + dy, a(n).at[2]] } : a(n)) };
  });
}

// ---------- without a tool ----------
const PALM = { d: [-.1, .1, -1], n: [-.3, -.95, 0], curl: .25, elbow: [.6, -1, .4] };
const idle = (S) => through(8, [[0, S], [.14, by(S, { head: [3, 34, 0], chest: [-1, 8, -2] })], [.34, by(S, { head: [6, 28, 0], chest: [0, 8, -2] })], [.5, by(S, { pelvis: [-.07, 3.02, 0], hips: [0, 0, -3], head: [4, -8, 0] })], [.66, by(S, { pelvis: [-.08, 3.02, 0], hips: [0, 0, -3], chest: [-1, -8, 2], head: [0, -36, 0] })], [.86, by(S, { head: [12, 4, 0] })]], true);
const talk = (S) => { const l = S.arms[1], A = (off, d, n) => arm(1, off, { d, n, curl: .2, elbow: [.6, -1, .5] }), up = [.2, .3, -.93], n = [-.45, .86, .2]; return through(8, [[0, by(S, { arms: [A([.2, -.95, .95], up, n), l] })], [.2, by(S, { head: [-3, 8, 4], arms: [A([.42, -.6, 1.02], up, n), l] })], [.36, by(S, { head: [6, 4, 0], arms: [A([.3, -.95, 1], up, n), l] })], [.55, by(S, { head: [0, -4, -3], chest: [0, -6, -2], arms: [A([.55, -.5, .95], [.5, .3, -.8], n), l] })], [.8, by(S, { head: [4, 6, 0], arms: [A([.1, -.8, 1], up, n), l] })]], true); };
// a hand wheel at chest height: pulled round by both hands, let go, taken again
const valve = (S) => { const at = (q, z) => [1, -1].map(s => { const a = q + (s < 0 ? Math.PI : 0), x = .42 * Math.cos(a), y = .42 * Math.sin(a); return arm(s, [x * s - .56, -.5 + y, z], { d: [0, .25, -1], n: [-Math.cos(a) * s, -Math.sin(a), -.2], curl: .8, elbow: [.9, -.8, .3] }); }), P = (q, z, turn) => by(S, { hips: [2, turn / 2, 0], chest: [8, turn, 0], head: [12, -turn / 2, 0], arms: at(q, z) }); return through(8, [[0, P(-.6, 1.4, -10)], [.5, P(.7, 1.4, 12)], [.62, P(.75, 1.2, 10)], [.86, P(-.55, 1.2, -8)]], true); };
// at a panel or a gauge: looks, taps it, bends to look lower down
const check = (S) => { const l = S.arms[1], P = (off, c, h, o = {}) => by(S, { chest: c, head: h, arms: [arm(1, off, { d: [-.1, .35, -1], n: [-.2, -.8, .5], curl: .45, elbow: [.7, -1, .3] }), l], ...o }); return through(8, [[0, P([-.1, -.1, 1.35], [2, 4, 0], [-6, 0, 0])], [.12, P([-.05, -.05, 1.5], [4, 4, 0], [-4, 0, 0])], [.3, P([-.1, -.4, 1.1], [2, -4, 0], [6, -10, 0])], [.52, P([.05, -.9, 1.15], [22, 0, 0], [16, 8, 0], { hips: [12, 0, 0] })], [.78, P([.1, -1, .8], [6, 0, 0], [2, 20, 0])]], true); };
// waves a driver on with the whole arm
const signal = (S) => { const P = (off, d) => by(S, { chest: [-2, -4, 0], head: [0, -4, 0], arms: [arm(1, off, { d, n: [-1, .1, -.2], curl: .1, elbow: [1, -.5, 0] }), S.arms[1]] }); return through(6, [[0, P([.75, .85, .9], [.1, .9, -.4])], [.5, P([-.15, .5, 1.1], [-.7, .5, -.5])]], true); };
const salute = (S) => { const p = by(S, { chest: [-4, 0, 0], arms: [arm(1, [.12, .5, .44], { d: [-.72, .6, .2], n: [-.1, -.25, -1], curl: .03, elbow: [1, -.4, -.1] }), S.arms[1]] }); return [p, p]; };

// ---------- a sack ----------
// in the hands in front of him, high (the edge of a truck) or low (a heap on the floor); then over the bowed head on to the back. The empty-handed man reaches the same way
const hands = (x, y, z, d = [-.12, .6, .75]) => [1, -1].map(s => ({ at: [x * s, y, z], d: [d[0] * s, d[1], d[2]], n: [-s, .1, .1], curl: .4, elbow: [s, -.3, -1] })), AHEAD = [-.1, .1, -1], sack = (off, at, lean) => ({ off, at, lean });
const LADEN = { pelvis: [0, 2.8, .3], hips: [24, 0, 0], chest: [46, 0, 0], head: [28, 4, 0], feet: feet(.3, .2, 10, -.28, .02, 8), arms: hands(.88, 4.55, -.5), sack: sack(0, [0, 4.75, .25], 46) };
const HIGH = by(LADEN, { pelvis: [0, 2.99, .1], hips: [4, 0, 0], chest: [12, 0, 0], head: [-2, 0, 0], arms: hands(.74, 4.3, -1.55, AHEAD), sack: sack(1, [0, 4.4, -2.15], 90) });
const LOW = by(LADEN, { pelvis: [0, 2.35, .6], hips: [40, 0, 0], chest: [74, 0, 0], head: [38, 0, 0], arms: hands(.74, 1.9, -1.75, AHEAD), sack: sack(1, [0, 1.75, -2.3], 92) });
const OVER = by(LADEN, { pelvis: [0, 2.72, .2], hips: [22, 0, 0], chest: [40, 0, 0], head: [30, 0, 0], arms: hands(.86, 4.75, -.95, [-.12, .5, -.4]), sack: sack(.6, [0, 5.3, -.8], 72) });
const DOWN = by(LADEN, { pelvis: [0, 2.66, .4], hips: [30, 0, 0], chest: [54, 0, 0], head: [34, 0, 0], arms: hands(.84, 4.0, -1.35, [-.12, .3, -.9]), sack: sack(.75, [0, 4.0, -1.7], 84) });
const plain = ({ sack: _, ...p }) => p, HANG = [1, -1].map(s => ({ at: [.72 * s, 2.72, -.12], d: [0, -1, -.15], n: [-s, 0, .25], curl: .35, elbow: [.35 * s, -.2, 1] }));
const reach = (to) => (S) => [...through(4, [[0, plain(to)], [1, by(plain(to), { ...S, arms: HANG })]]).slice(0, 4), S];

// ---------- with a tool ----------
const GRIP = [{ d: [-1, -.1, 0], n: [0, -1, -.4], curl: 1, elbow: [.9, .2, 1] }, { d: [1, -.3, 0], n: [0, -1, -.4], curl: 1, elbow: [-1, -.2, .3] }], on = (r, l) => [{ hold: r, ...GRIP[0] }, { hold: l, ...GRIP[1] }];
const RAKE = { pelvis: [.04, 2.98, .15], hips: [6, -6, 0], chest: [13, -16, 0], head: [18, 4, 0], feet: feet(.34, .3, 18, -.28, -.2, 6), tool: { a: [.85, 4.25, .35], b: [-.12, .42, -3.35] }, arms: on(.12, .34) };
const SHOVEL = { pelvis: [.05, 2.92, .25], hips: [14, -6, 0], chest: [32, -20, 0], head: [22, 4, 0], feet: feet(.45, .5, 24, -.4, -.48, 8), tool: { a: [.72, 3.6, .1], b: [-.1, .5, -1.95] }, arms: on(.06, .34), full: 0, flown: [0, 0, 0] };
const BROOM = { pelvis: [.03, 2.96, .12], hips: [10, -6, 0], chest: [20, -14, 0], head: [22, 4, 0], feet: feet(.33, .3, 18, -.28, -.2, 6), tool: { a: [.62, 4.15, -.05], b: [-.1, .62, -2.45] }, arms: on(.12, .4) };
// laid down far out, drawn back through the paddy with the whole body, lifted, out again
const raking = (S) => through(12, [[0, by(S, { pelvis: [.05, 2.84, 0], hips: [24, -12, 0], chest: [47, -30, 0], head: [22, 6, 0], tool: { a: [1, 3.5, -.3], b: [-.15, .4, -4.75] } })], [.54, by(S, { pelvis: [.06, 2.88, .42], hips: [8, -6, 0], chest: [15, -16, 0], head: [26, 2, 0], tool: { a: [.95, 4.25, .85], b: [-.1, .4, -2.85] } })],
  [.66, by(S, { pelvis: [.06, 2.9, .38], hips: [9, -6, 0], chest: [18, -16, 0], head: [24, 2, 0], tool: { a: [.95, 4.05, .95], b: [-.1, .95, -3.05] } })], [.88, by(S, { pelvis: [.05, 2.87, .1], hips: [19, -10, 0], chest: [38, -26, 0], head: [22, 6, 0], tool: { a: [1, 3.6, .1], b: [-.15, 1, -4.6] } })]], true);
// into the heap, up, round to the left, thrown (the load flies off by itself), back
const digging = (S) => through(16, [[0, by(S, { pelvis: [.05, 2.72, .32], hips: [26, -8, 0], chest: [46, -24, 0], head: [28, 4, 0], tool: { a: [.85, 3.3, 0], b: [-.1, .36, -2.2] } })], [.14, by(S, { pelvis: [.02, 2.6, .05], hips: [32, -8, 0], chest: [56, -24, 0], head: [28, 4, 0], tool: { a: [.85, 3, -.4], b: [-.1, .3, -2.85] } })],
  [.27, by(S, { pelvis: [.05, 2.62, .36], hips: [28, -6, 0], chest: [50, -20, 0], head: [28, 4, 0], tool: { a: [.9, 2.8, .02], b: [-.15, .85, -2.65] } })], [.42, by(S, { pelvis: [0, 2.9, .22], hips: [12, 4, 0], chest: [22, 4, 0], head: [14, 14, 0], tool: { a: [.8, 2.95, .1], b: [-.6, 2.35, -2.4] } })],
  [.56, by(S, { pelvis: [-.05, 2.95, .12], hips: [6, 20, 0], chest: [10, 46, 0], head: [6, 36, 0], tool: { a: [.4, 3.05, -.35], b: [-2.3, 2.9, -1.9] } })], [.64, by(S, { pelvis: [-.08, 2.96, .1], hips: [5, 24, 0], chest: [8, 54, 0], head: [4, 44, 0], tool: { a: [.15, 3.1, -.55], b: [-2.8, 3.25, -1.6] } })],
  [.85, by(S, { pelvis: [.03, 2.88, .28], hips: [14, 2, 0], chest: [26, -8, 0], head: [20, 8, 0], tool: { a: [.8, 3.3, .1], b: [-.6, 1.5, -2.2] } })]], true).map((p, i) => { const t = i / 16, k = (t - .6) / .2; return k <= 0 || k > 1.3 ? { ...p, full: smooth((t - .1) / .16) * (k <= 0) } : { ...p, full: k < 1 ? 1 : 0, flown: [-4.6 * k, 2.6 * k - 5 * k * k, -.8 * k] }; });
const sweeping = (S) => through(10, [[0, by(S, { chest: [24, -34, 0], tool: { a: [.7, 4.15, 0], b: [1.15, .62, -2.3] } })], [.5, by(S, { chest: [24, 8, 0], tool: { a: [.4, 4.15, -.2], b: [-1.45, .62, -2.2] } })], [.62, by(S, { chest: [22, 8, 0], tool: { a: [.4, 4.25, -.1], b: [-1.5, .95, -2.2] } })], [.88, by(S, { chest: [22, -28, 0], tool: { a: [.7, 4.25, .05], b: [1.05, .95, -2.3] } })]], true);
const still = (p) => [p, p];
const WRITE = { pelvis: [.05, 3.04, 0], hips: [0, 0, 3], chest: [4, 0, -3], head: [26, 6, 0], feet: feet(.3, .03, 10, -.34, -.1, 16), arms: [arm(1, [-.3, -.88, 1.12], { d: [-.75, -.1, -.65], n: [-.1, -1, -.1], curl: .75, elbow: [.9, -.8, .3] }), arm(-1, [-.02, -1.02, .92], { d: [-.75, .25, -.6], n: [0, 1, -.25], curl: .3, elbow: [.6, -.9, .5] })] };
const writing = (S) => { const P = (x, y, z, h) => by(S, { head: h, arms: [{ ...S.arms[0], off: [x, y, z] }, S.arms[1]] }), d = [27, 6, 0]; return through(12, [[0, P(-.38, -.84, 1.18, d)], [.1, P(-.26, -.86, 1.17, d)], [.2, P(-.4, -.88, 1.13, d)], [.32, P(-.26, -.9, 1.11, d)], [.44, P(-.38, -.93, 1.08, d)], [.56, P(-.15, -.98, 1, [-2, -14, 0])], [.8, P(-.15, -.98, 1, [-3, -20, 0])]], true); };

// ---------- which figure does what ----------
// a movement: [its poses from the pose at rest, seconds it takes (left out: his steps or the lift tell how far he is), its end is its start]
const HALF = { worker: .93, man: .93, woman: .71, guard: .7 };
const FREE = (m) => ({ step: [S => steps(S, HALF[m], { swing: m === 'woman' ? .38 : .55 })], idle: [idle, 15], talk: [talk, 6], valve: [valve, 4], check: [check, 10], signal: [signal, 1.6], salute: [salute], high: [reach(HIGH)], low: [reach(LOW)] });
const SACK = { rest: LADEN, step: [S => steps(S, .53, { bob: .05 })], high: [S => through(6, [[0, HIGH], [.5, OVER], [1, S]])], low: [S => through(6, [[0, LOW], [.55, DOWN], [1, S]])] };
const GUARD = { pelvis: [0, 3.03, 0], hips: [0, 0, 0], chest: [-3, 0, 0], head: [2, 0, 0], feet: feet(.34, 0, 14, -.34, 0, 14), arms: [arm(1, [.15, -1.7, .08]), arm(-1, [.15, -1.7, .08])] };
const LADY = by(STAND, { pelvis: [0, 3.03, 0], feet: feet(.19, .04, 8, -.2, -.05, 8), arms: [arm(1, [.12, -1.66, .16]), arm(-1, [.14, -1.66, .16])] });
const LOOKS = {
  'worker|walking': { rest: STAND, ...FREE('worker') }, 'man|walking': { rest: STAND, ...FREE('man') }, 'woman|walking': { rest: LADY, ...FREE('woman') }, 'guard|standing': { rest: GUARD, ...FREE('guard') },
  'worker|carrying': SACK, 'worker|carrying jute': SACK, 'man|writing': { rest: WRITE, write: [writing, 5] },
  'worker|raking': { rest: RAKE, step: [S => steps(S, .93, { bob: .03 })], work: [raking, 2.5], held: [S => still(by(S, { hips: [3, -4, 0], chest: [6, -10, 0], head: [4, 4, 0], tool: { a: [.85, 3.9, 1.1], b: [-.1, 1.35, -3.6] } }))] },
  'worker|shovelling': { rest: SHOVEL, step: [S => steps(S, .93, { bob: .03 })], work: [digging, 3.2], held: [S => still(by(S, { pelvis: [.03, 2.98, .1], hips: [2, -4, 0], chest: [5, -10, 0], head: [3, 4, 0], feet: feet(.25, .05, 10, -.27, -.06, 10), tool: { a: [.8, 3.05, .9], b: [.3, 2.2, -2.3] } }))] },
  'worker|sweeping': { rest: BROOM, step: [S => steps(S, .93, { bob: .03 })], work: [sweeping, 1.5], held: [S => still(by(S, { hips: [3, -4, 0], chest: [6, -10, 0], head: [4, 4, 0], tool: { a: [.8, 3.9, .5], b: [0, 1.3, -2.6] } }))] },
};
// work of a step in js/work.js → the variant that does it and the movement of LOOKS it needs. `any`: with empty hands, by whoever it is
const any = (m) => m === 'guard' ? 'standing' : 'walking', DOES = {
  walk: [any, 'step'], stand: [any, 'idle'], talk: [any, 'talk'], valve: [any, 'valve'], check: [any, 'check'], signal: [any, 'signal'], salute: [any, 'salute'], write: [m => m === 'man' && 'writing', 'write'],
  carry: [(m, load) => m === 'worker' ? load === 'jute' ? 'carrying jute' : 'carrying' : m === 'woman' && 'carrying', 'step'], rake: [m => m === 'worker' && 'raking', 'work'], shovel: [m => m === 'worker' && 'shovelling', 'work'], sweep: [m => m === 'worker' && 'sweeping', 'work'],
};
export const TOOLS = new Set(['rake', 'shovel', 'sweep']);
const wanted = new Map(), want = (key, ...names) => { if (!wanted.has(key)) wanted.set(key, new Set(['step', 'idle', 'held', 'work'])); names.forEach(n => wanted.get(key).add(n)); };   // only what somebody does gets built
// lift: he takes or puts down sacks
export function look(as, pose, { load, lift } = {}) {
  const [who, does] = DOES[pose] || []; const v = who?.(as, load); if (!v) return null; want(`${as}|${v}`, does, ...(lift ? ['high', 'low'] : [])); return v;
}
// where each movement of a figure lies among its poses: name → [first, how many steps, seconds]
const plans = new Map();
function plan(key) {
  if (plans.has(key)) return plans.get(key); const L = LOOKS[key]; if (!L) return null; want(key); const poses = [], at = {};
  for (const n of wanted.get(key)) if (L[n]) { const list = L[n][0](L.rest); at[n] = [poses.length, list.length - 1, L[n][1]]; poses.push(...list); }
  const p = { rest: L.rest, poses, at }; plans.set(key, p); return p;
}

// t: seconds, his own beat · l: his steps in radians, PI each · go: 0 standing … 1 walking · busy: at work, not only on the way with the tool · e: 0 … 1 … 0 over a spell of that ·
// lift: 1 takes, -1 puts down (2, -2: takes from low, puts up high), k: how far that is, 0 … 1 (the empty hands and the sack each have a half of it)
export function move(as, variant, pose, G, { t = 0, l = 0, go = 0, busy, e = 1, lift = 0, k = 0 }) {
  const p = plan(`${as}|${variant}`); G.fill(0); if (!p) return false; const [who, name] = DOES[pose], tool = TOOLS.has(pose);
  const set = (i, n, f, w) => { const a = p.at[n]; if (a && w) { G[i] = a[0] + clamp(f, 0, 1) * a[1]; G[i + 1] = w; } }, beat = (n) => frac(t / (p.at[n]?.[2] || 1)), small = busy && pose !== 'shovel' ? .6 : .93;
  if (lift) { const f = smooth(k); set(0, (lift > 0) === (Math.abs(lift) < 2) ? 'high' : 'low', pose === 'carry' ? (lift > 0 ? f : 1 - f) : (lift > 0 ? 1 - f : f), 1); }
  else if (tool) set(0, busy ? 'work' : 'held', busy ? beat('work') : 0, e); else if (busy && name !== 'idle') set(0, name, p.at[name]?.[2] ? beat(name) : 0, e); else set(0, 'idle', beat('idle'), 1 - go);
  set(2, 'step', frac(l * (tool ? .93 / small : 1) / TAU), go * (tool ? small / .93 : 1)); return true;
}

// ---------- the poses on the graphics card ----------
const WIDE = 1024, shared = new Map(), jobs = []; let running = false;
const pack = (x, y, z) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / s, b = y / s; if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]; return Math.round((a * .5 + .5) * 4095) * 4096 + Math.round((b * .5 + .5) * 4095); };   // a direction in one number
const HEAD = `uniform highp sampler2D uB; uniform float uN, uOn;
  vec4 bAt(float r) { int k = int(r + .5) * int(uN) + int(limb.x + .5); return texelFetch(uB, ivec2(k % ${WIDE}, k / ${WIDE}), 0); }
  vec3 bN(float v) { vec2 a = vec2(floor(v / 4096.), mod(v, 4096.)) / 4095. * 2. - 1.; vec3 n = vec3(a, 1. - abs(a.x) - abs(a.y)); if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x < 0. ? -1. : 1., n.y < 0. ? -1. : 1.); return normalize(n); }
  vec3 bGo(vec2 g) { float r = floor(g.x), f = g.x - r; return g.y == 0. ? vec3(0.) : g.y * mix(bAt(r).xyz, bAt(r + step(.0001, f)).xyz, f); }
  vec3 bTurn(vec2 g) { float r = floor(g.x), f = g.x - r; return g.y == 0. ? vec3(0.) : g.y * (mix(bN(bAt(r).w), bN(bAt(r + step(.0001, f)).w), f) - normal); }`;
function build(model, variant, seed, lod, pose) { grid.all = true; try { return MODELS[model].build({ variant, seed: +seed, lod: +lod, pose }).children.map(o => o.geometry.attributes); } finally { grid.all = false; } }
// one figure at one distance: its shape at rest, and for each of its meshes where the corners go. Corners that are always together share a place in the picture
function bake(model, variant, seed, lod) {
  const key = [model, variant, seed, lod].join('|'); if (shared.has(key)) return shared.get(key); const p = plan(`${model}|${variant}`); if (!p) return null;
  const make = (pose) => build(model, variant, seed, lod, pose), on = { value: 0 };
  const parts = make(p.rest).map((lists) => {
    const { position: a, normal: n } = lists;
    const ids = new Map(), first = [], limb = new Float32Array(a.count * 4);
    for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i), n.getX(i) / 4, n.getY(i) / 4, n.getZ(i) / 4].map(v => Math.round(v * 4000)).join(); if (!ids.has(k)) { ids.set(k, first.length); first.push(i); } limb[i * 4] = ids.get(k); }
    const N = first.length, data = new Float32Array(WIDE * Math.ceil(N * p.poses.length / WIDE) * 4), tex = new THREE.DataTexture(data, WIDE, data.length / WIDE / 4, THREE.RGBAFormat, THREE.FloatType);
    return { lists, limb: new THREE.BufferAttribute(limb, 4), first, data, tex, uniforms: { uB: { value: tex }, uN: { value: N }, uOn: on } };
  });
  const set = { parts, on, left: p.poses.map((pose, row) => () => make(pose).forEach(({ position: a, normal: n }, j) => {
    const { first, data, lists: { position: r } } = parts[j], N = first.length; if (a.count !== r.count) { console.warn('pose of another shape:', key, row); return; }
    first.forEach((i, m) => data.set([a.getX(i) - r.getX(i), a.getY(i) - r.getY(i), a.getZ(i) - r.getZ(i), pack(n.getX(i), n.getY(i), n.getZ(i))], (row * N + m) * 4));
  })) };
  shared.set(key, set); jobs.push(set); if (!running) { running = true; setTimeout(work, 0); } return set;
}
// a few poses at a time between two frames, the far figures first
function work() {
  jobs.sort((a, b) => a.parts[0].first.length - b.parts[0].first.length); const t = performance.now();
  while (jobs.length && performance.now() - t < 8) { const s = jobs[0]; s.left.pop()(); if (!s.left.length) { s.parts.forEach(q => { q.tex.needsUpdate = true; }); s.on.value = 1; jobs.shift(); } }
  running = jobs.length > 0; if (running) setTimeout(work, 6);
}
export const ready = () => !running;
// name: model|variant|seed|lod of the pool, i: which of its meshes. → its own shape and lists for the geometry, and the shader
export function body(name, i) {
  const [model, variant, seed, lod] = name.split('|'), part = bake(model, variant, seed, lod)?.parts[i]; if (!part) return null; const { lists, limb, uniforms } = part;
  return { kind: 'body', look: name + i, lists, limb: () => limb, uniforms, head: HEAD, code: 'if (uOn > .5) transformed += bGo(gait.xy) + bGo(gait.zw);', normal: 'if (uOn > .5) objectNormal = normalize(normal + bTurn(gait.xy) + bTurn(gait.zw));' };
}
export const test = { LOOKS, plan, build, jobs, shared };
