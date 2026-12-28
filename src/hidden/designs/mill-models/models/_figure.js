// A small posable person: pose data in, body + clothes out. Shared by man, woman, worker and guard.
// Pose (feet, for a 5.7 ft body): pelvis [x,y,z]; hips / chest / head = [lean forward, turn left, tilt right] in degrees;
// feet and arms = [right, left] (right is +x, the person faces -z).
//   foot: { at: [x,z] under the ankle, yaw (toes out), lift (degrees: + heel up, - toes up), knee: [x,y,z] direction the knee points }
//   arm:  { off: [out,up,front] wrist from the shoulder | at: [x,y,z] wrist | grip: [x,y,z] point on a tool with axis, r },  d (fingers), n (palm faces), curl 0..1, elbow: direction
import * as THREE from 'three';
import { part, matte, mat, canvasTex, normalTex } from './kit.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const vec = a => V(...a), D = Math.PI / 180, { cos, sin, abs, min, max, PI, sign } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, step = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (x, s) => Math.exp(-x * x / (s * s));
const C = new Map(); export const col = h => { if (h.isColor) return h; if (!C.has(h)) C.set(h, new THREE.Color(h)); return C.get(h); };
export const shade = (c, k) => col(c).clone().multiplyScalar(k), blend = (a, b, t) => col(a).clone().lerp(col(b), clamp(t));
export const rot = ([lean, turn, tilt] = [0, 0, 0]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean * D, turn * D, -tilt * D, 'YXZ'));
export const pick = (r, list) => list[Math.floor(r() * list.length)];
const orth = (v, t) => v.addScaledVector(t, -v.dot(t)).normalize();
// smooth value from a table [[key, a, b, …], …] sorted by key
const table = (T, y, k) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const g = j => T[clamp(j, 0, T.length - 1)], a = T[i], b = T[i + 1], h = b[0] - a[0], u = clamp((y - a[0]) / h), m = (p, q) => (q[k] - p[k]) / ((q[0] - p[0]) || 1), m0 = m(g(i - 1), b) * h, m1 = m(a, g(i + 2)) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * m1; };

// a sheet or closed body: fn(i, j) → [Vector3, colour, u, v] or null (a hole). Normals are shared where points meet; the outside is away from `from`.
// grid.all = true keeps the triangles without a size too, so that a figure has the same corners in every pose (js/work/people.js of the compound)
export function grid(g, nu, nv, fn, { from, material } = {}) {
  const P = [], K = [], U = [], id = [], keys = new Map(), N = [], idx = [], mid = V(); let n = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const q = fn(i, j); if (!q) { id.push(-1); P.push(null); continue; }
    const [p, c, u = 0, v = 0] = q, k = `${Math.round(p.x * 4e3)},${Math.round(p.y * 4e3)},${Math.round(p.z * 4e3)}`; if (!keys.has(k)) { keys.set(k, N.length); N.push(V()); }
    id.push(keys.get(k)); P.push(p); K[P.length - 1] = col(c); U[P.length - 1] = [u, v]; mid.add(p); n++;
  }
  from = from ?? mid.divideScalar(n); let out = 0; const e = V(), f = V();
  const tri = (a, b, c) => { if (id[a] < 0 || id[b] < 0 || id[c] < 0 || !grid.all && (id[a] === id[b] || id[b] === id[c] || id[a] === id[c])) return; e.subVectors(P[b], P[a]).cross(f.subVectors(P[c], P[a])); [a, b, c].forEach(x => N[id[x]].add(e)); out += e.dot(f.addVectors(P[a], P[b]).add(P[c]).divideScalar(3).sub(from)); idx.push(a, b, c); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; tri(a, a + 1, c); tri(a + 1, c + 1, c); }
  if (out < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; N.forEach(v => v.negate()); }
  N.forEach(v => v.normalize());
  const pos = new Float32Array(idx.length * 3), nor = pos.slice(), cc = pos.slice(), uv = new Float32Array(idx.length * 2);
  idx.forEach((a, i) => { P[a].toArray(pos, i * 3); N[id[a]].toArray(nor, i * 3); K[a].toArray(cc, i * 3); uv.set(U[a], i * 2); });
  const geo = new THREE.BufferGeometry(); [['position', pos, 3], ['normal', nor, 3], ['color', cc, 3], ['uv', uv, 2]].forEach(([k, a, s]) => geo.setAttribute(k, new THREE.BufferAttribute(a, s)));
  return part(g, geo, material ?? matte());
}

// woven cloth: vertex colours plus fine creases, so close views do not look like clay. The far version uses plain matte.
const creases = () => normalTex('creasesN', canvasTex('creases', 256, (c, n, r) => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, n, n); c.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const x = r() * n, y = r() * n, a = 1.57 + (r() - .5) * 1.7, L = n * (.12 + r() * .3), up = r() < .5, dx = cos(a) * L, dy = sin(a) * L, w = 5 + r() * 9, k = (r() - .5) * L * .5;
    [-n, 0, n].forEach(ox => [-n, 0, n].forEach(oy => { for (let q = 4; q > 0; q--) { c.strokeStyle = up ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.055)'; c.lineWidth = w * q / 2; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + dx / 2 + k, y + oy + dy / 2, x + ox + dx, y + oy + dy); c.stroke(); } })); }
}, { data: true }), 3.2);
export const cloth = lod => lod ? matte() : mat('cloth', { vertexColors: true, roughness: .92, normalMap: creases() });
export const wrinkled = params => ({ vertexColors: true, roughness: .92, normalMap: creases(), ...params });

// a path through joints with the corners rounded; P(s) and T(s), s in feet
function path(pts, win = 0.14) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1])); const len = L[L.length - 1];
  const raw = s => { let i = 0; while (i < pts.length - 2 && s > L[i + 1]) i++; return pts[i].clone().lerp(pts[i + 1], (s - L[i]) / (L[i + 1] - L[i])); };
  const P = s => { const w = clamp(min(s, len - s), 0, win), o = V(); [-1, -.5, 0, .5, 1].forEach(k => o.addScaledVector(raw(s + k * w), .2)); return o; };
  return { len, L, P, T: s => P(min(len, s + .03)).sub(P(max(0, s - .03))).normalize() };
}
// a tube along a path: r(s, a, length) → radius, or [radius, colour]; rows = list of s in feet; a = 0 points along `ref`
export function tube(g, pts, r, { rows = 8, radial = 10, ref = V(0, 0, -1), color = 0xffffff, win, cap = [1, 1], from, material } = {}) {
  const c = path(pts, win), S = Array.isArray(rows) ? rows.map(s => clamp(s, 0, c.len)) : Array.from({ length: rows + 1 }, (_, i) => c.len * i / rows);
  const X = ref.clone(), F = S.map(s => { const T = c.T(s); orth(X, T); return { p: c.P(s), X: X.clone(), Y: V().crossVectors(T, X) }; }), n = S.length;
  return grid(g, radial, n + 1, (i, j) => {
    const k = clamp(j - 1, 0, n - 1), f = F[k], a = (i % radial) / radial * PI * 2; let q = r(S[k], a, c.len), k2 = color; if (Array.isArray(q)) [q, k2] = q;
    if ((j === 0 && cap[0]) || (j === n + 1 && cap[1])) q = 0;
    return [f.p.clone().addScaledVector(f.X, cos(a) * q).addScaledVector(f.Y, sin(a) * q), k2, i / radial, S[k] * .8];
  }, { from, material });
}

