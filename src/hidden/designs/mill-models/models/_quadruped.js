// Shared animal builder. A body is a set of `chain`s (tapered limbs) melted into one smooth field; `skin` turns that field
// into one closed-looking mesh, so shoulders, haunches and jaws flow into each other. Horns, ears, hooves, hair are added as parts.
import * as THREE from 'three';
import { mat, matte, loft, finish, canvasTex, normalTex } from './kit.js';

export const V3 = (...a) => new THREE.Vector3(...a);
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgb = hex => new THREE.Color(hex).toArray();                 // linear rgb, for mixing
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const flipX = rows => rows.map(r => [-r[0], ...r.slice(1)]);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// smooth value noise, −1…1
export function noise(x, y, z, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const h = (i, j, k) => { let n = Math.imul(X + i, 374761393) ^ Math.imul(Y + j, 668265263) ^ Math.imul(Z + k, 2147483647) ^ Math.imul(s + 11, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

// rows: [x, y, z, halfWidth (along side), halfHeight, capLength?]. One row = an ellipsoid. k = how softly it melts into the rest.
// tone(t) → [dark, pink], blended over the hide for the coat to use. cut: carve instead of add.
export function chain(rows, { side = [1, 0, 0], k = 0.2, sub = 3, tone = () => [0, 0], cut = false, M } = {}) {
  let pts = rows.map(r => V3(r[0], r[1], r[2])), S = V3(...side); const big = M ? M.getMaxScaleOnAxis() : 1; if (big !== 1) rows = rows.map(r => r.map((q, i) => i > 2 ? q * big : q)); const at = (t, j) => {
    const n = rows.length - 1; if (!n) return rows[0][j] ?? Math.min(rows[0][3], rows[0][4]);
    const f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, g = q => { const r = rows[clamp(q, 0, n)]; return r[j] ?? Math.min(r[3], r[4]); }, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    return Math.max(0.004, 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3));
  };
  if (M) { pts = pts.map(p => p.applyMatrix4(M)); S.transformDirection(M); }
  const one = pts.length === 1, n = one ? 1 : (pts.length - 1) * sub, curve = one ? null : new THREE.CatmullRomCurve3(pts, false, 'centripetal'), fwd = V3(0, 0, -1); if (M) fwd.transformDirection(M);
  const seg = [], box = new THREE.Box3();
  for (let i = 0; i < n; i++) {
    const a = one ? pts[0] : curve.getPoint(i / n), b = one ? pts[0] : curve.getPoint((i + 1) / n), d = b.clone().sub(a), T = one ? fwd : d.clone().normalize();
    const X = S.clone().addScaledVector(T, -S.dot(T)).normalize(), Y = V3().crossVectors(T, X), q = j => [at(i / n, j), at((i + 1) / n, j)], [w0, w1] = q(3), [h0, h1] = q(4), [c0, c1] = q(5), R = Math.max(w0, w1, h0, h1, c0, c1);
    seg.push([...a, ...d, one ? 0 : 1 / d.lengthSq(), ...X, ...Y, ...T, w0, w1, h0, h1, c0, c1]);
    box.expandByPoint(a.clone().addScalar(R)).expandByPoint(a.clone().addScalar(-R)).expandByPoint(b.clone().addScalar(R)).expandByPoint(b.clone().addScalar(-R));
  }
  return { k, tone, cut, box, seg };
}

// a segment is this many numbers in a row: start, length, 1 / length², three axes, the half sizes at both ends, its place along the chain and its share of it
const S = 24;
let along = 0;                                                             // where on the chain the last dist() was
// distance from a point to the nearest of the segments on[from … to] (places in D)
function dist(D, on, from, to, x, y, z) {
  let best = 1e9;
  for (let q = from; q < to; q++) {
    const o = on[q], px = x - D[o], py = y - D[o + 1], pz = z - D[o + 2], t0 = (px * D[o + 3] + py * D[o + 4] + pz * D[o + 5]) * D[o + 6], t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0;
    const qx = px - t * D[o + 3], qy = py - t * D[o + 4], qz = pz - t * D[o + 5], w = D[o + 16] + (D[o + 17] - D[o + 16]) * t, h = D[o + 18] + (D[o + 19] - D[o + 18]) * t, l = D[o + 20] + (D[o + 21] - D[o + 20]) * t;
    const a = (qx * D[o + 7] + qy * D[o + 8] + qz * D[o + 9]) / w, b = (qx * D[o + 10] + qy * D[o + 11] + qz * D[o + 12]) / h, e = (qx * D[o + 13] + qy * D[o + 14] + qz * D[o + 15]) / l;
    const k0 = Math.sqrt(a * a + b * b + e * e), aw = a / w, bh = b / h, el = e / l, k1 = Math.sqrt(aw * aw + bh * bh + el * el), d = k1 < 1e-6 ? -Math.min(w, h, l) : k0 * (k0 - 1) / k1;
    if (d < best) { best = d; along = D[o + 22] + t * D[o + 23]; }
  }
  return best;
}

// The melted body as a function of a point. f.near(x, y, z, r, list?) makes a short list of the segments that count within r of a point; f, f.tone and
// f.near take such a list as their last argument and then look at nothing else, which is what makes a skin quick to build.
export function field(chains, { ground = false, sharp = 22 } = {}) {
  const adds = chains.filter(c => !c.cut), all = [...adds, ...chains.filter(c => c.cut)], D = new Float64Array(all.reduce((n, c) => n + c.seg.length, 0) * S), soft = Math.max(...all.map(c => c.k)) * 1.5;
  const whole = { c: all, end: [], on: [] }; let o = 0; for (const c of all) { const n = c.seg.length; c.seg.forEach((s, i) => { D.set(s, o); D[o + 22] = i / n; D[o + 23] = 1 / n; whole.on.push(o); o += S; }); whole.end.push(whole.on.length); }
  const far2 = ({ box: { min: a, max: b } }, x, y, z) => { const u = x < a.x ? a.x - x : x > b.x ? x - b.x : 0, v = y < a.y ? a.y - y : y > b.y ? y - b.y : 0, w = z < a.z ? a.z - z : z > b.z ? z - b.z : 0; return u * u + v * v + w * w; };   // squared distance to a chain's box
  const f = (x, y, z, { c: C, end, on } = whole) => {
    let d = 1e3, from = 0;
    for (let i = 0; i < C.length; i++) {
      const c = C[i], to = end[i], reach = c.cut ? c.k - d : d + c.k;
      if (reach > 0 && far2(c, x, y, z) < reach * reach) d = c.cut ? -smin(-d, dist(D, on, from, to, x, y, z), c.k) : smin(d, dist(D, on, from, to, x, y, z), c.k);
      from = to;
    }
    return ground ? -smin(-d, y, 0.12) : d;
  };
  const got = new Float64Array(whole.on.length), low = new Float64Array(all.length);
  f.near = (x, y, z, r, { c: C, end, on } = whole) => {
    const out = { c: [], end: [], on: [] }; let d = 1e3, from = 0; r *= 2.5;
    for (let i = 0; i < C.length; i++) { let m = 1e9; for (; from < end[i]; from++) m = Math.min(m, got[from] = dist(D, on, from, from + 1, x, y, z)); low[i] = m; d = C[i].cut ? -smin(-d, m, C[i].k) : smin(d, m, C[i].k); }
    from = 0;
    for (let i = 0; i < C.length; i++) { if (low[i] < (C[i].cut ? -d : d) + soft + r) { for (let q = from; q < end[i]; q++) if (got[q] < low[i] + r) out.on.push(on[q]); out.c.push(C[i]); out.end.push(out.on.length); } from = end[i]; }
    return out;
  };
  f.box = adds.reduce((b, c) => b.union(c.box), new THREE.Box3());
  f.tone = (x, y, z, { c: C, end, on } = whole) => { let s = 0, a = 0, b = 0, from = 0; for (let i = 0; i < C.length; i++) { const c = C[i]; if (!c.cut && far2(c, x, y, z) < 0.25) { const w = Math.exp(-Math.max(-0.02, dist(D, on, from, end[i], x, y, z)) * sharp), t = c.tone(along); s += w; a += w * t[0]; b += w * t[1]; } from = end[i]; } return s ? [a / s, b / s] : [0, 0]; };
  return f;
}

// zones: [{ h: cell size, has(x, y, z, grow) , M?, min?, max? }, …], finest first, the last one takes the rest. Neighbours overlap by a cell on the
// same surface with the same normals, so the change of density does not show.
export function skin(f, zones) {
  const P = [], idx = [], near = [], v = V3(), g = V3();
  const grad = (x, y, z, l, e = 0.012) => g.set(f(x + e, y, z, l) - f(x - e, y, z, l), f(x, y + e, z, l) - f(x, y - e, z, l), f(x, y, z + e, l) - f(x, y, z - e, l)).divideScalar(2 * e);
  zones.forEach((zone, zi) => {
    const { h, M = new THREE.Matrix4() } = zone, lo = zone.min ? V3(...zone.min) : f.box.min.clone().subScalar(h * 1.5), hi = zone.max ? V3(...zone.max) : f.box.max.clone().addScalar(h * 1.5);
    const [nx, ny, nz] = hi.clone().sub(lo).divideScalar(h).toArray().map(q => Math.ceil(q) + 1), G = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i, W = (i, j, k) => v.set(lo.x + i * h, lo.y + j * h, lo.z + k * h).applyMatrix4(M);
    const mine = (x, y, z, r = 0) => { for (let q = 0; q < zi; q++) if (zones[q].has(x, y, z, -h * 0.8 - r)) return false; return !zone.has || zone.has(x, y, z, h * 0.8 + r); };
    const lists = new Map(), away = new Set(), block = (i, j, k) => id(i >> 2, j >> 2, k >> 2);
    for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) {               // blocks far from the surface are skipped
      W(i + 1.5, j + 1.5, k + 1.5); if (!mine(v.x, v.y, v.z, h * 7)) { away.add(block(i, j, k)); continue; }                      // and blocks the zone has no part in
      const c = f(v.x, v.y, v.z), far = Math.abs(c) > h * 5, l = far ? undefined : f.near(v.x, v.y, v.z, h * 2.6); lists.set(block(i, j, k), l);
      const fill = (i, j, k, n, c) => { for (let q = k; q < Math.min(nz, k + n); q++) for (let b = j; b < Math.min(ny, j + n); b++) for (let a = i; a < Math.min(nx, i + n); a++) G[id(a, b, q)] = c ?? (W(a, b, q), f(v.x, v.y, v.z, l)); };
      if (far) fill(i, j, k, 4, c); else for (let q = 0; q < 8; q++) { const a = i + (q & 1) * 2, b = j + (q & 2), e = k + (q >> 2) * 2; W(a + 0.5, b + 0.5, e + 0.5); const c = f(v.x, v.y, v.z, l); fill(a, b, e, 2, Math.abs(c) > h * 2.8 ? c : undefined); }   // then the same in eighths
    }
    const cell = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const vert = (i, j, k) => {
      if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return -1; const q = id(i, j, k); if (cell[q] >= 0) return cell[q];
      let n = 0, x = 0, y = 0, z = 0; const c = o => G[id(i + (o & 1), j + (o >> 1 & 1), k + (o >> 2))];
      for (const [a, b] of E) { const A = c(a), B = c(b); if ((A < 0) === (B < 0)) continue; const t = A / (A - B); n++; x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); }
      W(i + x / n, j + y / n, k + z / n); const p = v.clone(), l = f.near(p.x, p.y, p.z, h * 0.6 + 0.012, lists.get(block(i, j, k)));
      for (let r = 0; r < 3; r++) { const d = f(p.x, p.y, p.z, l); if (Math.abs(d) < 2e-4) break; grad(p.x, p.y, p.z, l); p.addScaledVector(g, -clamp(d / Math.max(0.2, g.lengthSq()), -h * 0.6, h * 0.6)); }
      P.push(p.x, p.y, p.z); near.push(l); return cell[q] = P.length / 3 - 1;
    };
    const step = [1, nx, nx * ny], AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], D = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2;
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let ax = 0, q = id(i, j, k), s = G[q] < 0; ax < 3; ax++) {
      if (s === G[q + step[ax]] < 0 || away.has(block(i, j, k))) continue; const e = AX[ax];
      W(i + e[0] / 2, j + e[1] / 2, k + e[2] / 2); if (!mine(v.x, v.y, v.z)) continue;
      const o = [[-1, -1], [0, -1], [0, 0], [-1, 0]].map(([a, b]) => ax === 0 ? vert(i, j + a, k + b) : ax === 1 ? vert(i + b, j, k + a) : vert(i + a, j + b, k)); if (o.includes(-1)) continue; if (!s) o.reverse();
      const [a, b, c, d] = o; D(a, c) < D(b, d) ? idx.push(a, b, c, a, c, d) : idx.push(a, b, d, b, c, d);
    }
  });
  // the normals and tones are made when asked for: thin() has no use for them
  let N, K; const more = () => { if (N) return; N = []; K = []; near.forEach((l, i) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; grad(x, y, z, l).normalize(); N.push(g.x, g.y, g.z); K.push(...f.tone(x, y, z, l)); }); near.length = 0; };
  return { P, idx, get N() { more(); return N; }, get K() { more(); return K; } };
}

