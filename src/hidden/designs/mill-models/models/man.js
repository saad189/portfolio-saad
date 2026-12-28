import * as THREE from 'three';
import { rng, finish } from './kit.js';
import { V, grid, person, pick, waistcoat, turban, prayerCap } from './_figure.js';

export const variants = ['standing', 'walking', 'talking', 'sitting', 'writing'];

const POSE = {
  standing: { pelvis: [.05, 3.04, 0], hips: [0, 0, 3], chest: [-2, 0, -3], head: [2, 8, 0], feet: [{ at: [.3, .03], yaw: 10 }, { at: [-.36, -.14], yaw: 18 }],
    arms: [{ off: [.17, -1.74, .1] }, { off: [.2, -1.72, .16] }] },
  walking: { pelvis: [0, 2.96, 0], hips: [3, 7, 0], chest: [4, -8, 0], head: [1, 0, 0], feet: [{ at: [.17, .98], yaw: 6, lift: 32 }, { at: [-.17, -.92], yaw: 6, lift: -16 }],
    arms: [{ off: [.14, -1.6, .72], curl: .4 }, { off: [.16, -1.68, -.52], curl: .4 }] },
  talking: { pelvis: [-.06, 3.03, 0], hips: [0, -6, -4], chest: [-1, -10, 2], head: [3, -16, 4], feet: [{ at: [.4, -.16], yaw: 20 }, { at: [-.3, .06], yaw: 12 }],
    arms: [{ off: [.26, -.82, 1.02], d: [.2, .3, -.93], n: [-.45, .86, .2], curl: .2, elbow: [.6, -1, .5] }, { off: [.12, -1.62, .42], curl: .35 }] },
  sitting: { pelvis: [0, 1.93, .55], hips: [-6, 0, 0], chest: [16, 0, 0], head: [6, 10, 0], feet: [{ at: [.42, -.85], yaw: 12, knee: [.25, 1, -.3] }, { at: [-.4, -.68], yaw: 14, knee: [-.25, 1, -.3] }],
    arms: [{ at: [.4, 2.32, -.62], d: [-.25, -.35, -.9], n: [0, -1, .3], curl: .3, elbow: [1, -.3, .5] }, { at: [-.42, 2.32, -.55], d: [.3, -.35, -.9], n: [0, -1, .3], curl: .35, elbow: [-1, -.3, .5] }] },
  writing: { pelvis: [.05, 3.04, 0], hips: [0, 0, 3], chest: [4, 0, -3], head: [26, 6, 0], feet: [{ at: [.3, .03], yaw: 10 }, { at: [-.34, -.1], yaw: 16 }],
    arms: [{ off: [-.3, -.88, 1.12], d: [-.75, -.1, -.65], n: [-.1, -1, -.1], curl: .75, elbow: [.9, -.8, .3] }, { off: [-.02, -1.02, .92], d: [.75, .25, -.6], n: [0, 1, -.25], curl: .3, elbow: [-.6, -.9, .5] }] },
};
// the list of the weighbridge clerk: a board with a sheet on it, on his left hand
function board(F) {
  const h = F.J.arms[1], up = V(0, .42, -.9).normalize(), x = V(1, 0, 0), n = V().crossVectors(x, up), c = h.w.clone().addScaledVector(h.d, .22).addScaledVector(n, .1).addScaledVector(up, .12), f = (w, l, z, k, s) => grid(F.g, 1, 1, (i, j) => [c.clone().addScaledVector(x, (i * 2 - 1) * w).addScaledVector(up, (j * 2 - 1) * l).addScaledVector(n, z), k], { from: c.clone().addScaledVector(n, z - s) });
  f(.36, .5, 0, 0x6b4a2c, 1); f(.36, .5, -.015, 0x6b4a2c, -1); f(.32, .43, .012, 0xf1efe6, 1); f(.12, .05, .03, 0x8b8f94, 1);
}
export function build({ variant = variants[0], lod = 0, seed = 1, pose } = {}) {
  const g = new THREE.Group(), r = rng(seed * 7 + 3); r(); const old = r() < .3, hat = pick(r, ['turban', 'cap', 'cap', 'turban', 'none']), beard = r() < .55 ? .03 + r() * .04 : 0;
  const top = pick(r, [0xe9e4d8, 0xdccfae, 0x9fbdd0, 0x8d9296, 0x7a5f45, 0x6f6550, 0xd9d6cf, 0x54636f]);
  const sit = variant === 'sitting', F = person(g, { r, lod, flare: sit ? .015 : .07, hem: sit ? 1.75 : 1.55, pose: pose || POSE[variant], top, skin: pick(r, [0xa9714a, 0x96603d, 0xb98058, 0x84522f, 0xc08d66]), hair: old ? 0x9a948c : 0x2a1d15, hat: hat !== 'none', build: .95 + r() * .14, belly: r() < .4 ? r() * .12 : 0, beard, moustache: beard ? r() < .8 : r() < .7, pocket: true, leather: pick(r, [0x3d2416, 0x5a3820, 0x231a15]) });
  if (r() < .5) waistcoat(F, pick(r, [0x2f3238, 0x4a3a2c, 0x5c5647, 0x26303d]));
  if (hat === 'turban') turban(F, pick(r, [0xe6dfcf, 0xcfc3a2, 0x8b2f2a, 0xd9d2c4])); else if (hat === 'cap') prayerCap(F, pick(r, [0xe9e5da, 0xe9e5da, 0x4a4038]));
  if (variant === 'writing') board(F);
  g.scale.setScalar(.95 + r() * .07); return finish(g, 'man');
}