// ── skeleton ──────────────────────────────────────────────────────────────
function bend(a, t, l1, l2, pole) { // two bones from a to t; returns the middle joint
  const d = t.clone().sub(a), L = d.length(), k = max(1, L / (l1 + l2) * 1.0005); l1 *= k; l2 *= k; const u = d.divideScalar(L), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(max(0, l1 * l1 - x * x));
  return { mid: a.clone().addScaledVector(u, x).addScaledVector(orth(pole.clone(), u), h), k };
}
function skeleton(pose, b) {
  const J = { over: 1 }, qp = J.qp = rot(pose.hips), qc = J.qc = rot(pose.chest ?? pose.hips), qh = J.qh = rot(pose.head ?? [0, 0, 0]), at = (p, q, x, y, z) => V(x, y, z).applyQuaternion(q).add(p), qm = qp.clone().slerp(qc, .5);
  J.pelvis = vec(pose.pelvis); J.waist = at(J.pelvis, qp, 0, .4, 0); J.ribs = at(J.waist, qm, 0, .5, 0); J.neck = at(J.ribs, qc, 0, .9, 0);
  J.nod = at(J.neck, qc.clone().slerp(qh, .5), 0, .2, -.06); J.head = at(J.nod, qh, 0, .24, -.05); J.fwd = V(0, 0, -1).applyQuaternion(qp);
  J.legs = [0, 1].map(i => {
    const sx = i ? -1 : 1, f = pose.feet[i], lift = f.lift ?? 0, turn = -sx * (f.yaw ?? 8) * D, hip = at(J.pelvis, qp, sx * .3, -.06, 0), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-lift * D, turn, 0, 'YXZ')), yaw = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0));
    const piv = V(0, 0, lift > 0 ? -.45 : .24), o = V(f.at[0], f.y ?? 0, f.at[1]).add(piv.clone().applyQuaternion(yaw)).sub(piv.applyQuaternion(q)); // the foot turns on its ball or its heel
    const ankle = V(0, .3, 0).applyQuaternion(q).add(o), k = bend(hip, ankle, b.thigh, b.shin, f.knee ? vec(f.knee) : V(sx * .12, 0, -1).applyQuaternion(yaw)); J.over = max(J.over, k.k);
    return { sx, hip, knee: k.mid, ankle, foot: o, q, toe: lift > 0 && (p => p.applyQuaternion(yaw).add(V(0, 0, -.45).applyQuaternion(q)).add(o)) };
  });
  J.arms = [0, 1].map(i => {
    const sx = i ? -1 : 1, h = pose.arms[i], sh = at(J.neck, qc, sx * b.sh, -.32, .03); let w, d = h.d && vec(h.d).normalize(), n = h.n && vec(h.n).normalize();
    if (h.grip) { const ax = vec(h.axis).normalize(); orth(d, ax); const m = V().crossVectors(ax, d); n = m.multiplyScalar(sign(m.dot(n)) || 1); w = vec(h.grip).addScaledVector(n, -(h.r ?? .055) - .045).addScaledVector(d, -.21); }
    else w = h.at ? vec(h.at) : V(sx * h.off[0], h.off[1], -h.off[2]).add(sh);
    const up = clamp((w.y - sh.y + .2) / 1.2); sh.add(V(-sx * .07 * up, .13 * up, 0).applyQuaternion(qc));
    const k = bend(sh, w, b.ua, b.fa, h.elbow ? vec(h.elbow) : V(sx * .35, -.2, 1)); J.over = max(J.over, k.k);
    d = d ?? w.clone().sub(k.mid).normalize(); n = orth(n ?? V(-sx, 0, .25), d);
    return { sx, sh, el: k.mid, w, d, n, flat: h.flat, curl: h.curl ?? .22 };
  });
  return J;
}

