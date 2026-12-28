// Building parts shared by the shed, house, shops, mosque and gate.
// const b = builder(lod): every method adds to b.g. b.frame(x, y, z, turn) gives a builder for one wall:
// x runs along the wall, y up, the outside faces −z and lies on z = 0. b.sides(w, d) gives the four walls of a block.
// At lod 1 the same calls make flat, cheap versions, so a model is written once.
import * as THREE from 'three';
import { part, paint, mat, canvasTex, rng } from './kit.js';
import { surf, feet, grime, GRIME } from './_surfaces.js';

const PI = Math.PI, V = (...a) => new THREE.Vector3(...a);
export const glass = () => mat('glass', { vertexColors: true, roughness: 0.08, metalness: 0.35 });
const M = n => typeof n === 'string' ? (n === 'glass' ? glass() : n === 'grime' ? grime() : surf(n)) : n;

// collects flat quads (corners anticlockwise as seen from outside) with UVs in feet
class Quads {
  p = []; t = [];
  add(a, b, c, d, ua, ub, uc, ud) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); this.t.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); }
  // upright strip facing −z between two x positions; z may differ, tops may slope
  strip(xa, za, xb, zb, y0, ya, yb, u = [xa, xb], back = false) {
    const A = [xa, y0, za], B = [xb, y0, zb], C = [xb, yb, zb], D = [xa, ya, za], a = [u[0], y0], b = [u[1], y0], c = [u[1], yb], d = [u[0], ya];
    back ? this.add(A, B, C, D, a, b, c, d) : this.add(B, A, D, C, b, a, d, c);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.computeVertexNormals(); return g; }
}

// outline of an opening, from bottom left up and over to bottom right. arch: 'round' or 'point'; h includes the arch
export function opening({ x, y, w, h, arch }, n = w < 1.6 ? 3 : w < 5 ? 5 : 7) {
  const l = x - w / 2, r = x + w / 2, t = y + h, pts = [[l, y]];
  if (!arch) pts.push([l, t], [r, t]);
  else {
    const rise = arch === 'round' ? w / 2 : w * .62, s = t - rise;                         // pointed: two arcs struck from beyond the middle
    if (arch === 'round') for (let i = 0; i <= n * 2; i++) { const a = PI - PI * i / (n * 2); pts.push([x + Math.cos(a) * w / 2, s + Math.sin(a) * rise]); }
    else { const R = (rise * rise + w * w / 4) / w, half = []; for (let i = 0; i <= n; i++) { const a = Math.asin(rise / R) * i / n; half.push([l + R - R * Math.cos(a), s + R * Math.sin(a)]); } half[n] = [x, t]; pts.push(...half, ...half.slice(0, -1).reverse().map(([a, b]) => [2 * x - a, b])); }
  }
  pts.push([r, y]); return pts;
}
// heights left free between y0 and y1 on a vertical line at x
const free = (x, y0, y1, holes) => holes.filter(h => x > h.x - h.w / 2 && x < h.x + h.w / 2).sort((a, b) => a.y - b.y).reduce((out, h) => { const [a, b] = out.pop(); if (h.y > a) out.push([a, Math.min(b, h.y)]); if (h.y + h.h < b) out.push([Math.max(a, h.y + h.h), b]); else out.push([b, b]); return out; }, [[y0, y1]]).filter(([a, b]) => b - a > .001);
const breaks = (x0, x1, holes, more = []) => [...new Set([x0, x1, ...more, ...holes.flatMap(h => [h.x - h.w / 2, h.x + h.w / 2])].map(v => +v.toFixed(4)))].filter(v => v >= x0 && v <= x1).sort((a, b) => a - b);

