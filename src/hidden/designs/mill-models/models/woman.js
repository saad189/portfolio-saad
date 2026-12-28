import * as THREE from 'three';
import { rng, finish, mat, matte, canvasTex } from './kit.js';
import { V, person, pick, grid, shade, blend, mix, step, clamp, wave, hull, reach, wrinkled } from './_figure.js';

export const variants = ['standing', 'walking', 'carrying'];
const { cos, sin, PI, abs, min, max, sqrt } = Math;

const POSE = {
  standing: { pelvis: [-.05, 3.04, 0], hips: [0, 0, -4], chest: [-1, 6, 3], head: [5, 12, -2], feet: [{ at: [.3, -.12], yaw: 16 }, { at: [-.24, .02], yaw: 8 }],
    arms: [{ at: [.2, 3.18, -.62], d: [-.9, -.3, -.15], n: [-.1, .1, 1], curl: .3, elbow: [.8, -.6, .6] }, { at: [-.24, 3.08, -.66], d: [.92, -.25, -.1], n: [.1, .1, 1], curl: .3, elbow: [-.8, -.6, .6] }] },
  walking: { pelvis: [0, 2.99, 0], hips: [2, 6, 0], chest: [3, -6, 0], head: [4, 0, 0], feet: [{ at: [.14, .72], yaw: 5, lift: 28 }, { at: [-.14, -.7], yaw: 5, lift: -12 }],
    arms: [{ off: [.1, -1.62, .5], curl: .35 }, { off: [.12, -1.66, -.38], curl: .35 }] },
  carrying: { pelvis: [0, 3.0, 0], hips: [0, 5, -2], chest: [-3, -4, 2], head: [0, 0, 0], feet: [{ at: [.14, .55], yaw: 5, lift: 24 }, { at: [-.14, -.52], yaw: 5, lift: -8 }],
    arms: [{ at: [.74, 5.62, -.12], d: [-.25, .95, 0], n: [-.95, -.1, 0], curl: .35, elbow: [1, -.4, -.4] }, { off: [.16, -1.68, -.1] }] },
};
// small block-printed flowers; the cloth colour comes from the vertices
const print = lod => lod ? mat('drape', { vertexColors: true, side: THREE.DoubleSide }) : mat('print', wrinkled({ side: THREE.DoubleSide, map: canvasTex('buti', 256, (c, n, r) => {
  c.fillStyle = '#fff'; c.fillRect(0, 0, n, n);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = (x + .5 + (y % 2) * .5) % 8 * 32, Y = (y + .5) * 32; c.save(); c.translate(X, Y); c.rotate((x + y) % 2 ? .5 : -.4); c.fillStyle = '#cfa3a0'; for (let k = 0; k < 5; k++) { c.rotate(PI * .4); c.beginPath(); c.ellipse(0, 5, 2.6, 4, 0, 0, 7); c.fill(); } c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(0, 0, 2.2, 0, 7); c.fill(); c.strokeStyle = '#b3bda9'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(3, 9); c.quadraticCurveTo(9, 11, 9, 5); c.stroke(); c.restore(); }
}) }));