// ── torso and long shirt: one surface at(y, a, off). y in feet above the pelvis along the spine, below 0 down the legs; a = 0 front, +90° right side
const TORSO = { // y, half width, front, back
  m: [[-.25, .66, .43, .43], [0, .64, .42, .43], [.3, .6, .41, .37], [.6, .59, .4, .33], [.9, .61, .41, .35], [1.2, .64, .42, .38], [1.42, .65, .37, .38], [1.58, .61, .3, .34], [1.68, .49, .24, .29], [1.76, .33, .195, .235], [1.83, .215, .175, .19], [1.88, .185, .17, .175]],
  f: [[-.25, .67, .42, .45], [0, .64, .4, .44], [.3, .56, .38, .35], [.6, .5, .36, .29], [.9, .54, .39, .31], [1.18, .56, .44, .33], [1.42, .55, .35, .33], [1.58, .52, .27, .3], [1.68, .42, .21, .25], [1.76, .28, .175, .205], [1.83, .185, .155, .165], [1.88, .16, .15, .155]],
};
const A = 48, STEP = .1;
export function hull(pts) { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = q => { const s = []; q.forEach(p => { while (s.length > 1 && X(s[s.length - 2], s[s.length - 1], p) <= 0) s.pop(); s.push(p); }); s.pop(); return s; }; return [...h(pts), ...h(pts.slice().reverse())]; }
// distance from the middle to the edge of a hull in direction a
export function reach(h, a) { const x = sin(a), y = cos(a); let best = 0; h.forEach((p, i) => { const q = h[(i + 1) % h.length], ex = q[0] - p[0], ey = q[1] - p[1], d = x * ey - y * ex; if (abs(d) < 1e-9) return; const t = (p[0] * ey - p[1] * ex) / d, u = (p[0] * y - p[1] * x) / d; if (t > 0 && u >= -.001 && u <= 1.001) best = max(best, t); }); return best; }
function torso(J, b, length, flare, suit) {
  const spine = path([J.pelvis, J.waist, J.ribs, J.neck, J.neck.clone().add(V(0, .2, 0).applyQuaternion(J.qc))], .2), T = TORSO[b.sex], R = [], n = 2.35, Q = y => J.qp.clone().slerp(J.qc, step(y, 0, 1.1));
  const upper = (y, a) => { const w = table(T, y, 1) * b.build, belly = b.belly * bump(y - .4, .45), sag = max(0, J.lean) * .22 * bump(y - .35, .5), d = cos(a) > 0 ? table(T, y, 2) * b.build + belly + sag : table(T, y, 3) * b.build; return (abs(sin(a) / w) ** n + abs(cos(a) / d) ** n) ** (-1 / n); };
  for (let y = 1.9; y > -.001; y -= STEP) { const q = Q(y), k = step(y, 1.5, 1.88) * .13; R.push({ c: spine.P(max(0, y)), X: V(1, 0, 0).applyQuaternion(q), Z: V(0, k * -1.1, -1).applyQuaternion(q), r: Array.from({ length: A }, (_, i) => upper(y, i / A * 2 * PI)) }); }
  const legs = J.legs.map(l => path([l.hip, l.knee, l.ankle], .2)), mid = s => legs[0].P(s).add(legs[1].P(s)).multiplyScalar(.5), m0 = mid(0);
  for (let s = STEP; s < length + STEP; s += STEP) { // the cloth hangs round both legs
    const t = step(s, 0, .35), c = J.pelvis.clone().add(mid(s).sub(m0)).lerp(mid(s), t), T2 = mid(s + .1).sub(mid(max(0, s - .1))).normalize(), X = orth(V(1, 0, 0).applyQuaternion(J.qp), T2), Z = V().crossVectors(X, T2), z0 = J.fwd.clone(); Z.lerp(z0, 1 - step(s, 0, .8)).normalize();
    const pts = []; legs.forEach(l => { const p = l.P(s).sub(c), x = p.dot(X), z = p.dot(Z), r = (.31 - .03 * s) * b.build + (suit ? .02 : .05); for (let i = 0; i < 16; i++) pts.push([x + r * sin(i / 8 * PI), z + r * cos(i / 8 * PI)]); });
    const h = hull(pts), last = R[R.length - 1].r; R.push({ c, X, Z, r: last.map((v, i) => { const q = mix(upper(-min(s, .25), i / A * 2 * PI), reach(h, i / A * 2 * PI) - (suit ? .035 : 0), t); const lap = max(0, J.lean) * .2 * bump(s - .15, .4) * max(0, cos(i / A * 2 * PI)); return suit ? q * (1 - .8 * step(s, .08, .42) * bump(sin(i / A * 2 * PI), .42)) : max(v + flare * STEP, q + lap); }) });
  }
  R.slice(20).forEach(q => { const o = q.r; q.r = o.map((v, i) => (o[(i + A - 1) % A] + 2 * v + o[(i + 1) % A]) / 4); });
  return (y, a, off = 0) => {
    const f = clamp((1.9 - y) / STEP, 0, R.length - 1.001), i = Math.floor(f), g = ((a / (2 * PI)) % 1 + 1) % 1 * A, k = Math.floor(g) % A, v = g - Math.floor(g), at = q => { const r = mix(q.r[k], q.r[(k + 1) % A], v) + off; return q.c.clone().addScaledVector(q.X, sin(a) * r).addScaledVector(q.Z, cos(a) * r); };
    return at(R[i]).lerp(at(R[i + 1]), f - i);
  };
}