// far version: merge the shortest / flattest edges until `target` triangles are left, `even` keeps the triangles alike in size, which the coat patches need
export function thin({ P, idx }, target, f, even = 4e-4) {
  const n = P.length / 3, Q = new Float64Array(n * 10); let T = []; for (let i = 0; i < idx.length; i += 3) T.push([idx[i], idx[i + 1], idx[i + 2]]);
  const pt = i => V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), nrm = (a, b, c) => b.clone().sub(a).cross(c.clone().sub(a));
  for (const t of T) { const [a, b, c] = t.map(pt), m = nrm(a, b, c), A = m.length(); if (A < 1e-9) continue; m.divideScalar(A); const d = -m.dot(a), q = [m.x, m.y, m.z, d]; for (const i of t) { let o = i * 10; for (let r = 0; r < 4; r++) for (let s = r; s < 4; s++) Q[o++] += q[r] * q[s] * A; } }
  // how far off the old faces the point x, y, z is when a and b become one there
  const cost = (a, b, x, y, z) => { a *= 10; b *= 10; const q = i => Q[a + i] + Q[b + i]; return q(0) * x * x + q(1) * x * y * 2 + q(2) * x * z * 2 + q(3) * x * 2 + q(4) * y * y + q(5) * y * z * 2 + q(6) * y * 2 + q(7) * z * z + q(8) * z * 2 + q(9); };
  const edge = (a, b) => {
    const x = P[a * 3], y = P[a * 3 + 1], z = P[a * 3 + 2], u = P[b * 3], v = P[b * 3 + 1], w = P[b * 3 + 2], ca = cost(a, b, x, y, z), cb = cost(a, b, u, v, w), cm = cost(a, b, (x + u) / 2, (y + v) / 2, (z + w) / 2);
    return { c: Math.min(ca, cb, cm) + ((x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2) * even, a, b, at: ca <= cb && ca <= cm ? 0 : cb <= cm ? 1 : 0.5 };
  };
  for (let pass = 0; pass < 60 && T.length > target; pass++) {
    const near = [], L = []; T.forEach((t, ti) => { for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; (near[a] ??= []).push(ti); if (a < b) L.push(edge(a, b)); } });
    const top = L.reduce((m, e) => Math.max(m, e.c), 1e-9), order = new Float64Array(L.length); for (let i = 0; i < L.length; i++) order[i] = Math.floor(Math.max(0, L[i].c) / top * 2 ** 36) * L.length + i; order.sort();   // cost and place in one number: sorted without calling back
    const used = new Set(), dead = new Set(), seen = new Set(); let left = T.length; const most = Math.max(4, L.length * 0.12); let done = 0;
    for (const o of order) {
      const { a, b, at } = L[o % L.length]; if (left <= target || done >= most) break; if (used.has(a) || used.has(b)) continue;
      const ta = near[a], tb = near[b], both = ta.filter(t => tb.includes(t)); if (both.length !== 2) continue;
      let common = 0; for (const t of tb) for (const q of T[t]) if (!seen.has(q)) { seen.add(q); if (ta.some(t => T[t].includes(q))) common++; } seen.clear(); if (common !== 4) continue; const p = pt(a).lerp(pt(b), at);
      const bad = [...ta, ...tb].some(t => { if (both.includes(t)) return false; const o = T[t].map(pt), m = T[t].map((q, i) => q === a || q === b ? p : o[i]), u = nrm(...o), w = nrm(...m); return u.dot(w) < 0.25 * u.length() * w.length() || w.length() < 1e-7; }); if (bad) continue;
      for (const t of [...ta, ...tb]) for (const q of T[t]) used.add(q);
      P[a * 3] = p.x; P[a * 3 + 1] = p.y; P[a * 3 + 2] = p.z; for (let o = 0; o < 10; o++) Q[a * 10 + o] += Q[b * 10 + o];
      for (const t of tb) T[t] = T[t].map(q => q === b ? a : q); both.forEach(t => dead.add(t)); left -= 2; done++;
    }
    if (!done) break; T = T.filter((_, i) => !dead.has(i));
  }
  const map = new Map(), out = { P: [], N: [], K: [], idx: [] }, g = V3(), e = 0.03;
  for (const t of T) for (const i of t) { if (!map.has(i)) { const p = pt(i); map.set(i, map.size); g.set(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize(); out.P.push(...p); out.N.push(...g); out.K.push(...f.tone(p.x, p.y, p.z)); } out.idx.push(map.get(i)); }
  return out;
}