export function builder(lod = 0, g = new THREE.Group()) {
  const far = lod > 0, b = { g, lod, far };
  b.add = (m, geo, at = [0, 0, 0], { color = 0xffffff, rot, scale } = {}) => part(g, paint(geo, color), M(m), { at, rot, scale });
  b.frame = (x = 0, y = 0, z = 0, turn = 0) => { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = turn; g.add(s); return builder(lod, s); };
  b.sides = (w, d, y = 0, cx = 0, cz = 0) => ({ front: b.frame(cx - w / 2, y, cz - d / 2), back: b.frame(cx + w / 2, y, cz + d / 2, PI), right: b.frame(cx + w / 2, y, cz - d / 2, -PI / 2), left: b.frame(cx - w / 2, y, cz + d / 2, PI / 2) });
  // box standing on `at` (middle of the underside); bev = worn, light-catching edges
  b.box = (m, [w, h, d], [x, y, z], { bev = 0, off, ...o } = {}) => {
    let q; if (bev && !far) {
      const c = Math.min(bev, w * .3, h * .3, d * .3), s = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => new THREE.Vector2(i * (w / 2 - c), j * (h / 2 - c))));
      q = new THREE.ExtrudeGeometry(s, { depth: d - 2 * c, bevelSize: c, bevelThickness: c, bevelSegments: 1 }); q.translate(0, 0, -d / 2 + c);
    } else q = new THREE.BoxGeometry(w, h, d);
    return b.add(m, feet(q, off ?? [x, y + h / 2]), [x, y + h / 2, z], o);
  };
  b.cyl = (m, r, h, [x, y, z], { top = r, seg = 12, open = false, ...o } = {}) => { const q = new THREE.CylinderGeometry(top, r, h, far ? Math.min(seg, 8) : seg, 1, open), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 6.28, uv.getY(i) * h); return b.add(m, q, [x, y + h / 2, z], o); };
  // square bar or round rod between two points
  b.bar = (m, p, q, w, h = w, o = {}) => { const a = V(...p), c = V(...q), L = a.distanceTo(c), s = b.add(m, o.round ? new THREE.CylinderGeometry(w / 2, w / 2, L, far ? 4 : o.seg ?? 6, 1, true).rotateX(PI / 2) : feet(new THREE.BoxGeometry(w, h, L)), [0, 0, 0], o); s.position.copy(a).add(c).multiplyScalar(.5); s.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(a, c, Math.abs(c.y - a.y) / L > .99 ? V(1, 0, 0) : V(0, 1, 0))); return s; };
  b.pipe = (m, pts, r, o = {}) => { for (let i = 1; i < pts.length; i++) b.bar(m, pts[i - 1], pts[i], r * 2, r * 2, { round: true, ...o }); if (!far) pts.slice(1, -1).forEach(p => b.add(m, new THREE.SphereGeometry(r * 1.12, 6, 4), p, o)); };
  b.tube = (m, pts, r, { n = 10, seg = 5, ...o } = {}) => b.add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), far ? 3 : n, r, far ? 3 : seg), [0, 0, 0], o);
  // turned shape from [radius, height] pairs; flat: sharp facets (octagonal shafts), UVs in feet
  b.lathe = (m, pts, at, { seg = 20, flat = false, turn = 0, ...o } = {}) => {
    let q = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), flat ? seg : far ? Math.min(10, seg) : seg, turn); const R = Math.max(...pts.map(p => p[0])), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R * 6.283, q.attributes.position.getY(i));
    if (flat) { q = q.toNonIndexed(); q.computeVertexNormals(); } return b.add(m, q, at, o);
  };
  // ribbed dome on a base of radius r: k ribs, height h, slightly fuller than its base
  b.dome = (m, r, h, at, { ribs = 20, rings = 14, color = 0xffffff, groove = color, swell = .1, depth = .07 } = {}) => {
    const per = far ? 1 : 3, n = far ? r > 5 ? 12 : 7 : ribs * per, N = far ? r > 5 ? 5 : 3 : rings, p = [], uv = [], ix = [], c1 = new THREE.Color(color), c2 = new THREE.Color(groove), cs = [];
    for (let j = 0; j <= N; j++) { const t = j / N, a = t * PI / 2, R = r * (Math.pow(Math.cos(a), .82) + swell * Math.sin(Math.min(1, t * 2.2) * PI)) * (j === N ? 0 : 1), y = h * (Math.pow(t, 1.05) * .32 + Math.sin(a) * .68);
      for (let i = 0; i <= n; i++) { const e = far ? 1 : Math.abs(Math.sin(i / per * PI)), q = R * (1 - depth + depth * Math.sqrt(e)), f = i / n * 2 * PI; p.push(Math.sin(f) * q, y, Math.cos(f) * q); uv.push(i / n * r * 6, y); cs.push(...c2.clone().lerp(c1, far ? .6 : e > .3 ? 1 : 0).toArray()); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, d = a + n + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g2.setIndex(ix); g2.computeVertexNormals();
    const nn = g2.attributes.normal, u = V(), w = V(); for (let j = 0; j <= N; j++) { const a = j * (n + 1), c = a + n; u.fromBufferAttribute(nn, a).add(w.fromBufferAttribute(nn, c)).normalize(); nn.setXYZ(a, ...u); nn.setXYZ(c, ...u); }   // close the seam
    return part(g, g2, M(m), { at });
  };
  b.quads = (m, fill, o) => { const q = new Quads(); fill(q); if (q.p.length) return b.add(m, q.geo(), [0, 0, 0], o); };

  // masonry wall with real openings cut through its thickness
  b.wall = (m, { x0 = 0, x1, y0 = 0, y1, t = .75, holes = [], off = 0, color, z = 0 }) => {
    const gap = holes.find(h => h.y <= y0 && h.y + h.h >= y1 && h.x > x0 && h.x < x1);          // an opening right through: two walls
    if (gap) return [[x0, gap.x - gap.w / 2], [gap.x + gap.w / 2, x1]].forEach(([p, q]) => b.wall(m, { x0: p, x1: q, y0, y1, t, holes: holes.filter(h => h !== gap && h.x > p && h.x < q), off, color, z }));
    if (far) return b.box(m, [x1 - x0, y1 - y0, t], [(x0 + x1) / 2, y0, z + t / 2], { color, off: [(x0 + x1) / 2 + off, (y0 + y1) / 2] });
    const S = p => new THREE.Vector2(p[0], p[1]), low = holes.filter(h => h.y <= y0 + .001).sort((p, q) => p.x - q.x);
    const s = new THREE.Shape([[x0, y0], ...low.flatMap(h => opening({ ...h, y: y0, h: h.h + h.y - y0 })), [x1, y0], [x1, y1], [x0, y1]].map(S));
    holes.filter(h => h.y > y0 + .001).forEach(h => s.holes.push(new THREE.Path(opening(h).map(S))));
    const q = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }), uv = q.attributes.uv; if (off) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + off);
    return b.add(m, q, [0, 0, z], { color });
  };
  // profiled sheet with a rib every foot, standing out 1.5 in; y1 may be a function of x (gables). inner: also a plain back face
  b.ribbed = (m, { x0 = 0, x1, y0 = 0, y1, holes = [], brk = [], inner = false, color, z = 0, off = 0 }) => b.quads(m, q => {
    const top = typeof y1 === 'function' ? y1 : () => y1, run = (xa, za, xb, zb, u, back) => free((xa + xb) / 2, y0, 1e4, holes).forEach(([a, c]) => { if (c > 999) { if (Math.min(top(xa), top(xb)) >= a - .01) q.strip(xa, za, xb, zb, a, top(xa), top(xb), u, back); } else q.strip(xa, za, xb, zb, a, c, c, u, back); });
    const cuts = breaks(x0, x1, holes, brk);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], c = cuts[i]; if (inner) run(a, z + .12, c, z + .12, [a, c], true);
      if (far) { run(a, z, c, z, [a + off, c + off]); continue; }
      const P = [[a, z]]; for (let k = Math.ceil(a); k <= c; k++) [[-.16, 0], [-.08, -.13], [.08, -.13], [.16, 0]].forEach(([dx, dz]) => { if (k + dx > a && k + dx < c) P.push([k + dx, z + dz]); }); P.push([c, z]);
      for (let k = 1; k < P.length; k++) { const [p, zp] = P[k - 1], [r, zr] = P[k], n = Math.round((p + r) / 2), rib = Math.abs(zp - z) + Math.abs(zr - z) > .01, f = v => rib ? n + .5 + (v - n) * .5 + off : v + off; run(p, zp, r, zr, [f(p), f(r)]); }
    }
  }, { color });
  // dirt over a wall: 'drip' runs down from y1, 'splash' rises from y0. Openings stay clean
  b.dirt = (kind, { x0 = 0, x1, y0, y1, holes = [], color = kind === 'drip' ? 0x4d453b : 0x7a6448, z = -.03, off = 0 }) => b.quads('grime', q => {
    const [v0, v1] = GRIME[kind], v = y => v0 + (v1 - v0) * (y - y0) / (y1 - y0), cuts = far ? [x0, x1] : breaks(x0, x1, holes);
    for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], c = cuts[i]; (far ? [[y0, y1]] : free((a + c) / 2, y0, y1, holes)).forEach(([p, r]) => q.add([c, p, z], [a, p, z], [a, r, z], [c, r, z], [c + off, v(p)], [a + off, v(p)], [a + off, v(r)], [c + off, v(r)])); }
  }, { color });
  // flat panel facing −z in the shape of an opening
  b.pane = (m, h, z, { color, ...o } = {}) => { const q = new THREE.ShapeGeometry(new THREE.Shape(opening(h, far ? 3 : undefined).map(p => new THREE.Vector2(...p)))); q.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)); q.translate(2 * h.x, 0, 0); const n = q.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, -1); const ix = q.index; /* mirroring turned the winding round */ return b.add(m, q, [0, 0, z], { color, ...o }), ix; };

  // recessed window: frame, glass, steel grille, sill and sun shade
  b.window = (h, { color = 0x3e6b58, deep = .42, bars = true, sill = 'concrete', shade = 0, band, cols = h.w > 3 ? 2 : 1, stain = true } = {}) => {
    const { x, y, w, h: H } = h, y1 = y + H, f = .2, lit = p => p.y > y + H * .6 ? 0x2c3a42 : 0x55676e;
    if (far) { b.pane('steel', { ...h, w: w + .3, h: H + .15, y: y - .15 }, -.05, { color }); b.pane('glass', h, -.08, { color: 0x3d4c54 }); if (shade) b.box(sill, [w + 1.4, .3, shade], [x, y1 + .3, -shade / 2]); return; }
    b.pane('glass', h, deep + .1, { color: lit });
    if (h.arch) b.quads('steel', q => { const p = opening(h, 6), k = p.map(([a, c]) => [x + (a - x) * (1 - .36 / w), y + (c - y) * (1 - .18 / H)]); for (let i = 1; i < p.length; i++) q.add([...k[i], deep], [...k[i - 1], deep], [...p[i - 1], deep], [...p[i], deep], k[i], k[i - 1], p[i - 1], p[i]); }, { color });
    else { [[x - w / 2 + f / 2, y, f, H], [x + w / 2 - f / 2, y, f, H]].forEach(([a, c, i, j]) => b.box('steel', [i, j, .22], [a, c, deep], { color })); b.box('steel', [w - 2 * f, f, .22], [x, y1 - f, deep], { color }); }
    b.box('steel', [w, f, .22], [x, y, deep], { color }); for (let i = 1; i < cols; i++) b.box('steel', [.16, H - f, .2], [x - w / 2 + w * i / cols, y + f, deep], { color }); if (H > 3.4 && !h.arch) b.box('steel', [w - f, .14, .2], [x, y + H * .7, deep], { color });
    if (bars) { const n = Math.round(w / .5), dark = new THREE.Color(color).multiplyScalar(.75); for (let i = 1; i < n; i++) { const X = x - w / 2 + w * i / n, top = h.arch ? Math.min(...opening(h, 6).filter(p => Math.abs(p[0] - X) < w * .14).map(p => p[1]), y1) : y1; b.box('steel', [.07, top - y, .07], [X, y, .13], { color: dark }); } [.18, .5, .82].forEach(k => b.box('steel', [w, .12, .05], [x, y + (h.arch ? H * .7 : H) * k, .1], { color: dark })); }
    if (sill) b.box(sill, [w + .7, .28, .9], [x, y - .28, .05], { bev: .05 });
    if (shade) { b.box(sill, [w + 1.6, .34, shade], [x, y1 + .32, -shade / 2 + .1], { bev: .05 }); b.dirt('drip', { x0: x - w / 2 - .8, x1: x + w / 2 + .8, y0: y1 + .32, y1: y1 + .66, z: -shade + .07, off: x * 3 }); }
    if (band) { const t = .4; [[x - w / 2 - t / 2, y, t, H + t], [x + w / 2 + t / 2, y, t, H + t]].forEach(([a, c, i, j]) => b.box(band[0], [i, j, .14], [a, c, -.07], { color: band[1] })); b.box(band[0], [w, t, .14], [x, y1, -.07], { color: band[1] }); }
    if (stain && sill) b.dirt('drip', { x0: x - w / 2 - .4, x1: x + w / 2 + .4, y0: y - 2.4, y1: y - .28, off: x * 5 });
  };
  // panelled steel door, one or two leaves
  b.door = (h, { color = 0x2f7d6b, leaves = h.w > 4.5 ? 2 : 1, deep = .3, frame = 0x4a4f52, plain = false, trim } = {}) => {
    const { x, y, w, h: H } = h; if (far) { b.pane('steel', h, -.06, { color }); return; }
    const f = .22, lw = (w - 2 * f) / leaves, dark = new THREE.Color(color).multiplyScalar(.8), hi = trim ?? new THREE.Color(color).multiplyScalar(1.18);
    [-1, 1].forEach(s => b.box('steel', [f, H, .35], [x + s * (w - f) / 2, y, deep], { color: frame })); b.box('steel', [w - 2 * f, f, .35], [x, y + H - f, deep], { color: frame });
    for (let i = 0; i < leaves; i++) {
      const c = x - w / 2 + f + lw * (i + .5), hh = H - f; b.box('steel', [lw - .05, hh - .06, .14], [c, y + .06, deep + .06], { color });
      if (plain) { for (let k = 1; k < 4; k++) b.box('steel', [lw - .1, .14, .08], [c, y + hh * k / 4, deep - .04], { color: dark }); }
      else [[.06, .36], [.45, .1], [.58, .36]].forEach(([p, q]) => { b.box('steel', [lw - .5, hh * q, .12], [c, y + hh * p, deep - .02], { color: dark, bev: .05 }); if (q > .3) { const s = Math.min(lw - .9, hh * q - .5) * .6; b.box('steel', [s, s, .08], [c, y + hh * (p + q / 2) - s / 2, deep - .08], { color: hi, rot: [0, 0, PI / 4], bev: .03 }); } });
      const hx = leaves === 1 ? c + lw * .4 : c + (i ? -1 : 1) * lw * .42; b.box('steel', [.09, .7, .12], [hx, y + 3.1, deep - .14], { color: 0xd8c27a });
    }
    b.box('concrete', [w + .3, .22, 1.1], [x, y - .1, .1]);
  };
  // roller shutter in guides under a hood; open: 0 closed … 1 up
  b.shutter = (h, { color = 0xa9b2b6, open = 0, hood = true, deep = .25, guide = 0x565e63 } = {}) => {
    const { x, y, w, h: H } = h, y0 = y + H * open; if (far) { b.box('steel', [w, Math.max(.3, H * (1 - open)), .1], [x, y0, -.05], { color }); if (hood) b.box('steel', [w + .8, 1, .7], [x, y + H, -.35], { color: guide }); return; }
    b.quads('steel', q => { const n = Math.max(1, Math.round((H - open * H) / .34)), s = (y + H - y0) / n, l = x - w / 2, r = x + w / 2; for (let i = 0; i < n; i++) { const a = y0 + i * s, m = a + s * .55, c = a + s, o = deep - .1; q.add([r, a, deep], [l, a, deep], [l, m, o], [r, m, o], [r, a], [l, a], [l, m], [r, m]); q.add([r, m, o], [l, m, o], [l, c, deep], [r, c, deep], [r, m], [l, m], [l, c], [r, c]); } }, { color });
    b.box('steel', [w - .1, y + H - y0, .04], [x, y0, deep + .04], { color }); b.box('steel', [w - .1, .32, .22], [x, y0, deep - .04], { color: guide }); [-1, 1].forEach(s => { b.box('steel', [.3, H, .34], [x + s * (w / 2 - .1), y, deep - .06], { color: guide }); if (!open) b.box('steel', [.5, .16, .12], [x + s * w * .32, y + .5, deep - .2], { color: 0xc9a14a }); });
    if (hood) { b.box('steel', [w + .8, 1.15, .95], [x, y + H - .1, -.4], { color: guide, bev: .16 }); b.dirt('drip', { x0: x - w / 2 - .3, x1: x + w / 2 + .3, y0: y + H - .1, y1: y + H + 1, z: -.9, color: 0x6b4a30 }); }
    b.dirt('splash', { x0: x - w / 2 + .1, x1: x + w / 2 - .1, y0, y1: y0 + 2.6, z: deep - .13 });
  };
  // fixed louvre panel
  b.louvre = ({ x, y, w, h: H }, { color = 0x5d7f95, z = -.05 } = {}) => {
    if (far) return b.box('steel', [w, H, .16], [x, y, z - .02], { color }); const n = Math.round(H / .42), dark = new THREE.Color(color).multiplyScalar(.35);
    b.box('steel', [w, H, .05], [x, y, z + .04], { color: dark }); [-1, 1].forEach(s => b.box('steel', [.2, H + .3, .34], [x + s * w / 2, y - .15, z - .1], { color })); [0, H].forEach(k => b.box('steel', [w, .2, .34], [x, y + k - .1, z - .1], { color }));
    for (let i = 0; i < n; i++) b.box('steel', [w - .2, .06, .42], [x, y + H * (i + .5) / n, z - .1], { color, rot: [-.7, 0, 0] });
  };
  b.coping = (m, x0, x1, y, t = .75, { over = .18, h = .32, color } = {}) => b.box(m, [x1 - x0 + 2 * over, h, t + 2 * over], [(x0 + x1) / 2, y, t / 2], { bev: .08, color });
  // swan-neck wall lamp
  b.lamp = (x, y, { color = 0x3f4a4d, reach = 1.7 } = {}) => {
    if (far) return; b.cyl('steel', .22, .12, [x, y - .06, -.06], { seg: 8, color, rot: [PI / 2, 0, 0] }); b.tube('steel', [[x, y, -.05], [x, y + .75, -.55], [x, y + .7, -reach + .1], [x, y + .25, -reach]], .055, { color, n: 9 });
    b.cyl('steel', .62, .45, [x, y - .22, -reach], { top: .14, seg: 12, color }); b.cyl('steel', .3, .16, [x, y - .32, -reach], { top: .34, seg: 8, color: 0xfff1c9 });
  };
  // downpipe with brackets and a shoe; z is how far it stands off the wall
  b.downpipe = (x, y1, y0 = .3, { color = 0x8f999c, r = .17, z = -.3, neck } = {}) => { b.pipe('steel', [...(neck ? [neck] : []), [x, y1, z], [x, y0 + .4, z], [x, y0, z - .5]], r, { color, seg: 8 }); if (!far) for (let y = y0 + 2; y < y1; y += 5) b.box('steel', [.55, .12, .45], [x, y, z / 2 - .06], { color }); };
  // painted board; text is drawn by signs()
  b.board = (m, row, rows, [w, h], [x, y, z], { edge = 0x5a4632 } = {}) => { const q = new THREE.PlaneGeometry(w, h).rotateY(PI), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (rows - 1 - row + uv.getY(i)) / rows); b.box('steel', [w + .3, h + .3, .2], [x, y - .15, z], { color: edge }); b.add(m, q, [x, y + h / 2, z - .13]); };
  // filled sack lying on its side
  b.sack = ([x, y, z], { size = [2.7, .85, 1.6], turn = 0, color = 0xd9cba6, m = 'plasterWhite' } = {}) => { if (far) return b.box(m, size, [x, y, z], { color, rot: [0, turn, 0] }); const q = new THREE.SphereGeometry(1, 8, 5), p = q.attributes.position, f = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i), .3) * size[0] / 2, f(p.getY(i), .7) * size[1] / 2, f(p.getZ(i), .3) * size[2] / 2); q.computeVertexNormals(); return b.add(m, q, [x, y + size[1] / 2, z], { color, rot: [0, turn, 0] }); };
  return b;
}

