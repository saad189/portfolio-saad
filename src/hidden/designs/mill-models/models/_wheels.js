// Shared vehicle parts: materials, body-panel surfaces, wheels, lamps, mirrors, dust and the truck-art atlas.
import * as THREE from 'three';
import { mat, matte, canvasTex, paint, part } from './kit.js';

// ---------- materials (max 4 per model, so: matte + gloss + glass + one of metal / art / paddy)
const smudge = () => canvasTex('vehicle-rough', 256, (g, n, R) => {
  g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const x = R() * n, y = R() * n, r = 6 + R() * 34, v = 140 + R() * 115 | 0; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(${v},${v},${v},.35)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } }
}, { data: true });
export const gloss = () => mat('vehicle-paint', { vertexColors: true, roughness: 0.4, metalness: 0.08, roughnessMap: smudge() });
export const metal = () => mat('vehicle-metal', { vertexColors: true, roughness: 0.42, metalness: 0.72, roughnessMap: smudge() });
export const glass = () => mat('vehicle-glass', { color: 0x141c21, roughness: 0.09, metalness: 0.25 });
export const clear = () => mat('vehicle-clear', { color: 0xa9bcc2, roughness: 0.08, transparent: true, opacity: 0.32 });    // open cabs: windscreen you can see through
export const art = () => mat('truck-art', { map: artTex(), roughness: 0.5 });

export const C = { tyre: 0x1b1a19, tread: 0x4b4640, dark: 0x1a1a1b, black: 0x0d0d0e, plastic: 0x232425, steel: 0xb9bdc0, chrome: 0xdfe3e6, iron: 0x4a4b4c, chassis: 0x2b2624, lamp: 0xe6ebec, amber: 0xf08a1c, red: 0xb01218, wood: 0x8a6238, jute: 0xb08d5b };

// ---------- small geometry
export const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// grid through fn(u, v) → [x, y, z]; turned so that it faces away from `about`
export function grid(fn, us, vs, { about = [0, 0, 0], flip = false } = {}) {
  const p = [], uv = [], id = [], m = vs.length;
  us.forEach((u, i) => vs.forEach((v, j) => { p.push(...fn(u, v, i, j)); uv.push(i / (us.length - 1), j / (m - 1)); }));
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; id.push(a, c, b, b, c, d); }
  const P = i => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), A = new THREE.Vector3(...about), e = new THREE.Vector3(), f = new THREE.Vector3(); let s = 0;
  for (let k = 0; k < id.length; k += 3) { const a = P(id[k]); e.subVectors(P(id[k + 1]), a); f.subVectors(P(id[k + 2]), a); s += e.cross(f).dot(a.sub(A)); }
  if ((s < 0) !== flip) for (let k = 0; k < id.length; k += 3) [id[k + 1], id[k + 2]] = [id[k + 2], id[k + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}
function normalAt(S, u, v, about) {
  const h = 1e-3, a = new THREE.Vector3(...S(u + h, v)).sub(new THREE.Vector3(...S(u - h, v))), b = new THREE.Vector3(...S(u, v + h)).sub(new THREE.Vector3(...S(u, v - h))), n = a.cross(b).normalize();
  return n.dot(new THREE.Vector3(...S(u, v)).sub(new THREE.Vector3(...about))) < 0 ? n.negate() : n;
}
// a panel lying on surface S, `off` proud of it, with turned-in edges: lamps, glass, pillars, trims
export function patch(S, us, vs, { off = 0.03, sink = 0.03, about = [0, 0, 0], edge = true } = {}) {
  const U = edge ? [us[0], ...us, us.at(-1)] : us, V = edge ? [vs[0], ...vs, vs.at(-1)] : vs;
  return grid((u, v, i, j) => { const n = normalAt(S, u, v, about), o = edge && (!i || !j || i === U.length - 1 || j === V.length - 1) ? -sink : off, q = S(u, v); return [q[0] + n.x * o, q[1] + n.y * o, q[2] + n.z * o]; }, U, V, { about });
}
// a dark panel gap drawn along [u, v] points of surface S
export function seam(S, path, { w = 0.035, off = 0.008, about = [0, 0, 0] } = {}) {
  const P = path.map(([u, v]) => new THREE.Vector3(...S(u, v))), N = path.map(([u, v]) => normalAt(S, u, v, about));
  return grid((i, k) => { const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]), s = t.cross(N[i]).normalize(); return P[i].clone().addScaledVector(N[i], off).addScaledVector(s, k * w / 2).toArray(); }, P.map((_, i) => i), [-1, 1], { about });
}
export const seg = (a, b, n = 6) => lin(0, 1, n).map(t => [mix(a[0], b[0], t), mix(a[1], b[1], t)]);