// hide → geometry. coat({ p, n, dark, pink }, side) gives [r, g, b]; patch(p) splits the triangles along its zero line, so patches get clean edges.
export function dress({ P, N, K, idx }, coat, patch) {
  const pos = [], nor = [], col = [], uv = [], get = i => ({ p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n: [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], dark: K[i * 2], pink: K[i * 2 + 1] });
  const all = Array.from({ length: P.length / 3 }, (_, i) => { const v = get(i); v.f = patch ? patch(v.p) || 1e-6 : 1; return v; });
  const cutAt = (a, b) => { const t = a.f / (a.f - b.f); return { p: mix(a.p, b.p, t), n: mix(a.n, b.n, t), dark: lerp(a.dark, b.dark, t), pink: lerp(a.pink, b.pink, t), f: 0 }; };
  const tri = (a, b, c, s) => { const m = k => Math.abs(a.n[k] + b.n[k] + c.n[k]), up = m(1) > 2.1, end = m(2) > 1.95, leg = a.dark > 0.02 && !up; for (const v of [a, b, c]) { pos.push(...v.p); nor.push(...v.n); col.push(...coat(v, s)); const [x, y, z] = v.p; uv.push(...(up ? [z, x] : end ? [y, x] : leg ? [y, z] : [z, y])); } };
  for (let i = 0; i < idx.length; i += 3) {
    let q = [all[idx[i]], all[idx[i + 1]], all[idx[i + 2]]]; const s = q.map(v => v.f > 0);
    if (s[0] === s[1] && s[1] === s[2]) { tri(...q, s[0]); continue; }
    const o = s[0] === s[1] ? 2 : s[0] === s[2] ? 1 : 0; q = [q[o], q[(o + 1) % 3], q[(o + 2) % 3]]; const [a, b, c] = q, x = cutAt(a, b), y = cutAt(a, c), S = s[o];
    tri(a, x, y, S); tri(x, b, c, !S); tri(x, c, y, !S);
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g;
}

// a thin two-sided blade along a line: ears, feathers, combs. rows: [x, y, z, halfWidth]; face = the way the front looks; cup bends the edges that way.
// color(u 0…1 along, v −1…1 across, front) → [r, g, b]
export function blade(rows, { face = [0, 0, 1], cup = 0.3, thick = 0.02, steps = 8, cols = 6, color }) {
  const C = new THREE.CatmullRomCurve3(rows.map(r => V3(...r.slice(0, 3))), false, 'centripetal'), n = rows.length - 1, F0 = V3(...face), pos = [], col = [], uv = [], idx = [], R = cols + 1;
  const wid = u => { const f = u * n, i = Math.min(n - 1, Math.floor(f)), t = f - i; return lerp(rows[i][3], rows[i + 1][3], t * t * (3 - 2 * t) * 0.5 + t * 0.5); };
  for (const front of [1, 0]) { const o = pos.length / 3;
    for (let i = 0; i <= steps; i++) { const u = i / steps, c = C.getPoint(u), T = C.getTangent(u), F = F0.clone().addScaledVector(T, -F0.dot(T)).normalize(), S = V3().crossVectors(T, F), w = wid(u), k = typeof cup === 'function' ? cup(u) : cup;
      for (let j = 0; j <= cols; j++) { const v = j / cols * 2 - 1, p = c.clone().addScaledVector(S, v * w).addScaledVector(F, k * w * v * v + (front ? 0.5 : -0.5) * thick * (1 - v * v)); pos.push(...p); col.push(...color(u, v, !!front)); uv.push(u * 0.9, j / cols * 0.3); } }
    for (let i = 0; i < steps; i++) for (let j = 0; j < cols; j++) { const a = o + i * R + j, b = a + 1, c = a + R, d = c + 1; front ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// round tube along rows [x, y, z, r], coloured by position along it: horns, tails, hair, toes
export function tube(rows, { steps = 10, radial = 7, side = [1, 0, 0], color, ring = 0, rings = 0 }) {
  const secs = rows.map(r => ({ p: r.slice(0, 3), r: [r[3], r[4] ?? r[3]] })), g = loft(secs, { steps, radial, side }), uv = g.attributes.uv, p = g.attributes.position, c = new Float32Array(p.count * 3);
  if (rings) { const C = new THREE.CatmullRomCurve3(secs.map(s => V3(...s.p)), false, 'centripetal'), v = V3(); for (let i = 0; i < p.count; i++) { const t = uv.getY(i), m = C.getPoint(t); v.fromBufferAttribute(p, i).sub(m).multiplyScalar(1 + ring * Math.sin(t * rings * Math.PI * 2) * (1 - t)).add(m); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
  for (let i = 0; i < p.count; i++) c.set(color(uv.getY(i), uv.getX(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

export const put = (group, geo, m = matte()) => { const o = new THREE.Mesh(geo, m); group.add(o); return o; };
// the hide: vertex colours over fine hair, so it holds up close by. uv runs in feet.
export function hide(name = 'animalHide', roughness = 0.74) {
  const hair = canvasTex('animalHair', 256, (g, n, r) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const x = r() * n, y = r() * n, l = 7 + r() * 13, a = (r() - 0.5) * 0.7, w = r() > 0.5; g.strokeStyle = w ? `rgba(255,255,255,${0.12 + r() * 0.3})` : `rgba(70,60,55,${0.03 + r() * 0.09})`; g.lineWidth = 0.7 + r() * 0.8; for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } } }, { repeat: [0.8, 0.8] });
  return mat(name, { vertexColors: true, roughness, map: hair, normalMap: normalTex('animalHairN', hair, 1.1) });
}
export const gloss = () => mat('animalEye', { vertexColors: true, roughness: 0.3 });

// cloven hoof standing on y = 0 under [x, z], toes toward −z turned by `turn`; s = half length
export function hoof(group, [x, z], s, color, { turn = 0, lod = 0, y = 0, tilt = 0 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(tilt, turn, 0, 'YXZ'); group.add(g);
  const claw = (cx, w) => put(g, tube([[cx * 0.9, s * 1.5, s * 0.2, w * 0.9, s * 0.62], [cx, s * 0.8, 0.02, w, s * 0.8], [cx * 1.06, 0.03, -s * 0.12, w * 1.08, s], [cx * 1.06, 0, -s * 0.12, w * 1.06, s]], { steps: lod ? 1 : 3, radial: lod ? 5 : 7, color: t => mix(color[1], color[0], ss(0, 0.4, t)) }));
  if (lod) return claw(0, s * 0.85); claw(-s * 0.44, s * 0.41); claw(s * 0.44, s * 0.41);
}

// where the skin is, going in from the side at head height y, z: eyes and horns are seated on it
export function sideOf(f, M, y, z, s = 1) { const v = V3(); let x = 0.9; for (let i = 0; i < 40; i++) { v.set(s * x, y, z).applyMatrix4(M); const d = f(v.x, v.y, v.z); if (d < 0.002) break; x -= d * 0.6; } return x; }
// eyeball under two lids, seated at head position [x, y, z] (sign of x = side); r = ball radius
export function eye(group, [x, y, z], r, { lod = 0, iris = '#2a1608', lid = '#1c120c', open = 1, white = '#150d0a', slit } = {}) {
  const s = Math.sign(x), ink = rgb('#050403'), I = rgb(iris), W = rgb(white), L = rgb(lid), g = lod ? new THREE.OctahedronGeometry(r) : new THREE.SphereGeometry(r, 12, 9), p = g.attributes.position, c = new Float32Array(p.count * 3), d = V3(s, 0.05, -0.25).normalize(), v = V3();
  for (let i = 0; i < p.count; i++) { const a = v.fromBufferAttribute(p, i).normalize().dot(d); c.set(!slit && a > 0.86 ? ink : a > (slit ? 0.2 : 0.5) ? I : W, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const o = frameGroup(group, new THREE.Matrix4().setPosition(x - s * r * (lod ? 0.75 : 0.45), y, z)); put(o, g, lod ? matte() : gloss());
  if (slit && !lod) { const b = new THREE.OctahedronGeometry(1, 1); b.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.attributes.position.count * 3).map((_, i) => ink[i % 3]), 3)); const m = put(o, b, gloss()), X = d.clone().addScaledVector(slit, -d.dot(slit)).normalize(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, slit, V3().crossVectors(X, slit))); m.position.copy(X).multiplyScalar(r * 0.8); m.scale.set(r * 0.24, r * 0.2, r * 0.46); }   // level bar pupil
  if (!lod) for (const [up, size] of [[1, 0.34 / open], [-1, 0.27]]) { const c2 = new THREE.SphereGeometry(r * 1.16, 12, 4, 0, Math.PI * 2, 0, Math.PI * size); c2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c2.attributes.position.count * 3).map((_, i) => L[i % 3]), 3)); const m = put(o, c2); m.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(-s * 0.12, up, up > 0 ? 0.3 : 0.05).normalize()); m.scale.set(1, 1, 1.25); }
}

// far version: heads and lower legs are plain tubes in the same coat, because merging edges would wear them down to spikes
export const upper = (rows, lod) => lod ? rows.slice(0, 5) : rows;
export function solid(rows, { steps = 4, radial = 6, cap = true, M, dark = () => 0 } = {}) {
  const g = loft(rows.map(r => ({ p: r.slice(0, 3), r: [r[3], r[4]] })), { steps, radial, cap }); if (M) g.applyMatrix4(M); const uv = g.attributes.uv.array, K = []; for (let i = 0; i < uv.length; i += 2) K.push(dark(uv[i + 1]), 0);
  return { P: g.attributes.position.array, N: g.attributes.normal.array, K, idx: g.index.array };
}
export const shanks = legs => legs.map(r => solid([[...r[2].slice(0, 3), r[2][3] * .75, r[2][4] * .75], r[4], r[6], r[8]], { steps: 3, radial: 4, cap: false, dark: t => lerp(0.3, 1, t) }));
// loose hair hanging from `at` toward at + tip: tail switch, beard
export function tuft(group, at, tip, { n = 7, spread = .07, r = .062, lod = 0, color, floor = true }) {
  for (let i = 0; i < (lod ? 1 : n); i++) { const a = i / Math.max(1, n - 1) * Math.PI * 2, o = i ? spread : 0, l = .85 + (i % 3) * .1, cx = Math.cos(a) * o, cz = Math.sin(a) * o, q = (t, m) => [at[0] + tip[0] * t + cx * m, at[1] + tip[1] * t, at[2] + tip[2] * t + cz * m];
    const e = q(l, .8); if (floor) e[1] = Math.max(.03, e[1]); put(group, tube([[...at, r * .5], [...q(.42, 1), lod ? r * 1.6 : r], [...e, r * .1]], { steps: lod ? 2 : 5, radial: lod ? 4 : 5, color })); }
}
// the last step: feet on y = 0, body centred between nose and tail
export function centred(group, id) {
  const o = finish(group, id), b = new THREE.Box3().setFromObject(o), dz = -(b.min.z + b.max.z) / 2; o.children.forEach(m => m.geometry.translate(0, 0, dz)); return o;
}

export function headFrame(at, pitch, yaw = 0, roll = 0, size = 1) { return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-pitch, yaw, roll, 'YXZ')).scale(V3(size, size, size)).setPosition(...at); }
export function frameGroup(group, M) { const g = new THREE.Group(); M.decompose(g.position, g.quaternion, g.scale); group.add(g); return g; }

const kept = new Map();   // the slow part (field → mesh) is kept per shape; the seed only changes the coat and the head turn
export const once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
// a head turn from five steps, so a herd of any size needs at most five shapes per pose
export const turnOf = r => [0.1, -0.22, 0.24, -0.06, 0.38][Math.floor(r * 5) % 5];
// coats go round in seed order, so animals with neighbouring seeds never share one
export const cycle = (n, len) => ((Math.floor(n) % len) + len) % len;