// ── head ─────────────────────────────────────────────────────────────────
const HEAD = [[-.42, .25, .1, .16], [-.38, .292, .125, .17], [-.345, .3, .15, .18], [-.3, .284, .178, .19], [-.245, .298, .205, .2], [-.215, .3, .214, .205], [-.16, .298, .228, .225], [-.08, .3, .243, .26], [0, .292, .25, .295], [.06, .312, .252, .312], [.15, .32, .25, .312], [.24, .29, .224, .28], [.31, .235, .18, .225], [.365, .15, .115, .145], [.4, .0, .0, .0]]; // y, front, half width, back
function skull(b) { // (angle from the front, height, raise) → point in head space
  const fem = b.sex === 'f', nose = (fem ? .082 : .1) * b.nose, n = 2.25;
  return (a, y0, off = 0) => {
    const jb = -.41 + .19 * step(abs(a), .4, 1.5), y = y0 < -.15 ? mix(-.15, jb, (y0 + .15) / -.26) : y0, ca = cos(a), sa = sin(a), w = table(HEAD, y, 2) * (fem ? mix(1, .9, step(y, -.05, -.32)) : 1), d = ca > 0 ? table(HEAD, y0, 1) : table(HEAD, y, 3), r = w < 1e-3 ? 0 : (abs(sa / w) ** n + abs(ca / max(d, 1e-3)) ** n) ** (-1 / n), x = r * sa, X = abs(x); let z = -r * ca;
    if (ca > 0) {
      let f = -.036 * bump(X - .1, .055) * bump(y - .002, .036) + (fem ? .003 : .012) * bump(X - .09, .07) * bump(y - .062, .025) + .01 * bump(X - .16, .06) * bump(y + .07, .05) - .012 * bump(X - .15, .05) * bump(y + .2, .06); // sockets, brow, cheeks
      const t = clamp((.035 - y) / .15), nw = mix(.021, .037, t), h = y > .035 ? 0 : y > -.108 ? nose * min(1, (.035 - y) / .143) ** 1.1 : nose * Math.sqrt(max(0, 1 - ((-.108 - y) / .046) ** 2)); f += h * Math.exp(-((X / nw) ** 2.2));  // nose
      f += .03 * bump(X - .036, .017) * bump(y + .118, .02) + .011 * bump(x, .075) * (bump(y + .212, .014) + (fem ? 1.5 : 1) * bump(y + .247, .017)) - .012 * bump(x, .08) * bump(y + .23, .006) + .014 * bump(x, .055) * bump(y + .35, .035); // nostrils, lips, chin
      z -= f;
    }
    const k = 1 + off / (Math.hypot(x, z) || 1); return V(x * k, y + (y > .25 ? off * (y - .25) / .15 : 0), z * k);
  };
}
const ROWS = [-.41, -.375, -.34, -.3, -.268, -.247, -.23, -.212, -.185, -.158, -.147, -.13, -.108, -.08, -.05, -.02, .008, .04, .07, .12, .19, .26, .32, .37];
function head(g, J, b, o, lod) {
  const S = skull(b), W = p => p.applyQuaternion(J.qh).multiplyScalar(b.head).add(J.head), skin = col(o.skin), hair = col(o.hair), fem = b.sex === 'f', beard = o.beard ?? 0, lips = blend(shade(skin, .72), 0xa8434a, fem ? .7 : .3);
  const nu = lod ? 8 : 28, ang = i => { const t = i / nu * 2 - 1; return sign(t) * abs(t) ** (lod ? 1.2 : 1.55) * PI; }, rows = lod ? [-.41, -.3, -.13, .04, .2, .33] : o.hat ? ROWS.filter(y => y < .22) : ROWS; // more columns on the face
  const line = a => fem ? mix(.205, -.17, step(abs(a), .1, 1.5)) : mix(.2, -.17, step(abs(a), .75, 1.7)) + .05 * bump(abs(a) - .75, .2);          // hairline
  const jaw = (a, y) => { const x = abs(a); return step(x, 1.75, 1.45) * step(y, -.02, -.12) * step(mix(-.255, .02, step(x, .3, 1.35)) - y, 0, .05); };
  const tone = (p, a, y) => {
    const X = abs(p.x); if (lod && y > line(a) && o.hairy !== false) return hair; if (lod && beard && jaw(a, y) > .4) return hair; const c = skin.clone();
    if (cos(a) > 0) {
      c.multiplyScalar(1 - .2 * bump(X - .1, .05) * bump(y - .012, .035)); c.lerp(col(0xa8452f), .16 * bump(X - .13, .06) * bump(y + .09, .06) + .13 * bump(X, .04) * bump(y + .11, .04));
      if (!lod) { const l = step(X, .092, .06) * step(abs(y + .231), .034, .018); c.lerp(lips, l * .85); c.multiplyScalar(1 - .55 * l * bump(y + .23, .009)); }
      if (!fem) c.lerp(shade(hair, 2.2), .2 * step(y, -.1, -.2) * (1 - bump(p.x, .06) * bump(y + .23, .03)));
    }
    return c.multiplyScalar(mix(.72, 1, step(y, -.42, -.32)));
  };
  grid(g, nu, rows.length + 1, (i, j) => { const y = rows[j - 1], a = ang(i); if (j === 0) return [W(V(0, -.25, .03)), shade(skin, .6)]; if (j > rows.length) return [W(V(0, .4, 0)), o.hairy === false ? skin : hair]; const p = S(a, y), c = tone(p, a, p.y); return [W(p), c]; });
  tube(g, [J.neck.clone().add(V(0, -.16, 0).applyQuaternion(J.qc)), J.nod.clone(), W(V(0, -.1, .05))], (s, a, L) => [mix(fem ? .17 : .205, fem ? .148 : .185, step(s, 0, L * .6)) * b.head, shade(skin, .86)], { rows: lod ? 1 : 5, radial: lod ? 6 : 12, cap: [0, 0] });
  const F = { S, W, line };
  // point on the face at (x, y), raised by off
  F.face = (x, y, off = 0) => { let a = x / .3; for (let i = 0; i < 6; i++) a += (x - S(a, y).x) / .3; return W(S(a, y, off)); };
  // a soft stripe on the face: brow, moustache; pts = [[x, y, half width, raise]…]
  F.stripe = (pts, c, n = 6, q = 2) => { const at = (t, k) => { const f = t * (pts.length - 1), i = min(pts.length - 2, Math.floor(f)); return mix(pts[i][k], pts[i + 1][k], f - i); }; grid(g, n, q * 2, (i, j) => { const t = i / n, v = j / q - 1; return [F.face(at(t, 0), at(t, 1) + v * at(t, 2), at(t, 3) * (1 - v * v) - .002), shade(c, 1 + .25 * v)]; }, { from: J.head }); };
  if (lod) return F;
  [1, -1].forEach(s => {
    const ex = .1, ey = fem ? .004 : .001, ew = fem ? .048 : .044, up = fem ? .0235 : .018, dn = fem ? .015 : .013, at = (x, y, off) => F.face(s * (ex + x), ey + y + x * .06, off - (x / ew) ** 2 * .006), lid = (t, q) => (q > 0 ? up : dn) * q * max(0, 1 - t * t) ** .6, eye = (n, m, fn) => grid(g, n, m, fn, { from: J.head });
    eye(8, 2, (i, j) => { const t = i / 4 - 1; return [at(t * ew, lid(t, j - 1), .008), shade(0xe2d8ca, j === 2 ? .6 : .95)]; });          // white of the eye
    eye(10, 1, (i, j) => { const a = i / 5 * PI, r = j * (fem ? .0225 : .02); return [at(cos(a) * r, clamp(sin(a) * r + .003, -dn, up), .0115), j ? 0x2e1a10 : 0x090504]; });
    eye(8, 2, (i, j) => { const t = i / 4 - 1; return [at(t * ew * 1.08, lid(t, 1) + [-.003, .005, .02][j], [.013, .017, 0][j]), j === 0 ? 0x1a100b : shade(skin, j === 1 ? .62 : .82)]; }); // lash line and lid
    F.stripe([[s * .038, fem ? .062 : .054, fem ? .006 : .011, .012], [s * .08, fem ? .07 : .066, fem ? .0075 : .015, fem ? .009 : .016], [s * .13, fem ? .072 : .066, fem ? .005 : .012, fem ? .007 : .013], [s * .17, .048, .001, .003]], hair, 6, 1);
    if (!o.noEars) grid(g, 10, 5, (i, j) => { const a = (i % 10) / 10 * 2 * PI, v = j / 5, r = sin(v * PI * .5), y = .088 * r * cos(a), z = .054 * r * sin(a) * (cos(a) > 0 ? 1.1 : .75), h = v < .45 ? -.012 : .017 * sin((v - .45) / .55 * PI); return [W(V(s * (.25 + .022 * (v < .999 ? 1 : 0) + h + max(0, z) * .45), y - .012 - z * .2, .035 + z)), v < .45 ? shade(skin, .62) : blend(skin, 0xa8452f, .12)]; }, { from: J.head });
  });
  if (o.moustache) [1, -1].forEach(s => F.stripe([[0, -.182, .014, .03], [s * .045, -.184, .02, .036], [s * .085, -.2, .014, .026], [s * .115, -.215, .003, .008]], hair, 6, 2));
  if (beard) { const nr = 8; grid(g, nu, nr, (i, j) => { const a = ang(i), y = mix(-.42, mix(-.255, .02, step(abs(a), .3, 1.35)) + .012, j / nr), m = jaw(a, y); if (abs(a) > 1.85) return null; const p = S(a, y, m > .01 ? beard * (.35 + .65 * bump(a, .9)) * m - .004 : -.015); if (m > .3) p.y -= beard * 1.3 * step(y, -.24, -.42) * bump(a, .9); p.z += beard * .6 * step(y, -.3, -.42); return [W(p), shade(hair, .85 + .5 * abs(sin(a * 13 + y * 20)))]; }, { from: J.head }); }
  if (o.hairy !== false) { const nr = o.hat ? 5 : 9; grid(g, nu, nr + 1, (i, j) => { if (j > nr) return o.hat ? null : [W(V(0, .435, .02)), hair]; const a = ang(i), l = line(a), y = mix(l - .03, o.hat ? (fem ? .29 : .15) : .39, j / nr), q = S(a, y), m = step(y, l - .02, l + .05) * (1 - bump(q.z - .04, .075) * bump(y + .02, .1)); return [W(S(a, y, fem ? m * .026 - .006 : m * (o.hat ? .024 : .035) * (.8 + .4 * sin(a * 9 + y * 14) ** 2) - .012)), shade(hair, fem ? 1 + .5 * sin(a * 9 + y * 30) - .5 * bump(a, .06) : .8 + .55 * abs(sin(a * 8 + y * 9)))]; }, { from: J.head }); }
  return F;
}