// box with bevelled edges that keep flat-looking faces (44 triangles), 12 without a bevel
export function bevelBox(w, h, d, b = 0.04) {
  if (!b) return new THREE.BoxGeometry(w, h, d);
  b = Math.min(b, w / 2.2, h / 2.2, d / 2.2); const H = [w / 2, h / 2, d / 2], p = [], n = [], id = [], at = (s, ax) => ((s[0] + 1) / 2 * 4 + (s[1] + 1) / 2 * 2 + (s[2] + 1) / 2) * 3 + ax;
  const all = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z])));
  all.forEach(s => [0, 1, 2].forEach(ax => { p.push(...H.map((q, k) => s[k] * (k === ax ? q : q - b))); n.push(...[0, 1, 2].map(k => k === ax ? s[k] : 0)); }));
  const V = i => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), tri = (a, b2, c) => { const A = V(a), nn = V(b2).sub(A).cross(V(c).sub(A)); nn.dot(A.clone().add(V(b2)).add(V(c))) < 0 ? id.push(a, c, b2) : id.push(a, b2, c); }, quad = (a, b2, c, e) => { tri(a, b2, c); tri(b2, e, c); };
  for (let ax = 0; ax < 3; ax++) { const [q, r] = [0, 1, 2].filter(k => k !== ax), S = (a, x, y) => { const s = []; s[ax] = a; s[q] = x; s[r] = y; return s; };
    for (const a of [-1, 1]) quad(at(S(a, -1, -1), ax), at(S(a, 1, -1), ax), at(S(a, -1, 1), ax), at(S(a, 1, 1), ax));
    for (const x of [-1, 1]) for (const y of [-1, 1]) quad(at(S(-1, x, y), q), at(S(1, x, y), q), at(S(-1, x, y), r), at(S(1, x, y), r)); }
  all.forEach(s => tri(at(s, 0), at(s, 1), at(s, 2)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(id); return g;
}
export const box = (g, w, h, d, at, color, { m = matte(), rot, b = Math.min(w, h, d) < 0.15 ? 0 : 0.04 } = {}) => part(g, bevelBox(w, h, d, b), m, { at, rot, color });
const Y = new THREE.Vector3(0, 1, 0);
export function rod(g, a, b, r, color, { m = matte(), n = 6, r2 = r, cap = n > 5 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = part(g, new THREE.CylinderGeometry(r2, r, d.length(), n, 1, !cap), m, { color });
  o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(Y, d.normalize()); return o;
}
export const cylX = (g, r, len, at, color, { m = matte(), n = 16, r2 = r } = {}) => rod(g, [at[0] - len / 2, at[1], at[2]], [at[0] + len / 2, at[1], at[2]], r, color, { m, n, r2 });
export const cylZ = (g, r, len, at, color, { m = matte(), n = 16, r2 = r } = {}) => rod(g, [at[0], at[1], at[2] - len / 2], [at[0], at[1], at[2] + len / 2], r, color, { m, n, r2 });
export const pipe = (g, pts, r, color, { m = matte(), n = 6, k = pts.length * 4, closed = false } = {}) => part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'centripetal'), k, r, n, closed), m, { color });
export const ball = (g, r, at, color, { m = matte(), n = 12, scale = 1, half = false } = {}) => part(g, new THREE.SphereGeometry(r, n, half ? n >> 2 || 2 : n >> 1, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI), m, { at, color, scale });
export const lathe = (g, pts, color, { m = matte(), n = 20, at, rot } = {}) => part(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), m, { at, rot, color });

// ---------- body shell: a car-like lower body with rounded ends, crowned bonnet and real wheel arches
// u: −1 nose centre … 0 … 1 … 2 tail centre. S(u, s): whole section, s −1 … 1. P(u, y): the side wall; u < −1 or > 2 crosses to the other side
export function shell({ zf, zr, W, T, ef = 1.3, er = 1.1, nf = 2.8, nr = 3.2, r = 0.35, crown = 0.12, sill = 0.6, wheels = [], side = () => 1, wide = () => 1, leanF = () => 0, leanR = () => 0, flare = 0.05, bed }) {
  const zA = zf + ef, zB = zr - er, rad = typeof r === 'function' ? r : () => r, about = [0, (sill + T((zf + zr) / 2)) / 2, (zf + zr) / 2];
  const plan = u => { if (u >= 0 && u <= 1) return [mix(zA, zB, u), W, 0, 0]; const f = u < 0, th = Math.min(Math.PI / 2, (f ? -u : u - 1) * Math.PI / 2), n = f ? nf : nr, s = Math.sin(th) ** (2 / n); return [f ? zA - ef * s : zB + er * s, W * Math.max(0, Math.cos(th)) ** (2 / n), f ? s * s : 0, f ? 0 : s * s]; };
  const bot = z => { for (const q of wheels) { const d = Math.abs(z - q.z); if (d < q.R) return q.y + Math.sqrt(q.R * q.R - d * d); } return sill; };
  const place = (u, x, y, back = 0) => { const [z, , a, b] = plan(u); let fl = 0; for (const q of wheels) { const d = Math.hypot(z - q.z, y - q.y) - q.R; if (d < 0.6 && d > -0.05) fl += flare * Math.exp(-((d / 0.16) ** 2)); } return [x * side(y) * wide(z) + Math.sign(x) * fl * Math.min(1, Math.abs(x) / W) ** 6, y, z + a * (leanF(y) + back) + b * (leanR(y) - back)]; };
  const P0 = (u, y) => { const sg = u < -1 || u > 2 ? -1 : 1; if (u < -1) u = -2 - u; if (u > 2) u = 4 - u; return place(u, sg * plan(u)[1], y); };
  const S = (u, s, b) => {
    const [z, w] = plan(u), sg = s < 0 ? -1 : 1, a = Math.abs(s), Ry = rad(z), R = Math.min(Ry, w), t = T(z), k = crown * (w / W) ** 2, lo = b ?? bot(z); let x, y;
    if (bed && z > bed.z0 - 1e-4 && z < bed.z1 + 1e-4 && a < 0.35) { const xi = w - bed.rail; if (a < 0.24) { x = xi * a / 0.24; y = bed.y; } else { x = a < 0.3 ? xi : mix(xi, w - R, (a - 0.3) / 0.05); y = a < 0.3 ? mix(bed.y, t - crown, (a - 0.24) / 0.06) : t - crown; } }
    else if (a < 0.35) { x = (w - R) * a / 0.35; y = t - k * (a / 0.35) ** 2; }
    else if (a < 0.6) { const f = (a - 0.35) / 0.25 * Math.PI / 2; x = w - R + R * Math.sin(f); y = t - k - Ry + Ry * Math.cos(f); }
    else { x = w; y = mix(t - k - Ry, lo, (a - 0.6) / 0.4); }
    const q = Math.min(1, Math.max(0, (y - t + k + Ry) / (Ry + 1e-6)));                       // the bonnet and boot edges round over too
    return place(u, sg * x, y, Ry * (1 - Math.sqrt(1 - q * q)));
  };
  const uz = z => (z - zA) / (zB - zA);
  const stations = (hi = true, main = 11) => {
    const end = hi ? [0, 0.12, 0.3, 0.5, 0.7, 0.85, 0.95, 0.985, 1] : [0, 0.33, 0.7, 1], st = end.map(u => [-u]).reverse(), zs = [];   // closer together at the tip, so the nose stays round
    lin(zA, zB, hi ? main : 3).slice(1, -1).forEach(z => { if (!wheels.some(q => Math.abs(z - q.z) < q.R + 0.12)) zs.push([z]); });
    if (bed) zs.push([bed.z0 - 2e-4], [bed.z0], [bed.z1], [bed.z1 + 2e-4]);
    wheels.forEach(q => { zs.push([q.z - q.R - 1e-4, sill]); lin(0, Math.PI, hi ? 11 : 4).forEach(t => zs.push([q.z - Math.cos(t) * q.R * 0.99999])); zs.push([q.z + q.R + 1e-4, sill]); });
    zs.sort((a, b) => a[0] - b[0]).forEach(([z, b]) => st.push([uz(z), b])); st.push(...end.map(u => [1 + u])); return st;
  };
  const geo = (hi = true, main, cols) => {
    const st = stations(hi, main), h = hi && cols ? cols : hi ? [0, ...(bed ? [0.24, 0.3] : [0.18]), 0.35, 0.42, 0.5, 0.6, 0.68, 0.76, 0.84, 0.92, 1] : bed ? [0, 0.24, 0.3, 0.35, 0.6, 1] : [0, 0.35, 0.5, 0.6, 1];
    return grid((k, s) => S(st[k][0], s, st[k][1]), st.map((_, i) => i), [...h.slice(1).reverse().map(v => -v), ...h], { about });
  };
  // underside: from sill to sill, up and over inside the wheel arches
  const under = (hi = true) => { const st = stations(hi); return grid((k, s) => { const p = S(st[k][0], s, st[k][1]); return [p[0] * 0.995, p[1], p[2]]; }, st.map((_, i) => i), [-1, 1], { about: [0, 50, about[2]] }); };
  return { S, P: P0, uz, geo, under, plan, about, bot };
}
export const both = (g, geo, m, color) => { part(g, geo, m, { color }); part(g, geo.clone(), m, { scale: [-1, 1, 1] }); };   // left and right