// the dupatta: one cloth over the crown, open at the face, resting on the shoulders and crossed on the chest
function dupatta(F, c, trim) {
  const { g, J, S, W, at, lod, r } = F, pts = [], k = .97, w = wave(r, [5, 8, 11]), w2 = wave(r, [2, 3]);
  for (let i = 0; i < 20; i++) { const a = i / 10 * PI - PI; for (let y = -.3; y < .38; y += .08) pts.push(W(S(a, y, .03))); for (let y = -.5; y < 1.9; y += .08) pts.push(at(y, a, .035 + .03 * step(y, 1.6, 1.8))); }
  J.arms.forEach(h => { const up = h.w.y > h.sh.y; for (let t = 0; t <= (up ? .35 : 1.01); t += .07) for (let i = 0; i < 8; i++) { const q = i / 4 * PI; pts.push(h.sh.clone().lerp(h.el, t).add(V(cos(q) * .2, 0, sin(q) * .2))); } });
  const H = J.head, N = J.neck, topY = H.y + .43 * k, A = 48, dy = .08, R = [], mid = y => { const t = step(y, H.y - .1, H.y - .75); return V(mix(H.x, N.x, t), y, mix(H.z + .02, N.z + .03, t)); };
  for (let y = H.y + .3 * k; y > 1.9; y -= dy) { const m = mid(y), sl = pts.filter(p => abs(p.y - y) < .085).map(p => [p.x - m.x, -(p.z - m.z)]), last = R.length && R[R.length - 1].r, h = sl.length > 3 && hull(sl); R.push({ y, r: Array.from({ length: A }, (_, i) => max(h ? reach(h, i / A * 2 * PI) + .035 : 0, last ? last[i] - .045 : 0)) }); }
  R.forEach((q, i) => { if (i) { for (let n = 0; n < 4; n++) { const o = q.r; q.r = o.map((v, j) => max(v - .008, (o[(j + 47) % A] + o[(j + 1) % A] + 2 * v) / 4)); } } });
  const rad = (y, a) => { const f = clamp((R[0].y - y) / dy, 0, R.length - 1.01), i = Math.floor(f), G = ((a / 2 / PI) % 1 + 1) % 1 * A, n = Math.floor(G) % A, u = G - Math.floor(G), e = q => mix(q.r[n], q.r[(n + 1) % A], u); return mix(e(R[i]), e(R[i + 1]), f - i); };
  const open = h => h > .27 ? 0 : h > .08 ? .84 * sqrt((.27 - h) / .19) : h > -.4 ? mix(.84, .78, (.08 - h) / .48) : .78 * step(h, -.95, -.4) + .015;   // half angle of the face opening
  const rows = lod ? [.46, .3, .12, -.3, -.62, -1.1, -1.7] : [.46, .448, .41, .355, .3, .27, .235, .17, .09, .02, -.1, -.22, -.34, -.46, -.58, -.7, -.84, -1, -1.2, -1.42, -1.66, -1.66, -1.75], nu = lod ? 9 : 30, nv = rows.length - 1, us = i => lod ? i / nu * 2 - 1 : i < 2 ? [-1, -.972][i] : i > nu - 2 ? [.972, 1][i - nu + 1] : -.972 + (i - 2) / (nu - 4) * 1.944;
  const P = (i, j, off = 0) => {
    const h = rows[j], u = us(i), a = PI + u * (PI - open(h) + (u > 0 ? .62 * step(h, -.5, -1.15) : 0)), t = step(h, -.55, -1.75), y = H.y + h * k - t * (.55 * (.5 - .5 * cos(a)) + .22 * sin(a) + .05 * w2(a)), below = step(h, -.5, -1.2); let q;
    if (h > .3) q = rad(R[0].y, a) * max(0, 1 - ((h - .3) / .16) ** 1.6) ** .6; else q = rad(y, a);
    const f = below * .06 * (w(a, h) + .45) + .012 * step(h, .3, .1) * sin(abs(u) * 26) * step(abs(u), .4, .95); q += (.045 * step(u, .7, .8) - .015 * step(-u, .8, .9)) * below; return [mid(y).add(V(sin(a) * (q + f + off), 0, -cos(a) * (q + f + off))), f, a, y, u];
  };
  grid(g, nu, nv, (i, j) => { const [p, f, a, y, u] = P(i, j), edge = !lod && (i < 2 || i > nu - 2 || j > nv - 2) && rows[j] < .29 && (u > 0 || j > nv - 2 || rows[j] > -.8); return [p, edge ? trim : shade(c, 1 + clamp(f * 6, -.25, .15)), a * .8 + y * .5, y * 1.1 - a * .35]; }, { from: H.clone().lerp(N, .5), material: print(lod) });
}
// a woven basket of vegetables on a cloth ring
function basket(F) {
  const { g, W, J, lod, r } = F, c = W(V(0, lod ? .4 : .47, .0)), nu = lod ? 6 : 22, T = lod ? [[.4, .02], [.67, .44], [.5, .36]] : [[0, .05], [.38, .05], [.44, .08], [.52, .17], [.58, .26], [.63, .35], [.68, .4], [.69, .44], [.64, .45], [.6, .4], [.52, .3]], cane = 0xb48a4e;
  grid(g, nu, T.length - 1, (i, j) => { const a = (i % nu) / nu * 2 * PI, k = T[j][0] + (j > 1 && j < 6 ? .012 * ((i + j) % 2 ? 1 : -1) : 0); return [c.clone().add(V(cos(a) * k, T[j][1], sin(a) * k)), shade(cane, lod ? 1 : j > 5 ? .8 : (i + j) % 2 ? 1.08 : .68)]; }, { from: c.clone().add(V(0, .2, 0)) });
  if (!lod) grid(g, 12, 4, (i, j) => { const a = (i % 12) / 6 * PI, b = (j % 4) / 2 * PI, q = .2 + .055 * cos(b); return [c.clone().add(V(cos(a) * q, .02 + .055 * sin(b), sin(a) * q)), shade(0xa8452f, .8 + .2 * sin(b + a * 6))]; });
  const n = lod ? 1 : 7; for (let q = 0; q < n; q++) { const a = q * 2.4, d = lod ? 0 : .42 * sqrt(q / n), s = lod ? .5 : .165 + r() * .04, col = pick(r, [0x6f8f3a, 0x8a3b4d, 0xd9a441, 0x587a34, 0xb5432e]), m = c.clone().add(V(cos(a) * d, .38 + (lod ? 0 : .1 * (1 - d * 2)), sin(a) * d)), N = 6, M = lod ? 2 : 4; grid(g, N, M, (i, j) => { const u = (i % N) / N * 2 * PI, v = j / M * PI * (lod ? .5 : 1); return [m.clone().add(V(cos(u) * sin(v) * s, cos(v) * s * (lod ? .3 : .85), sin(u) * sin(v) * s)), shade(col, .85 + .2 * cos(v))]; }); }
}

export function build({ variant = variants[0], lod = 0, seed = 1, pose } = {}) {
  const g = new THREE.Group(), r = rng(seed * 17 + 9); r(); const [top, scarf, trim] = pick(r, [[0xc77f8b, 0xe6c8c0, 0xb98d55], [0x5f9691, 0xc9dcd2, 0xb99b5c], [0xc79a5a, 0xe9dab6, 0x9a5248], [0x8a6f98, 0xd3c4da, 0xb7955f], [0x6a89ab, 0xcfdbe4, 0xd0c9b8], [0xa85a50, 0xe2c2a6, 0xb8935a], [0x819668, 0xdfdfbd, 0xa9684f]]), low = r() < .55 ? scarf : blend(top, 0xf2ead8, .75);
  const F = person(g, { r, lod, sex: 'f', pose: pose || POSE[variant], top, bottom: low, trim, print: print(lod), skin: pick(r, [0xb98058, 0xa9714a, 0xc4926c, 0x96603d]), hair: r() < .2 ? 0x7d766e : 0x2a1d15, bulk: .014, noEars: true, hat: true, build: .95 + r() * .16, flare: .13, hem: 1.6, slit: .55, leather: pick(r, [0x6b3a24, 0x8a5a3a, 0x3a2a24]) });
  dupatta(F, scarf, trim); if (variant === 'carrying') basket(F);
  g.scale.setScalar(.91 + r() * .06); return finish(g, 'woman');
}