// ── hands, feet ──────────────────────────────────────────────────────────
function hand(g, h, skin, b, lod) {
  const k = b.sex === 'f' ? .88 : 1, { w, d, n } = h, t = V().crossVectors(d, n).multiplyScalar(h.sx), P = (x, y, z) => w.clone().addScaledVector(d, x * k).addScaledVector(t, y * k).addScaledVector(n, z * k), c = col(skin), pale = blend(c, 0xd8a183, .3);
  if (lod) return tube(g, [P(-.05, 0, 0), P(.3, 0, 0), P(.3 + .22 * cos(h.curl * 1.8), 0, .22 * sin(h.curl * 1.8))], s => (s < .1 ? .08 : .1) * k, { rows: 2, radial: 4, ref: t, color: c });
  const T = [[0, .075, .058], [.1, .1, .058], [.2, .132, .054], [.3, .135, .047], [.36, .12, .036]], X = [-.12, -.1, 0, .1, .2, .3, .355, .37];
  grid(g, 10, 7, (i, j) => { const x = X[j], a = (i % 10) / 5 * PI, e = j === 0 || j === 7 ? 0 : 1; return [P(x, cos(a) * table(T, x, 1) * e, sin(a) * table(T, x, 2) * e * (sin(a) > 0 && cos(a) > 0 ? 1.25 : 1)), sin(a) > .3 ? pale : c]; });
  const finger = (o, dir, side, L, r, curl) => { const pts = [o]; let ang = 0; [.44, .31, .25].forEach((f, i) => { ang += curl[i]; pts.push(pts[i].clone().addScaledVector(dir, cos(ang) * f * L).addScaledVector(side, sin(ang) * f * L)); }); tube(g, pts, (s, a, l) => [r * (s > l * .9 ? .7 : mix(1, .82, s / l)), s > l * .8 ? blend(c, 0xc98873, .25) : c], { rows: [0, L * .42, L * .74, L * .94], radial: 6, ref: t, win: .03 }); };
  const cu = h.curl; [[.1, .29], [.035, .32], [-.032, .3], [-.095, .24]].forEach(([y, L], i) => finger(P(.33 - abs(i - 1.2) * .012, y, 0), d.clone().addScaledVector(t, y * (h.flat ? .1 : .4) * (1 - cu)).normalize(), n, L * k, .034 * k, [cu * 1.15 + i * .04 * (1 - cu), cu * 1.45 + .08, cu * .9 + .05]));
  finger(P(.07, .075, .02), d.clone().multiplyScalar(.72).addScaledVector(t, h.flat ? .15 : .7 - cu * .35).addScaledVector(n, .1 + cu * .55).normalize(), n.clone().addScaledVector(t, -.7 * cu).addScaledVector(d, .25).normalize(), .27 * k, .04 * k, [0, .15 + cu * .5, .1 + cu * .5]);
}
const FOOT = { // z, half width, height, x shift
  shoe: [[-.72, .02, .03, 0], [-.69, .075, .085, -.02], [-.58, .135, .13, -.02], [-.42, .155, .16, 0], [-.22, .135, .23, .01], [-.05, .115, .33, 0], [.1, .115, .33, 0], [.2, .1, .27, 0], [.245, .05, .2, 0]],
  bare: [[-.66, .02, .02, -.03], [-.63, .08, .055, -.03], [-.54, .135, .075, -.02], [-.4, .15, .11, 0], [-.2, .125, .19, .01], [-.05, .105, .29, 0], [.09, .1, .3, 0], [.18, .085, .2, 0], [.225, .04, .12, 0]],
};
function foot(g, l, o, b, lod) {
  const k = b.sex === 'f' ? .84 : .95, P = (x, y, z) => l.toe && z * k < -.45 ? l.toe(V(x * k * l.sx, y, z * k + .45)) : V(x * k * l.sx, y, z * k).applyQuaternion(l.q).add(l.foot), closed = o.shoe === 'boot' || o.shoe === 'shoe', skin = col(o.skin), lea = col(o.leather ?? 0x4a2c1a), dirt = col(0x9b8767), T = closed ? FOOT.shoe : FOOT.bare;
  const z0 = T[0][0], z1 = T[T.length - 1][0], nz = lod ? 3 : 8, na = lod ? 4 : 8, base = .05, ns = lod ? 5 : 12;
  grid(g, na, nz + 2, (i, j) => { const z = mix(z0, z1, clamp((j - 1) / nz)), a = (i % na) / na * 2 * PI, e = j === 0 || j === nz + 2 ? 0 : 1, up = sin(a); return [P(cos(a) * table(T, z, 1) * e + table(T, z, 3), base + (up > 0 ? table(T, z, 2) * e * up ** (closed ? .8 : 1) : 0), z), closed ? shade(lea, up < .2 ? .8 : 1.05) : lod ? blend(skin, lea, .55) : z < -.6 ? blend(skin, 0xc98873, .2) : shade(skin, .95)]; });
  grid(g, ns, 4, (i, j) => { const a = (i % ns) / ns * 2 * PI, z = -.225 + .47 * cos(a), e = j === 0 || j === 4 ? 0 : 1, w = (table(T, clamp(z, -.55, .15), 1) + .02) * abs(sin(a)) ** .75 * sign(sin(a)) * e; return [P(w + table(T, clamp(z, z0, z1), 3), j < 2 ? 0 : base + .005, -.225 + (z + .225) * e), blend(shade(lea, .6), dirt, (closed ? .4 : 1) * (j < 2 ? .5 : .2))]; }); // sole
  if (!closed && !lod) [[-.47, -.3, .03, 1], [-.33, -.19, -.03, 1], [.02, .09, 0, 0]].forEach(([a0, a1, tw, s]) => grid(g, 7, 2, (i, j) => { const a = i / 7 * PI, z = mix(a0, a1, j / 2) + cos(a) * tw * 2.4 * s, up = j === 1 ? .02 : .012; return [P(cos(a) * (table(T, z, 1) + up) + table(T, z, 3), base - .01 + sin(a) * (table(T, z, 2) + up), z), shade(lea, j === 1 ? 1.25 : .95)]; }, { from: P(0, 0, mix(a0, a1, .5)) })); // crossed straps
}