// ---------- glasshouse: glass all round, pillars and roof laid over it
// belt / roof: { z0, z1, w }; G(phi, h): h 0 belt, 1 roof edge, 2 roof centre
export function glasshouse({ y0, y1, belt, roof, n = 5, crown = 0.14, bulge = 0.06 }) {
  const cy = [0, (y0 + y1) / 2, (belt.z0 + belt.z1) / 2], pw = (v, e) => Math.abs(v) < 1e-9 ? 0 : Math.sign(v) * Math.abs(v) ** e;                  // exact zero, so the ring closes
  const ring = (o, p) => [pw(Math.cos(p), 2 / n) * o.w, (o.z0 + o.z1) / 2 + pw(Math.sin(p), 2 / n) * (o.z1 - o.z0) / 2];
  const G = (p, h) => { const [bx, bz] = ring(belt, p), [rx, rz] = ring(roof, p), rc = (roof.z0 + roof.z1) / 2;
    if (h <= 1) { const b = 1 + bulge * Math.sin(h * Math.PI); return [mix(bx, rx, h) * b, mix(y0, y1, h), mix(bz, rz, h)]; }
    const k = h - 1, f = 1 - k; return [rx * f, y1 + crown * (1 - f ** 3), rc + (rz - rc) * f]; };
  const inv = (v, o, h) => { const a = Math.min(1, Math.abs(v)); return Math.sign(v) * a ** (n / 2); };
  const phiZ = z => Math.asin(inv((z - (belt.z0 + belt.z1) / 2) / ((belt.z1 - belt.z0) / 2)));                                    // right side, at belt height
  const phiX = (x, back) => { const a = Math.acos(inv(x / belt.w)); return back ? a : -a; };
  return { G, phiZ, phiX, about: cy, glass: (hi = true) => grid(G, lin(0, Math.PI * 2, hi ? 36 : 12), hi ? [0, 0.5, 1] : [0, 1], { about: cy }),
    roof: (hi = true, h0 = 0.92, k = 36) => patch(G, lin(0, Math.PI * 2, hi ? k : 12), hi ? [h0, 1, 1.07, 1.2, 1.5, 1.999] : [h0, 1, 1.15, 1.999], { about: cy, edge: false, off: 0.035 }),
    pillar: (a, b, h0 = 0, h1 = 0.96, hi = true) => patch(G, lin(a, b, hi ? 4 : 1), hi ? lin(h0, h1, 3) : [h0, h1], { about: cy, off: 0.03, edge: hi }) };
}