// one texture with a board per row: rows = [[text, background, letters], …]
export function signs(name, rows) {
  return mat(name, { roughness: .6, map: canvasTex(name, 1024, (g, n) => {
    const r = rng(9), h = n / rows.length; rows.forEach(([text, bg, fg, sub], i) => {
      g.save(); g.translate(0, i * h); g.beginPath(); g.rect(0, 0, n, h); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, n, h); g.strokeStyle = fg; g.lineWidth = n * .008; g.strokeRect(n * .012, n * .012, n * .976, h - n * .024);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const size = h * (sub ? .46 : .6); g.font = `bold ${size}px "Trebuchet MS", Arial, sans-serif`; const k = Math.min(1, n * .88 / g.measureText(text).width); g.save(); g.translate(n / 2, h * (sub ? .4 : .53)); g.scale(k, 1); g.fillText(text, 0, 0); g.restore();
      if (sub) { g.font = `${h * .2}px Arial, sans-serif`; g.fillText(sub, n / 2, h * .78, n * .85); }
      for (let q = 0; q < 26; q++) { const x = r() * n, l = h * (.2 + r() * .7), w = 2 + r() * 9, a = g.createLinearGradient(0, 0, 0, l); a.addColorStop(0, `rgba(70,50,32,${.1 + r() * .22})`); a.addColorStop(1, 'rgba(70,50,32,0)'); g.fillStyle = a; g.fillRect(x, 0, w, l); }
      g.restore();
    });
  }) });
}