// ── clothes ──────────────────────────────────────────────────────────────
export const wave = (r, n) => { const p = n.map(() => r() * 6.28); return (a, s = 0) => n.reduce((t, k, i) => t + cos(k * a + p[i] + s * (i % 2 ? .9 : -.7)) / (1 + i * .3), 0) / 2; };
export function person(g, o) {
  const { lod = 0, r } = o, sex = o.sex ?? 'm', b = { sex, thigh: 1.42, shin: 1.3, ua: .97, fa: .84, sh: sex === 'f' ? .49 : .56, build: o.build ?? 1, belly: o.belly ?? 0, head: sex === 'f' ? .97 : 1, nose: .9 + r() * .25 };
  const J = skeleton(o.pose, b); J.lean = sin(((o.pose.chest ?? o.pose.hips ?? [0])[0]) * D);
  const suit = o.uniform, len = suit ? .45 : (o.hem ?? 1.55), at = torso(J, b, len, o.flare ?? .07, suit), top = col(o.top), low = col(o.bottom ?? o.top), dust = o.dust ?? 0, soil = col(0xa8936c);
  const w1 = wave(r, [5, 8, 11]), w2 = wave(r, [2, 3, 5]), w3 = wave(r, [3, 5]), dusty = (c, y) => dust ? blend(c, soil, dust * (.25 + .5 * step(y, 2.4, .4))) : c;
  const fold = (y, a) => suit ? .012 * w2(a, y * 9) * (.5 + bump(y - .25, .25) * 1.2) : (.09 * step(-y, -.3, 1.5) ** 1.3) * (w1(a, y) + .3) + .02 * w2(a, y * 7) + .026 * bump(y - .35, .35) * sin(y * 17 + 3 * w3(a));
  const F = { J, b, at, fold, top, low, lod, r, g };

  // kameez / shirt: front and back panels, joined down to the side slits
  const slit = o.slit ?? .42, gap = s => !suit && s > slit ? .02 + .2 * (s - slit) / (len - slit) : 0, sheet = (y, a, off = 0) => at(y, a, fold(y, a) + off);
  const nu = lod ? 5 : 18, ys = lod ? (suit ? [1.86, 1.62, 1.3, .7, .1, .1, -.2, -.45] : [1.86, 1.62, 1.3, .7, 0, -.6, -len]) : [1.88, 1.82, 1.74, 1.65, 1.53, 1.38, 1.2, 1, .8, .62, .46, .3, ...(suit ? [.1, .1, -.08, -.2, -.32, -.45] : [.14, 0, -.14, -.28, -.42, -.62, -.85, -1.1, -1.33].filter(y => y > -len + .15).concat(o.trim ? [-len + .1, -len + .1] : [], -len))];
  // a row given twice changes the colour sharply
  // a row given twice changes the colour sharply; the inside of the skirt uses the same rows, so it cannot cut through
  const inner = suit || lod ? [] : [...new Set(ys.filter(y => y < -.4))].reverse(), all = [...ys.map(y => [y, 0]), ...inner.map((y, i) => [y, i ? .03 : .018])];
  [0, 1].forEach(p => grid(g, nu, all.length - 1, (i, j) => {
    const [y, inn] = all[j], again = j && y === all[j - 1][0], q = gap(-y), t = i / nu * 2 - 1, a = p * PI + t * (PI / 2 - q), edge = abs(t) > .99, f = fold(y, a), k = inn ? edge ? .8 : .5 : 1 + clamp(f * (suit ? 9 : 5), -.3, .16);
    const P = sheet(y, a, -inn * (edge ? .45 : 1)), c = suit && (y < .1 || again) ? low : o.trim && !inn && !lod && (y === -len || again) ? o.trim : top; return [P, dusty(shade(c, k), P.y), a * .5, y * .8];
  }, { from: J.ribs.clone().lerp(J.pelvis, .5), material: o.print ?? cloth(lod) }));

  if (!lod && !suit) { // collar, placket, buttons
    if (sex === 'm') {
      const cc = shade(o.collar ?? top, 1.04); grid(g, 18, 3, (i, j) => { const a = mix(.09, 2 * PI - .09, i / 18), P = at(1.84, a, [-.03, .022, .008, -.03][j]); return [P.add(V(0, [-.03, -.01, .07, .05][j], 0).applyQuaternion(J.qc)), shade(cc, j > 1 ? .8 : 1)]; }, { from: J.neck });
      grid(g, 2, 9, (i, j) => [sheet(mix(1.78, .95, j / 9), (i - 1) * .14 + .02, i === 1 ? .02 : -.004), shade(cc, i === 1 ? 1.03 : .8)], { from: J.ribs });
      [1.62, 1.42, 1.22, 1.02].forEach(y => grid(g, 6, 1, (i, j) => { const q = i / 3 * PI; return [sheet(y + sin(q) * .02 * j, .02 + cos(q) * .05 * j, .024), 0xd8d0bd]; }, { from: J.ribs }));
    }
    if (o.pocket) grid(g, 4, 4, (i, j) => [sheet(mix(1.3, .98, j / 4), -.42 - i / 4 * .55, j === 0 ? .022 : i % 4 && j < 4 ? .014 : .002), shade(top, j === 0 || i % 4 === 0 || j === 4 ? .84 : 1.02)], { from: J.ribs });
  }

  // sleeves and forearms
  const cut = o.sleeve ?? 1, bd = b.build * (sex === 'f' ? .88 : 1), SH = .3, el = SH + b.ua, SLEEVE = [[0, .13], [.18, .165], [SH, .185], [SH + .3, .19], [el, .165], [el + .4, .158], [el + b.fa, .14]];
  J.arms.forEach(h => {
    const inn = h.sh.clone().lerp(h.w, .5).sub(h.el), bent = clamp(inn.length() / .5); if (inn.length() < .05) inn.set(0, 0, -1); inn.normalize();
    const start = h.sh.clone().add(V(-h.sx * .29, .07, 0).applyQuaternion(J.qc)), full = h.sh.distanceTo(start) + h.el.distanceTo(h.sh) + (cut < 1 ? h.el.distanceTo(h.w) * cut : h.el.distanceTo(h.w) + .03), end = cut < 1 ? h.el.clone().lerp(h.w, cut) : h.w.clone().addScaledVector(h.d, .03);
    const rows = lod ? [.1, .34, el, full] : [.08, .19, .28, .37, .48, .65, .85, 1, 1.1, 1.19, 1.27, 1.35, 1.45, 1.62, 1.82, 1.98].filter(s => s < full - .13).concat(cut < 1 ? [full - .1, full - .06, full - .02, full] : [full - .06, full - .05, full]);
    tube(g, [start, h.sh, h.el, end], (s, a) => {
      const e = s - el, side = .5 + .5 * cos(a); let q = table(SLEEVE, s, 1) * bd * (suit ? .92 : 1);
      const f = bent * .024 * bump(e, .22) * side * sin(e * 42 + a) + .014 * w2(a, s * 6) * step(s, .3, .6) + (suit ? .3 : 1) * .02 * step(s, el, full) * w3(a, s * 8) + bent * .02 * bump(e, .13) * (1 - side) + .035 * (suit ? .2 : 1) * step(s, .5, 1.7) * max(0, -(cos(a) * inn.y));
      if (cut < 1) { q = mix(q, .135 * bd, step(s, full - .35, full - .12)); if (s > full - .11) q += [.026, .03, .02, -.03][clamp(Math.round((s - full + .1) / .04), 0, 3)]; } else if (s > full - .055) q *= s > full - .01 ? .97 : 1.05;
      return [q + f, dusty(shade(o.cuff && s > full - .07 ? o.cuff : top, clamp(1 + f * 9, .68, 1.12)), 2.6)];
    }, { rows, radial: lod ? 5 : 12, ref: inn, win: mix(.13, .2, bent), material: o.print ?? cloth(lod), cap: [1, lod ? 0 : 1] });
    if (cut < 1) tube(g, [h.el.clone().lerp(h.w, cut - .12), h.w.clone().addScaledVector(h.d, .02)], (s, a, L) => mix(.115, .072, step(s, L * .1, L)) * bd, { rows: lod ? 1 : 5, radial: lod ? 5 : 10, color: o.skin, ref: inn, cap: [0, 0] });
    hand(g, h, o.skin, b, lod);
  });

  // shalwar / trousers, feet
  const boots = suit?.boots; J.legs.forEach(l => {
    const L = l.hip.distanceTo(l.knee) + l.knee.distanceTo(l.ankle), kn = b.thigh, ref = l.knee.clone().sub(l.hip.clone().lerp(l.ankle, .5)), bent = clamp(ref.length() / .55); if (ref.length() < .04) ref.copy(V(0, 0, -1).applyQuaternion(l.q)); ref.normalize();
    const R = suit ? [[0, .33], [.4, .31], [kn, .225], [L - .72, .208], [L - .64, .2], [L - .57, .145], [L, .145]] : [[0, .35], [.4, .34], [kn, .285], [L - .6, .27], [L - .22, .235], [L - .08, .185], [L, .175]], endL = L - (boots ? .5 : -.05), ph = r() * 6, stop = l.ankle.clone().add(V(0, boots ? 0 : -.06, 0).applyQuaternion(l.q));
    const rows = lod ? [.3, kn, endL - .25, endL] : [...(suit ? [.1, .4] : [.38]), .8, 1.15, 1.32, 1.42, 1.54, 1.72, 1.95, 2.12, 2.26, 2.38, 2.48, 2.56, 2.64].filter(s => s < endL - (boots ? .25 : .06)).concat(boots ? [endL - .22, endL - .14, endL - .08] : [], endL - .055, endL);
    tube(g, [l.hip, l.knee, stop], (s, a) => {
      const e = s - kn, back = .5 - .5 * cos(a), k = suit ? .4 : 1; let f = bent * .035 * bump(e, .22) * back * sin(e * 36 + a * 1.5) + .03 * k * w3(a, s * 3) * step(s, .3, 1.3) + .028 * k * step(s, L - .85, L - .25) * sin((s - L) * 27 + 1.4 * cos(a + ph)) + (suit ? .02 * max(0, cos(a)) ** 12 : .03 * step(s, kn, L - .3) * back), q = table(R, s, 1) * mix(1, b.build, .7) * (suit ? 1 : mix(.84, 1, step(s, len - .4, len + .12)) * mix(.55, 1, step(s, .35, .95)));
      if (!suit && s > endL - .06) { f *= .4; q *= s > endL - .01 ? .94 : 1.05; }
      return [q + f, dusty(shade(low, clamp(1 + f * 7, .66, 1.12) * (s < 1 && !suit ? .8 : 1)), l.knee.y * (1 - s / L))];
    }, { rows, radial: lod ? 6 : 14, ref, win: .16, material: cloth(lod), cap: [0, lod ? 0 : 1] });
    if (!boots && !lod) tube(g, [l.knee.clone().lerp(l.ankle, .8), l.ankle.clone().add(V(0, -.14, .02).applyQuaternion(l.q))], () => .092, { rows: 2, radial: 8, color: shade(o.skin, .85), cap: [0, 0] });
    if (boots) tube(g, [l.knee.clone().lerp(l.ankle, .52), l.ankle.clone().add(V(0, -.12, 0).applyQuaternion(l.q))], (s, a, n) => [mix(.19, .135, step(s, 0, n)) + (s < .06 ? .012 : 0) + .008 * sin(s * 40) * step(s, n * .5, n), shade(o.leather, 1 + .2 * cos(a))], { rows: lod ? 1 : 8, radial: lod ? 5 : 12, ref, cap: [0, 0] });
    foot(g, l, { ...o, shoe: boots ? 'boot' : o.shoe }, b, lod);
  });

  return Object.assign(F, head(g, J, b, o, lod));
}