// ---------- wheels: axle along x, outer face to +x, centre at the origin
export function wheel({ R = 1, W = 0.6, rim = 0.62, style = 'steel', hi = true, n = 24, color = C.steel, lug = 0, m = gloss(), plain = false, grooves = true } = {}) {
  const g = new THREE.Group(), r = R * rim, Q = [0, 0, -Math.PI / 2], col = p => { const d = Math.hypot(p.x, p.z) / R; return d > 0.985 ? C.tread : d > 0.955 ? 0x34302c : d > rim + 0.13 ? C.tyre : 0x232120; };
  if (!hi) { const N = R > 1.6 ? 10 : 12; part(g, new THREE.CylinderGeometry(R, R, W, N, 1, false, Math.PI / 2), matte(), { rot: Q, color: (p, q) => Math.abs(q.y) > 0.5 ? C.tyre : C.tread }); part(g, new THREE.CircleGeometry(r, 8), m, { at: [W / 2 + 0.015, 0, 0], rot: [0, Math.PI / 2, 0], color }); return g; }
  const w = W / 2, gr = R * 0.955, t = lug ? R - lug : R;
  const prof = plain ? [[r, -w], [R * 0.95, -w], [R, -w * 0.7], [R, w * 0.7], [R * 0.95, w]]
    : lug ? [[r, -w * 0.9], [t * 0.95, -w * 0.94], [t, -w * 0.7], [t * 1.01, 0], [t, w * 0.7], [t * 0.95, w * 0.94], [mix(r, t, 0.4), w * 0.98], [r, w * 0.7]]
      : [[r, -w * 0.95], [R * 0.95, -w * 0.95], [R * 0.995, -w * 0.74], ...(grooves ? [[gr, -w * 0.4], [R, -w * 0.25], [R, w * 0.25], [gr, w * 0.4]] : []), [R * 0.995, w * 0.74], [R * 0.95, w * 0.93], [mix(r, R, 0.45), w], [r, w * 0.78]];
  const ty = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), n);
  if (!plain && !lug) { const p = ty.attributes.position, k = prof.length; for (let i = 0; i <= n; i++) for (const j of [1, 2, k - 4, k - 3]) if (i % 2) { const q = i * k + j; p.setXYZ(q, p.getX(q) * 0.975, p.getY(q), p.getZ(q) * 0.975); } ty.computeVertexNormals(); }
  part(g, ty, matte(), { rot: Q, color: lug ? p => Math.hypot(p.x, p.z) > t * 0.97 ? 0x2c2927 : C.tyre : col });
  if (lug) for (let i = 0; i < 18; i++) for (const s of [-1, 1]) { // chevron bars of a farm tyre
    const a0 = (i + (s > 0 ? 0.5 : 0)) / 18 * Math.PI * 2, L = [[0.04, 0.24], [0.5, 0.1], [1, 0]].map(([k, a]) => [s * w * k, a0 + a]), th = 0.1 / R;
    part(g, grid((q, j) => { const [x, a] = L[q], rr = j === 0 || j === 3 ? t * 0.985 : (q === 2 ? R * 0.985 : R), aa = a + [-th * 1.5, -th, th, th * 1.5][j]; return [x, Math.cos(aa) * rr, Math.sin(aa) * rr]; }, [0, 1, 2], [0, 1, 2, 3]), matte(), { color: p => Math.hypot(p.y, p.z) > t * 1.005 ? C.tread : C.tyre });
    const [x, a] = L[2]; part(g, grid((q, j) => { const rr = j ? R * 0.985 : t * 0.93, aa = a + [-th, th][q]; return [x, Math.cos(aa) * rr, Math.sin(aa) * rr]; }, [0, 1], [0, 1], { about: [0, Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9] }), matte(), { color: C.tyre });
  }
  part(g, new THREE.CircleGeometry(r * 1.03, 12), matte(), { at: [-w * 0.9, 0, 0], rot: [0, -Math.PI / 2, 0], color: C.dark });
  if (plain) return g;
  const face = (pts, c, N = n) => part(g, new THREE.LatheGeometry([...pts].reverse().map(p => new THREE.Vector2(p[0] * r, p[1])), N), m, { rot: Q, color: c });
  const bolts = (k, d, x, s, c) => { for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2; rod(g, [x - 0.04, Math.cos(a) * d, Math.sin(a) * d], [x + 0.07, Math.cos(a) * d, Math.sin(a) * d], s * 1.2, c, { m, n: 5, r2: s * 0.3, cap: false }); } };
  const holes = (k, d, x, s) => { for (let i = 0; i < k; i++) { const a = (i + 0.5) / k * Math.PI * 2; part(g, new THREE.CircleGeometry(s, 6), matte(), { at: [x, Math.cos(a) * d, Math.sin(a) * d], rot: [0, Math.PI / 2, 0], color: C.black }); } };
  if (style === 'truck') {        // deep dish with hand holes, hub drum and nuts
    face([[0, w + 0.02], [0.2, w + 0.02], [0.27, w * 0.35], [0.5, w * 0.3], [0.8, w * 0.12], [0.92, w * 0.86], [1.04, w * 0.9]], (p => { const d = Math.hypot(p.x, p.z) / r; return d > 0.9 ? 0xe4dfd2 : d < 0.25 ? 0xf0b323 : color; }), 14);
    holes(8, r * 0.66, w * 0.24, r * 0.1); bolts(6, r * 0.38, w * 0.38, r * 0.055, 0x9a9a96);
  } else if (style === 'farm') {
    face([[0, w * 0.45], [0.16, w * 0.45], [0.2, w * 0.2], [0.42, w * 0.12], [0.8, w * 0.3], [0.9, w * 0.05], [0.94, w * 0.7], [1.03, w * 0.78]], color, 16); bolts(8, r * 0.3, w * 0.24, r * 0.045, 0x55524d); holes(8, r * 0.62, w * 0.24, r * 0.07);
  } else if (style === 'alloy') {
    face([[0.9, w * 0.2], [0.92, w * 0.82], [1.03, w * 0.86]], color); face([[0, w * 0.4], [0.93, w * 0.25]], 0x2a2b2d, 12); face([[0, w * 0.82], [0.17, w * 0.8], [0.22, w * 0.5]], color, 10);
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.rotation.x = i / 5 * Math.PI * 2; g.add(s); for (const k of [-1, 1]) box(s, w * 0.42, r * 0.8, r * 0.13, [w * 0.52, r * 0.53, k * r * 0.13], color, { m, b: 0, rot: [k * -0.12, 0, 0] }); }
  } else {                       // pressed steel wheel / hub cap
    face([[0, w * 0.9], [0.3, w * 0.86], [0.36, w * 0.6], [0.7, w * 0.66], [0.86, w * 0.4], [0.92, w * 0.84], [1.03, w * 0.88]], color); holes(9, r * 0.6, w * 0.66, r * 0.075);
  }
  return g;
}
// add a wheel at [x, y, z]; the outer face looks away from the centre line
export function putWheel(g, at, o) { const w = wheel(o); w.position.set(...at); if (at[0] < 0) w.rotation.y = Math.PI; g.add(w); return w; }

// thin wire-spoked wheel for motorbikes, axle along x
export function spokeWheel({ R = 0.92, W = 0.24, hi = true, spokes = 18, m = gloss() } = {}) {
  const g = new THREE.Group(), Q = [0, 0, -Math.PI / 2], w = W / 2, r = R - W * 0.95, n = hi ? 24 : 12, col = p => Math.hypot(p.x, p.z) > R * 0.975 ? C.tread : C.tyre;
  part(g, new THREE.LatheGeometry((hi ? [[r, -w * 0.7], [R - W * 0.45, -w], [R - W * 0.1, -w * 0.7], [R, -w * 0.2], [R, w * 0.2], [R - W * 0.1, w * 0.7], [R - W * 0.45, w], [r, w * 0.7]] : [[r, -w], [R, -w * 0.5], [R, w * 0.5], [r, w]]).map(p => new THREE.Vector2(...p)), n), matte(), { rot: Q, color: col });
  const rim = hi ? [[r + 0.05, -w * 0.82], [r - 0.02, -w * 0.74], [r - 0.05, -w * 0.3], [r - 0.05, w * 0.3], [r - 0.02, w * 0.74], [r + 0.05, w * 0.82]] : [[r, -w], [r - 0.05, 0], [r, w]]; part(g, new THREE.LatheGeometry(rim.reverse().map(p => new THREE.Vector2(...p)), n), m, { rot: Q, color: 0xc3c7c9 });
  if (!hi) { for (const s of [-1, 1]) part(g, new THREE.CircleGeometry(r, 8), matte(), { at: [s * 0.03, 0, 0], rot: [0, s * Math.PI / 2, 0], color: 0x6d6a64 }); return g; }

  cylX(g, 0.2, W * 0.95, [0, 0, 0], 0x8d9295, { m, n: 14 }); cylX(g, 0.07, W * 2.1, [0, 0, 0], 0xc3c7c9, { m, n: 8 });
  for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2, s = i % 2 ? 1 : -1, b = a + s * 0.35; rod(g, [s * w * 0.75, Math.cos(a) * 0.17, Math.sin(a) * 0.17], [0, Math.cos(b) * (r - 0.03), Math.sin(b) * (r - 0.03)], 0.013, 0xc3c7c9, { m, n: 3, cap: false }); }
  return g;
}
// mudguard over a wheel: angles from the front (0) over the top (π/2) to the back (π)
export function guard(g, { x = 0, y, z, r, a0 = 0.3, a1 = 2.6, w = 0.4, d = 0.06, color = C.dark, m = gloss(), k = 12, sq = 2 }) {
  const f = (a, t, o) => { const c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** sq + Math.abs(s) ** sq) ** (-1 / sq) * r - (Math.abs(t) === 1 ? d : 0) - o; return [x + (Math.abs(t) === 1 ? Math.sign(t) : t * 1.1) * w / 2, y + s * q, z - c * q]; }, A = lin(a0, a1, k), t = [-1, -0.75, 0, 0.75, 1];
  part(g, grid((a, u) => f(a, u, 0), A, t, { about: [x, y, z] }), m, { color }); part(g, grid((a, u) => f(a, u, 0.025), A, [-1, 0, 1], { about: [x, y, z], flip: true }), matte(), { color: C.black });
}
// coil-over damper between two points
export function damper(g, a, b, r, { m = gloss(), color = 0xc3c7c9, coils = 6 } = {}) {
  rod(g, a, b, r * 0.45, C.iron, { m, n: 6 }); const o = lathe(g, lin(0, 1, coils * 2).map((t, i) => [i % 2 ? r : r * 0.72, t - 0.5]), color, { m, n: 8 });
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); o.position.copy(A).addScaledVector(d, 0.52); o.quaternion.setFromUnitVectors(Y, d.normalize()); o.scale.set(1, l * 0.72, 1);
}

// ---------- lamps and mirrors
export function roundLamp(g, at, r, { m = gloss(), ring = 0x8f979c, lens = C.lamp, dir = -1, n = 12 } = {}) {   // dir −1 looks forward
  const rot = [dir * Math.PI / 2, 0, 0];
  lathe(g, [[r * 0.72, -r * 0.5], [r * 1.14, 0], [r * 0.95, r * 0.14]], ring, { m, n, at, rot });
  lathe(g, [[r * 0.97, r * 0.06], [r * 0.6, r * 0.25], [0, r * 0.32]], lens, { m, n, at, rot });
}
export function mirror(g, from, at, { w = 0.35, h = 0.6, color = C.dark, m = gloss(), r = 0.03 } = {}) {
  rod(g, from, at, r, color, { n: 5 }); box(g, w, h, 0.12, at, color, { m, b: 0.05 }); part(g, new THREE.PlaneGeometry(w * 0.84, h * 0.86), glass(), { at: [at[0], at[1], at[2] + 0.063] });
}
export function plate(g, at, { back = false, w = 1.05, h = 0.36 } = {}) {      // white plate, green band, dark blocks for the number
  const o = new THREE.Group(); o.position.set(...at); if (!back) o.rotation.y = Math.PI; g.add(o);
  box(o, w + 0.06, h + 0.06, 0.04, [0, 0, -0.01], C.dark, { b: 0 }); box(o, w, h, 0.05, [0, 0, 0], 0xf1efe6, { m: gloss(), b: 0 }); const f = (x, y, a, b, c) => part(o, new THREE.PlaneGeometry(a, b), matte(), { at: [x, y, 0.029], color: c });
  f(-w * 0.43, 0, w * 0.1, h * 0.9, 0x1b6b3c); [-0.3, -0.2, -0.1, 0.06, 0.16, 0.26, 0.36].forEach((x, i) => f(x * w, 0, w * 0.07, h * (i % 3 === 1 ? 0.5 : 0.58), 0x1c1c1e));
}