// ── things worn; F is what person() returns ──────────────────────────────
// sleeveless waistcoat over the kameez, open in a V at the neck
export function waistcoat(F, c) {
  const { g, at, fold, lod, J } = F, nu = lod ? 3 : 8, ys = lod ? [1.72, 1.3, .7, .05] : [1.74, 1.66, 1.54, 1.4, 1.2, .95, .7, .45, .2, 0, 0];
  [0, 1].forEach(p => [1, -1].forEach(s => grid(g, nu, ys.length - 1, (i, j) => { const y = ys[j], hole = .72 * step(y, 1.05, 1.38) * step(y, 1.78, 1.6), v = p ? 0 : .05 + .5 * step(y, 1.05, 1.75), t = i / nu, a = s * (p ? mix(PI / 2 + hole * .7, PI, t) : mix(PI / 2 - hole, v, t)), end = !lod && (j === ys.length - 1 || (i === 0 && hole > .02) || (i === nu && !p)); return [at(y, a, end ? .012 : .05 + fold(y, a) * .5), shade(c, end ? .7 : 1 + fold(y, a) * 6), a * .5, y * .8]; }, { from: J.ribs, material: cloth(lod) })));
  if (!lod) [1.0, .75, .5, .25].forEach(y => grid(g, 6, 1, (i, j) => { const q = i / 3 * PI; return [at(y + sin(q) * .022 * j, .02 + cos(q) * .05 * j, .07), 0x2a2622]; }, { from: J.ribs }));
}
// a wrapped cloth: turban (pagri), or the lower, looser parna of a labourer
export function turban(F, c, { size = 1, tail = 1, low = 0 } = {}) {
  const { g, S, W, J, lod, r } = F, nu = lod ? 7 : 24, nv = lod ? 4 : 13, ph = r() * 6, n = low ? 3 : 4, T = [[0, -.01, 0], [.12, .06, .02], [.35, .115, .1], [.6, .09, .2], [.8, -.01, .27], [.92, -.12, .285], [1, -.29, .28]], near = a => a > PI ? a - 2 * PI : a;
  grid(g, nu, nv, (i, j) => {
    const a = (i % nu) / nu * 2 * PI, v = j / nv, base = mix(-.03, .15, .5 + .5 * cos(a)) + .02 * sin(a + 1), w = v * n + .55 * sin(a) + .12 * sin(a * 2 + ph), t = w - Math.floor(w), ridge = v < .9 ? .024 * (sin(t * PI) ** .6) * step(v, 0, .12) : 0, p = S(near(a), .1), m = Math.hypot(p.x, p.z), q = v === 1 ? 0 : max(0, m + table(T, v, 1) * size + ridge);
    return [W(V(p.x / m * q, mix(base, .47 + .06 * size, table(T, v, 2) / .285), p.z / m * q)), shade(c, lod ? 1 - .15 * (j % 2) : .66 + .42 * sin(t * PI) ** .5), v * .6, i / nu * 1.6];
  }, { from: J.head, material: cloth(lod) });
  if (tail && !lod) { const w = wave(r, [3, 5]); grid(g, 6, 9, (i, j) => { const v = j / 9, x = i / 6 - .5, h = W(V(tail * .06, .0, .3)), sh = J.neck.clone().addScaledVector(V(0, 0, 1).applyQuaternion(J.qc), .34 + .12 * v), k = step(v, .0, .45); return [V(mix(h.x, sh.x + tail * .16, k) + x * mix(.12, .34, v), h.y - v * .95, mix(h.z, sh.z, k) + .03 * w(x * 5, v)), shade(c, .9 + .25 * w(x * 5, v))]; }, { from: J.head }); }
}
export function prayerCap(F, c) {
  const { g, S, W, J, lod } = F, nu = lod ? 8 : 22, ys = lod ? [0, .7, 1] : [0, .06, .12, .3, .5, .7, .8, .88, 1];
  grid(g, nu, ys.length - 1, (i, j) => { const a = (i % nu) / nu * 2 * PI, v = ys[j], b = mix(.02, .13, .5 + .5 * cos(a)), p = S(a > PI ? a - 2 * PI : a, .12, .034), k = v === 1 ? 0 : v > .75 ? mix(.86, .5, (v - .8) / .08 * .5) : 1; return [W(V(p.x * k, b + (.37 - b) * min(1, v / .8) + (v > .8 ? .02 : 0), p.z * k)), shade(c, v < .1 ? .7 : v < .2 ? .88 : 1 - .06 * (i % 2))]; }, { from: J.head });
}
// a cloth round the neck with its two ends on the chest
export function scarf(F, c) {
  const { g, at, J, lod, r } = F, w = wave(r, [3, 5]), nu = lod ? 7 : 20, nv = lod ? 3 : 7;
  grid(g, nu, nv, (i, j) => { const a = (i % nu) / nu * 2 * PI, b = (j % nv) / nv * 2 * PI, P = at(1.72 - .1 * cos(a), a), n = P.clone().sub(J.neck).setY(0).normalize(), R = .062 + .02 * w(a * 2, b); return [P.addScaledVector(n, R * cos(b) - .03).add(V(0, R * 1.5 * sin(b) + .05, 0).applyQuaternion(J.qc)), shade(c, .82 + .25 * sin(b + 1) + .12 * w(a * 3, b))]; });
  if (!lod) [1, -1].forEach(s => grid(g, 5, 8, (i, j) => { const v = j / 8, x = i / 5 - .5, y = mix(1.64, s > 0 ? .72 : .95, v), a = s * (.42 + .1 * v) + x * mix(.3, .62, v), f = w(x * 6, v * 2); return [at(y, a, .045 + .022 * f), shade(c, v > .88 ? .6 : .92 + .3 * f)]; }, { from: J.ribs }));
}