// ---------- a filled sack: soft pillow with pinched ends
export function sack(l = 2.9, w = 1.7, h = 0.75, k = 0, U = 5, V = 6) {
  const g = grid((u, a) => { const e = 1 - Math.abs(u) ** 3.2, ww = w / 2 * (0.72 + 0.28 * e), hh = h / 2 * (0.12 + 0.88 * Math.sqrt(Math.max(0, e))), c = Math.cos(a), s = Math.sin(a), q = 1 + 0.05 * Math.sin(u * 5 + k * 3 + a * 2); return [Math.sign(c) * Math.abs(c) ** 0.7 * ww * q, Math.sign(s) * Math.abs(s) ** 0.8 * hh * q, u * l / 2]; }, lin(-1, 1, U).map(t => Math.sin(t * Math.PI / 2)), lin(0, Math.PI * 2, V)), n = g.attributes.normal;
  for (let i = 0; i <= U; i++) { const a = i * (V + 1), b = a + V, v = [0, 1, 2].map(k => n.getComponent(a, k) + n.getComponent(b, k)), l = Math.hypot(...v) || 1; n.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); }   // no seam
  return g;
}

// ---------- dust along the sills, light dust on top, shade below; runs on the result of finish()
const DUST = new THREE.Color(0xb39a72), hash = (x, y, z) => 0.5 + 0.28 * Math.sin(x * 1.9 + z * 1.3) + 0.22 * Math.sin(y * 4.1 - z * 2.7 + x);
export function weather(out, { h = 2.4, k = 0.62, top = 0.1 } = {}) {
  const c = new THREE.Color();
  out.traverse(o => { const a = o.geometry?.attributes.color; if (!a) return; const p = o.geometry.attributes.position, n = o.geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), q = hash(p.getX(i), y, p.getZ(i)), ny = n.getY(i), f = Math.min(0.8, k * (1 - smooth(0.15, h, y)) * (0.45 + q * 0.75) + top * Math.max(0, ny) * (0.5 + q));
      c.fromBufferAttribute(a, i).lerp(DUST, f); if (ny < -0.4) c.multiplyScalar(0.55); a.setXYZ(i, c.r, c.g, c.b); } });
  return out;
}
export function centre(out) { // centred on x/z
  const b = new THREE.Box3().setFromObject(out), x = -(b.min.x + b.max.x) / 2, z = -(b.min.z + b.max.z) / 2; out.traverse(o => o.geometry?.translate(x, 0, z)); return out;
}

// ---------- truck art: one 2048 atlas, own motifs (no words, no brands)
export const ART = { peacock: [0, 0, 512, 512], roses: [512, 0, 512, 512], lake: [1024, 0, 512, 512], star: [1536, 0, 512, 512], crown: [0, 512, 1024, 640], tail: [1024, 512, 1024, 640], wing: [0, 1152, 1024, 384], door: [1024, 1152, 512, 384], chevron: [0, 1536, 2048, 128], vine: [0, 1664, 2048, 128], tassel: [0, 1792, 2048, 128], diamond: [0, 1920, 2048, 128] };
export function atlas(geo, [x, y, w, h], { part: k = 1, turn = false } = {}) { // map a 0…1 uv into one cell
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { let u = uv.getX(i), v = uv.getY(i); if (turn) [u, v] = [v, u]; uv.setXY(i, (x + 4 + u * (w * k - 8)) / 2048, 1 - (y + 4 + (1 - v) * (h - 8)) / 2048); } return geo;
}
export const artPlane = (g, cell, w, h, at, rot, o) => part(g, atlas(new THREE.PlaneGeometry(w, h), ART[cell], o), art(), { at, rot });
function artTex() {
  return canvasTex('truck-art', 2048, (g, N, R) => {
    const K = { red: '#c01a24', dk: '#7d0f1a', yel: '#f4b619', or: '#e5641a', gr: '#14713c', lg: '#5fae3e', bl: '#17439a', sky: '#38a5cf', tq: '#149a96', wh: '#f6efdc', pk: '#d6457f', bk: '#17130f' }, T = Math.PI * 2;
    const circ = (x, y, r, c, line = 0) => { g.beginPath(); g.arc(x, y, r, 0, T); g.fillStyle = c; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = K.bk; g.stroke(); } };
    const ell = (x, y, a, b, t, c, line = 0, lc = K.bk) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, T); g.fillStyle = c; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = lc; g.stroke(); } };
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, poly = (p, c, line = 0) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fillStyle = c; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = K.bk; g.stroke(); } };
    const flower = (x, y, r, a = K.red, b = K.yel, k = 6) => { for (let i = 0; i < k; i++) { const t = i / k * T; ell(x + Math.cos(t) * r * 0.58, y + Math.sin(t) * r * 0.58, r * 0.44, r * 0.3, t, a, Math.max(1.5, r * 0.05)); ell(x + Math.cos(t) * r * 0.52, y + Math.sin(t) * r * 0.52, r * 0.22, r * 0.1, t, K.wh); } circ(x, y, r * 0.27, b, Math.max(1.5, r * 0.05)); };
    const rose = (x, y, r, a = K.red, b = K.pk) => { for (let i = 0; i < 7; i++) { const t = i / 7 * T; circ(x + Math.cos(t) * r * 0.55, y + Math.sin(t) * r * 0.55, r * 0.5, i % 2 ? a : b, r * 0.05); } for (let i = 5; i > 0; i--) circ(x + Math.sin(i * 2) * r * 0.08, y + Math.cos(i * 2) * r * 0.08, r * 0.13 * i, i % 2 ? b : a, r * 0.035); };
    const leaf = (x, y, t, l, c = K.gr) => { g.save(); g.translate(x, y); g.rotate(t); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.42, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.42, 0, 0); g.fillStyle = c; g.fill(); g.lineWidth = Math.max(1.5, l * 0.04); g.strokeStyle = K.bk; g.stroke(); g.beginPath(); g.moveTo(l * 0.1, 0); g.lineTo(l * 0.85, 0); g.strokeStyle = K.lg; g.stroke(); g.restore(); };
    const petals = (x, y, r, k, c, w = 0.28, off = 0) => { for (let i = 0; i < k; i++) { const t = (i + off) / k * T; ell(x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62, r * 0.38, r * w, t, c, 2.5); } };
    const star = (x, y, r, k, c, q = 0.45, off = 0) => poly(Array.from({ length: k * 2 }, (_, i) => { const t = (i / k / 2) * T + off, d = i % 2 ? r * q : r; return [x + Math.cos(t) * d, y + Math.sin(t) * d]; }), c, 3);
    const medal = (x, y, r) => { circ(x, y, r, K.yel, 4); petals(x, y, r * 0.98, 16, K.red, 0.14); circ(x, y, r * 0.66, K.gr, 3); petals(x, y, r * 0.64, 10, K.wh, 0.18, 0.5); circ(x, y, r * 0.38, K.bl, 3); star(x, y, r * 0.36, 8, K.yel); circ(x, y, r * 0.11, K.red, 2); };
    const frame = (x, y, w, h, base, a = K.yel, b = K.gr) => { rect(x, y, w, h, base); rect(x, y, w, h, a); rect(x + 12, y + 12, w - 24, h - 24, b); for (let i = 22; i < w - 14; i += 21) { circ(x + i, y + 24, 6.5, K.wh); circ(x + i, y + h - 24, 6.5, K.wh); } for (let i = 22; i < h - 14; i += 21) { circ(x + 24, y + i, 6.5, K.wh); circ(x + w - 24, y + i, 6.5, K.wh); } rect(x + 36, y + 36, w - 72, h - 72, a); rect(x + 44, y + 44, w - 88, h - 88, base); };
    const clip = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
    const peacock = (x, y, s, d = 1) => { g.save(); g.translate(x, y); g.scale(s * d, s);
      for (let q = 3; q > 0; q--) for (let i = 0; i <= 8 + q * 2; i++) { const t = -Math.PI * (0.08 + 0.84 * i / (8 + q * 2)), l = 62 + q * 44, a = Math.cos(t) * l, b = Math.sin(t) * l; g.beginPath(); g.moveTo(0, 0); g.lineTo(a, b); g.lineWidth = 9; g.strokeStyle = q % 2 ? K.gr : K.lg; g.stroke(); ell(a, b, 23, 15, t, K.lg, 2.5); ell(a, b, 15, 10, t, K.yel); ell(a, b, 9, 7, t, K.bl); }
      ell(4, 26, 40, 58, 0.15, K.bl, 3); ell(10, 40, 20, 34, 0.15, K.sky); g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-30, -50, -14, -80, -34, -104); g.lineWidth = 27; g.lineCap = 'round'; g.strokeStyle = K.bk; g.stroke(); g.lineWidth = 21; g.strokeStyle = K.bl; g.stroke();
      circ(-36, -108, 17, K.bl, 3); poly([[-50, -112], [-76, -102], [-50, -98]], K.or, 2); circ(-41, -111, 5, K.wh); circ(-42, -111, 2.4, K.bk); for (const t of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(-32, -122); g.lineTo(-32 + t * 30, -148); g.lineWidth = 3; g.strokeStyle = K.bk; g.stroke(); circ(-32 + t * 30, -150, 6, K.yel, 2); }
      g.lineWidth = 6; g.strokeStyle = K.or; for (const q of [-6, 14]) { g.beginPath(); g.moveTo(q, 78); g.lineTo(q, 112); g.stroke(); } g.restore(); };
    const sprig = (x, y, s, d = 1) => { leaf(x, y, d > 0 ? -0.6 : Math.PI + 0.6, 60 * s); leaf(x, y, d > 0 ? 0.5 : Math.PI - 0.5, 60 * s); flower(x, y, 30 * s, K.or, K.yel); };
    // panels
    frame(0, 0, 512, 512, K.wh, K.yel, K.red); clip(46, 46, 420, 420, () => { rect(46, 46, 420, 420, '#f7d98c'); circ(256, 250, 196, '#fbeec4'); peacock(256, 300, 1.12); rect(46, 412, 420, 60, K.gr); for (let i = 0; i < 9; i++) flower(66 + i * 48, 424, 20, i % 2 ? K.pk : K.red, K.yel); });
    frame(512, 0, 512, 512, K.tq, K.yel, K.bl); clip(558, 46, 420, 420, () => { rect(558, 46, 420, 420, K.tq); for (let i = 0; i < 14; i++) leaf(768, 262, i / 14 * T + 0.2, 176, i % 2 ? K.gr : '#0f5a30'); rose(768, 262, 74); for (let i = 0; i < 6; i++) rose(768 + Math.cos(i / 6 * T) * 124, 262 + Math.sin(i / 6 * T) * 124, 40, i % 2 ? K.yel : K.pk, i % 2 ? K.or : K.wh); for (const [a, b] of [[606, 94], [930, 94], [606, 418], [930, 418]]) flower(a, b, 34, K.yel, K.red); });
    frame(1024, 0, 512, 512, K.sky, K.yel, K.gr); clip(1070, 46, 420, 420, () => { const q = g.createLinearGradient(0, 46, 0, 300); q.addColorStop(0, '#2e86c8'); q.addColorStop(1, '#fbd9a0'); rect(1070, 46, 420, 420, q); circ(1390, 130, 34, K.yel); poly([[1070, 300], [1170, 130], [1260, 270], [1340, 150], [1490, 300]], '#5a6c9b', 3); poly([[1170, 130], [1140, 184], [1168, 172], [1190, 190], [1206, 184]], K.wh); poly([[1340, 150], [1312, 194], [1342, 182], [1370, 198], [1376, 184]], K.wh); poly([[1070, 300], [1200, 236], [1330, 300]], K.gr, 3); poly([[1260, 300], [1410, 230], [1490, 262], [1490, 300]], K.lg, 3); rect(1070, 298, 420, 170, '#3c9fce'); for (let i = 0; i < 12; i++) rect(1080 + (i * 137) % 380, 312 + i * 9, 60, 3, '#cfeaf2'); poly([[1070, 400], [1200, 384], [1330, 412], [1490, 392], [1490, 470], [1070, 470]], K.gr, 3); poly([[1130, 398], [1130, 350], [1166, 322], [1202, 350], [1202, 398]], K.wh, 3); poly([[1120, 352], [1166, 314], [1212, 352]], K.red, 3); rect(1156, 368, 20, 30, K.dk); for (const x of [1390, 1436]) { rect(x - 5, 350, 10, 60, '#6b4423'); circ(x, 336, 34, '#1c6b34', 3); circ(x - 10, 326, 12, K.lg); } for (let i = 0; i < 9; i++) flower(1092 + i * 48, 442, 17, i % 2 ? K.red : K.yel, K.wh); });
    frame(1536, 0, 512, 512, K.red, K.yel, K.bl); medal(1792, 256, 176); for (const [a, b] of [[1622, 86], [1962, 86], [1622, 426], [1962, 426]]) { for (let i = 0; i < 4; i++) leaf(a, b, i / 4 * T + 0.78, 46, K.gr); flower(a, b, 28, K.wh, K.yel); }
    // crown front
    rect(0, 512, 1024, 640, K.red); for (let i = 0; i < 22; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2) star(24 + i * 47, 536 + j * 47, 9, 4, K.dk, 0.4); medal(512, 860, 168); peacock(210, 900, 1.02, 1); peacock(814, 900, 1.02, -1); for (const x of [330, 694]) sprig(x, 700, 1.1, x < 512 ? -1 : 1); for (const x of [420, 512, 604]) flower(x, 620, 36, K.yel, K.red, 8); sprig(120, 640, 0.9, 1); sprig(904, 640, 0.9, -1);
    rect(0, 1052, 1024, 100, K.bl); rect(0, 1048, 1024, 9, K.yel); for (let i = 0; i < 13; i++) { flower(40 + i * 79, 1104, 28, i % 2 ? K.yel : K.pk, K.red); leaf(68 + i * 79, 1104, 0, 24, K.lg); }
    // tailgate: two doors
    rect(1024, 512, 1024, 640, K.bl); for (const x of [1036, 1542]) { frame(x, 524, 494, 616, K.gr, K.yel, K.red); clip(x + 46, 570, 402, 524, () => { rect(x + 46, 570, 402, 524, '#0f5f4c'); circ(x + 247, 800, 190, '#f7d98c', 5); }); peacock(x + 247, 850, 1.05, x < 1500 ? 1 : -1); for (const [a, b] of [[88, 612], [406, 612], [88, 1050], [406, 1050]]) rose(x + a, b, 34, K.pk, K.wh); }
    // crown side wing
    rect(0, 1152, 1024, 384, K.gr); rect(0, 1152, 1024, 14, K.yel); rect(0, 1522, 1024, 14, K.yel); for (let i = 0; i < 5; i++) { const x = 104 + i * 204; circ(x, 1344, 92, K.yel, 4); petals(x, 1344, 90, 12, i % 2 ? K.or : K.red, 0.18); circ(x, 1344, 40, K.bl, 3); star(x, 1344, 34, 6, K.wh); if (i < 4) { leaf(x + 102, 1344, -Math.PI / 2, 96, K.lg); leaf(x + 102, 1344, Math.PI / 2, 96, K.lg); flower(x + 102, 1344, 30, K.pk, K.yel); } } for (let i = 0; i < 26; i++) { circ(20 + i * 40, 1192, 9, K.wh); circ(20 + i * 40, 1498, 9, K.wh); }
    // door
    frame(1024, 1152, 512, 384, K.yel, K.red, K.bl); for (let i = 0; i < 10; i++) leaf(1280, 1344, i / 10 * T, 128, K.gr); rose(1280, 1344, 62); for (const x of [1120, 1440]) { flower(x, 1250, 34, K.pk, K.wh); flower(x, 1438, 34, K.or, K.wh); }
    // borders
    rect(0, 1536, 2048, 128, K.yel); for (let i = 0; i < 32; i++) { const x = i * 64; poly([[x, 1546], [x + 32, 1600], [x, 1654], [x + 22, 1654], [x + 54, 1600], [x + 22, 1546]], [K.red, K.gr, K.bl, K.or][i % 4], 2); } rect(0, 1536, 2048, 10, K.bk); rect(0, 1654, 2048, 10, K.bk);
    rect(0, 1664, 2048, 128, K.bl); rect(0, 1664, 2048, 10, K.yel); rect(0, 1782, 2048, 10, K.yel); g.beginPath(); for (let x = 0; x <= 2048; x += 8) g.lineTo(x, 1728 + Math.sin(x / 128 * T) * 24); g.lineWidth = 6; g.strokeStyle = K.lg; g.stroke(); for (let i = 0; i < 32; i++) { leaf(i * 64 + 10, 1728 + (i % 2 ? 14 : -14), i % 2 ? 0.7 : -0.7, 34, K.gr); if (i % 2) flower(i * 64, 1728, 30, i % 4 === 1 ? K.red : K.yel, i % 4 === 1 ? K.yel : K.red); }
    rect(0, 1792, 2048, 128, K.red); for (let i = 0; i < 32; i++) { const x = i * 64 + 32; circ(x, 1800, 32, i % 2 ? K.yel : K.gr, 3); circ(x, 1800, 18, K.wh, 2); rect(x - 4, 1832, 8, 30, K.yel); circ(x, 1870, 15, i % 2 ? K.sky : K.pk, 3); circ(x + 32, 1894, 8, K.wh); }
    rect(0, 1920, 2048, 128, K.gr); for (let i = 0; i < 32; i++) { const x = i * 64 + 32; poly([[x - 30, 1984], [x, 1934], [x + 30, 1984], [x, 2034]], i % 2 ? K.red : K.yel, 3); poly([[x - 15, 1984], [x, 1960], [x + 15, 1984], [x, 2008]], i % 2 ? K.yel : K.bl, 2); circ(x + 32, 1938, 7, K.wh); circ(x + 32, 2030, 7, K.wh); }
    // sun-fade and scuffs
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${R() < 0.6 ? '222,205,168' : '60,40,25'},${0.05 + R() * 0.12})`; g.fillRect(R() * N, R() * N, 1 + R() * 26, 1 + R() * 3); }
  });
}
