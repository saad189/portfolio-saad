// Shared builder for mill equipment and yard items: beams, pipes, ladders, railings, bolts, flanges, valves, plus grime and wear.
// const s = yard(lod, seed); s.box(…); s.rod(…); return s.done('id').  All sizes in feet, y up, front = −z.
import * as THREE from 'three';
import { rng, mat, canvasTex, normalTex, finish, paint } from './kit.js';

export const C = { galv: 0xaeb5b8, steel: 0x7d858a, dark: 0x3b4044, black: 0x1d1f21, white: 0xe6e4dc, cream: 0xd8ceb4, blue: 0x44698c, green: 0x55806a, red: 0xa8352a, yellow: 0xe0a81c, orange: 0xc8641e, concrete: 0xa9a498, rust: 0x74452b, wood: 0x8a5f38, copper: 0xa9623a, brass: 0xb08d3e };
const V = a => a.isVector3 ? a : new THREE.Vector3(...a), DUST = new THREE.Color(0xa8926c);
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y = 0, z = 0) { // smooth value noise, 0…1
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
  const e = k => L(L(h3(X, Y, Z + k), h3(X + 1, Y, Z + k), u), L(h3(X, Y + 1, Z + k), h3(X + 1, Y + 1, Z + k), u), v); return L(e(0), e(1), w);
}
export const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// ---------- materials ----------
const grimeTex = () => canvasTex('mill-grime', 512, (c, n, r) => { // 8 ft tile, nearly white: stains, streaks, scratches
  c.fillStyle = '#ededed'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, R = 12 + r() * 60, k = r() < .55 ? '70,62,50' : '255,255,255'; for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); g.addColorStop(0, `rgba(${k},.045)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } }
  for (let i = 0; i < 120; i++) { const x = r() * n, y = r() * n, l = 30 + r() * 120, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(80,58,38,${.05 + r() * .13})`); g.addColorStop(1, 'rgba(80,58,38,0)'); c.fillStyle = g; c.fillRect(x, y, 1 + r() * 4, l); }
  for (let i = 0; i < 1500; i++) { c.fillStyle = r() < .5 ? 'rgba(50,44,36,.12)' : 'rgba(255,255,255,.18)'; c.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); }
});
const tri = m => { m.userData.tri = 8; return m; };              // UVs come from the world position, one tile = 8 ft
export const steelMat = () => tri(mat('mill-steel', { vertexColors: true, map: grimeTex(), metalness: .35, roughness: .5 }));
export const roughMat = () => tri(mat('mill-rough', { vertexColors: true, map: grimeTex(), metalness: 0, roughness: .82 }));

// one atlas for every small printed or glowing face: 4 × 4 cells
const CELLS = ['glass', 'weigh', 'gauge', 'fuel', 'led', 'warn', 'panel', 'level', 'sign', 'grille', 'petrol', 'fire', 'plate', 'diesel', 'fins', 'black'];
function atlas(c, n, glow) {
  const q = n / 4, at = (id, f) => { const i = CELLS.indexOf(id); c.save(); c.translate(i % 4 * q, Math.floor(i / 4) * q); c.beginPath(); c.rect(0, 0, q, q); c.clip(); c.scale(q / 256, q / 256); f(); c.restore(); };
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, T = (t, x, y, px, col, font = 'bold', sx = 1) => { c.save(); c.translate(x, y); c.scale(sx, 1); c.fillStyle = col; c.font = `${font} ${px}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0); c.restore(); };
  const seg = (t, x, y, w, h, col) => { const on = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }, k = w * .17; [...t].forEach((d, i) => { const X = x + i * w * 1.42; if (d === '.') return R(col, X - w * .25, y + h - k, k, k); const g = { a: [k, 0, w - 2 * k, k], g: [k, h / 2 - k / 2, w - 2 * k, k], d: [k, h - k, w - 2 * k, k], f: [0, k, k, h / 2 - k * 1.2], b: [w - k, k, k, h / 2 - k * 1.2], e: [0, h / 2 + k * .4, k, h / 2 - k * 1.4], c: [w - k, h / 2 + k * .4, k, h / 2 - k * 1.4] }; [...on[d]].forEach(s => R(col, X + g[s][0], y + g[s][1], g[s][2], g[s][3])); }); };
  R('#000', 0, 0, n, n);
  at('weigh', () => { if (!glow) R('#0c0d0e', 0, 0, 256, 256); seg('00000', 22, 48, 32, 160, '#ff2a12'); });
  at('fire', () => { const g = c.createRadialGradient(128, 200, 5, 128, 170, 170); g.addColorStop(0, '#ff9a2a'); g.addColorStop(.45, '#8a2606'); g.addColorStop(1, '#0a0503'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  at('fuel', () => { R(glow ? '#10180e' : '#b9c6a6', 0, 0, 256, 256); if (glow) return; ['1250.00', '0004.62', '0270.50'].forEach((t, i) => { R('#a7b695', 8, 8 + i * 82, 240, 74); seg(t, 24, 18 + i * 82, 22, 54, '#20281c'); }); });
  at('led', () => { R(glow ? '#4a4538' : '#f4f1e4', 0, 0, 256, 256); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { R(glow ? '#7a725c' : '#fffdf2', 12 + i * 41, 12 + j * 41, 27, 27); if (!glow) R('#e8d58a', 20 + i * 41, 20 + j * 41, 11, 11); } });
  if (glow) return;
  at('glass', () => { const g = c.createLinearGradient(0, 0, 200, 256); g.addColorStop(0, '#7f9aa8'); g.addColorStop(.35, '#435a66'); g.addColorStop(.36, '#5d7683'); g.addColorStop(.5, '#3a4f5a'); g.addColorStop(1, '#22313a'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  at('gauge', () => { R('#22252a', 0, 0, 256, 256); c.fillStyle = '#f3f1e8'; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = '#b3261a'; c.beginPath(); c.arc(128, 128, 92, -.5, .8); c.stroke(); c.strokeStyle = '#1a1a1a'; c.lineWidth = 5; for (let i = 0; i <= 10; i++) { const a = 2.35 + i * .47; c.beginPath(); c.moveTo(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82); c.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); c.stroke(); } c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(172, 62); c.stroke(); c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(128, 128, 14, 0, 7); c.fill(); });
  at('warn', () => { R('#e2ab1b', 0, 0, 256, 256); c.fillStyle = '#17181a'; c.beginPath(); c.moveTo(128, 20); c.lineTo(228, 176); c.lineTo(28, 176); c.fill(); c.fillStyle = '#e2ab1b'; c.beginPath(); c.moveTo(138, 56); c.lineTo(108, 118); c.lineTo(128, 118); c.lineTo(116, 166); c.lineTo(152, 104); c.lineTo(132, 104); c.fill(); T('خطرہ DANGER', 128, 216, 32, '#17181a'); });
  at('panel', () => { R('#b8bdbd', 0, 0, 256, 256); c.strokeStyle = '#6d7375'; c.lineWidth = 5; c.strokeRect(10, 10, 236, 236); R('#1a2024', 34, 34, 80, 48); R('#1a2024', 142, 34, 80, 48); [['#b32a1c', 46], ['#d99a1a', 100], ['#2f8a42', 154], ['#2f8a42', 208]].forEach(([k, x]) => { c.fillStyle = '#3b4043'; c.beginPath(); c.arc(x, 128, 20, 0, 7); c.fill(); c.fillStyle = k; c.beginPath(); c.arc(x, 128, 14, 0, 7); c.fill(); }); R('#23272a', 96, 172, 64, 52); });
  at('level', () => { R('#d9d5c6', 0, 0, 256, 256); R('#9fb8bd', 88, 0, 80, 110); R('#2f5b74', 88, 110, 80, 146); c.fillStyle = '#333'; for (let i = 0; i < 12; i++) c.fillRect(190, 12 + i * 21, i % 3 ? 26 : 50, 5); });
  at('sign', () => { R('#1e4f86', 0, 0, 256, 256); c.strokeStyle = '#f0eee4'; c.lineWidth = 6; c.strokeRect(8, 12, 240, 232); T('کمپیوٹرائزڈ کانٹا', 128, 84, 74, '#ffd94a', 'bold', .46); T('WEIGHBRIDGE 60 TON', 128, 182, 58, '#f4f2ea', 'bold', .36); });
  at('grille', () => { R('#d9d8cf', 0, 0, 256, 256); c.fillStyle = '#23272a'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.strokeStyle = '#c9c8bf'; c.lineWidth = 5; for (let i = 1; i < 7; i++) { c.beginPath(); c.arc(128, 128, i * 19, 0, 7); c.stroke(); } for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(i * .785) * 120, 128 + Math.sin(i * .785) * 120); c.stroke(); } });
  at('petrol', () => { R('#f0eee6', 0, 0, 256, 256); T('پٹرول', 128, 86, 100, '#1f6b3b'); T('PETROL', 128, 192, 58, '#1f6b3b'); });
  at('diesel', () => { R('#f0eee6', 0, 0, 256, 256); T('ڈیزل', 128, 86, 100, '#a8352a'); T('DIESEL', 128, 192, 60, '#a8352a'); });
  at('plate', () => { R('#e4e3db', 0, 0, 256, 256); for (let i = 0; i < 9; i++) R(i ? '#7b7f80' : '#2c5f92', 20, 20 + i * 25, i ? 90 + (i * 53) % 120 : 216, i ? 8 : 16); });
  at('fins', () => { R('#4a5052', 0, 0, 256, 256); for (let i = 0; i < 32; i++) R(i % 2 ? '#7f8688' : '#2b2f31', i * 8, 0, 4, 256); for (let i = 1; i < 8; i++) R('#a37048', 0, i * 32, 256, 2); });
}
export const panelMat = () => mat('mill-panel', { map: canvasTex('mill-atlas', 1024, (c, n) => atlas(c, n, false)), emissive: 0xffffff, emissiveMap: canvasTex('mill-atlas-glow', 512, (c, n) => atlas(c, n, true)), emissiveIntensity: 1.1, roughness: .22, metalness: .1 });

// ---------- geometry ----------
export function fromTris(pos, uv, nor) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; }
// convex faces → flat triangles, turned outwards from the centre
function hull(faces) {
  const c = new THREE.Vector3(); let k = 0; faces.forEach(f => f.forEach(p => { c.add(p); k++; })); c.divideScalar(k); const pos = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  faces.forEach(f => { n.crossVectors(a.subVectors(f[1], f[0]), b.subVectors(f[2], f[0])); const q = n.dot(a.subVectors(f[0], c)) < 0 ? [...f].reverse() : f; for (let i = 1; i < q.length - 1; i++) [q[0], q[i], q[i + 1]].forEach(p => pos.push(p.x, p.y, p.z)); });
  return fromTris(pos);
}
// body between two polygons with the same number of points (hoppers, ducts, profiles)
export function prismGeo(A, B) { A = A.map(V); B = B.map(V); return hull([A, B, ...A.map((p, i) => { const j = (i + 1) % A.length; return [p, A[j], B[j], B[i]]; })]); }
function boxGeo(w, h, d, c = 0) {
  const X = w / 2, Y = h / 2, Z = d / 2, v = (x, y, z) => new THREE.Vector3(x, y, z); if (!c) return new THREE.BoxGeometry(w, h, d).toNonIndexed(); c = Math.min(c, X * .8, Y * .8, Z * .8);
  const f = [], S = [-1, 1];
  for (const s of S) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; f.push(q.map(([a, b]) => v(s * X, a * (Y - c), b * (Z - c))), q.map(([a, b]) => v(a * (X - c), s * Y, b * (Z - c))), q.map(([a, b]) => v(a * (X - c), b * (Y - c), s * Z))); }
  for (const s of S) for (const t of S) f.push([-1, 1].flatMap(k => { const e = [v(s * X, t * (Y - c), k * (Z - c)), v(s * (X - c), t * Y, k * (Z - c))]; return k < 0 ? e : e.reverse(); }), [-1, 1].flatMap(k => { const e = [v(s * X, k * (Y - c), t * (Z - c)), v(s * (X - c), k * (Y - c), t * Z)]; return k < 0 ? e : e.reverse(); }), [-1, 1].flatMap(k => { const e = [v(k * (X - c), s * Y, t * (Z - c)), v(k * (X - c), s * (Y - c), t * Z)]; return k < 0 ? e : e.reverse(); }));
  for (const a of S) for (const b of S) for (const e of S) f.push([v(a * X, b * (Y - c), e * (Z - c)), v(a * (X - c), b * Y, e * (Z - c)), v(a * (X - c), b * (Y - c), e * Z)]);
  return hull(f);
}
// turned body around y from [[r, y], …] (bottom → top on the outside); corners over 40° stay sharp. tint(seg, ring) → colour per face
export function latheGeo(P, n, { tint, uvN = 1, uvV = 1, arc = Math.PI * 2, a0 = 0 } = {}) {
  const pos = [], nor = [], uv = [], col = [], K = [], c = new THREE.Color(); let L = 0; const len = [0];
  for (let i = 0; i < P.length - 1; i++) { const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy) || 1; K.push([dy / l, -dr / l]); len.push(L += l); }
  const N = (i, k) => { const a = K[i], b = K[k]; if (!b || a[0] * b[0] + a[1] * b[1] < .77) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  for (let i = 0; i < K.length; i++) { const p = P[i], q = P[i + 1], np = N(i, i - 1), nq = N(i, i + 1);
    for (let j = 0; j < n; j++) { const v = (e, m, J, y) => { const a = a0 + J / n * arc; pos.push(Math.cos(a) * e[0], e[1], Math.sin(a) * e[0]); nor.push(Math.cos(a) * m[0], m[1], Math.sin(a) * m[0]); uv.push(-J / n * uvN, y / uvV); }, t = [];
      if (q[0] > 1e-4) t.push([p, np, j, len[i]], [q, nq, j, len[i + 1]], [q, nq, j + 1, len[i + 1]]); if (p[0] > 1e-4) t.push([p, np, j, len[i]], [q, nq, j + 1, len[i + 1]], [p, np, j + 1, len[i]]);
      t.forEach(a => v(...a)); if (tint) { c.set(tint(j, i)); t.forEach(() => col.push(c.r, c.g, c.b)); } } }
  const g = fromTris(pos, uv, nor); if (tint) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
// tube through points; r is a number or (t) => radius
export function tubeGeo(pts, r, n = 8, cap = true) {
  pts = pts.map(V); const R = typeof r === 'function' ? r : () => r, m = pts.length, T = pts.map((p, i) => pts[Math.min(m - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  let X = new THREE.Vector3(0, 1, 0); if (Math.abs(T[0].y) > .9) X.set(1, 0, 0); X.cross(T[0]).normalize(); const ring = [], pos = [], nor = [], uv = [];
  pts.forEach((p, i) => { X.addScaledVector(T[i], -X.dot(T[i])).normalize(); const Y = new THREE.Vector3().crossVectors(T[i], X), q = []; for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, d = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a)); q.push([p.clone().addScaledVector(d, R(i / (m - 1))), d]); } ring.push(q); });
  const put = (v, d, a, b) => { pos.push(v.x, v.y, v.z); nor.push(d.x, d.y, d.z); uv.push(a, b); };
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = [i, j], b = [i, j + 1], c = [i + 1, j], d = [i + 1, j + 1]; [a, b, d, a, d, c].forEach(([k, l]) => put(...ring[k][l], l / n, k / (m - 1))); }
  if (cap) [0, m - 1].forEach(e => { const d = T[e].clone().multiplyScalar(e ? 1 : -1); for (let j = 1; j < n - 1; j++) (e ? [0, j, j + 1] : [0, j + 1, j]).forEach(k => put(ring[e][k][0], d, 0, 0)); });
  return fromTris(pos, uv, nor);
}
export function bend(pts, R = 1, k = 4) { // round the corners of a path
  pts = pts.map(V); if (!k) return pts; const o = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], a = pts[i - 1].clone().sub(p), b = pts[i + 1].clone().sub(p), r = Math.min(R, a.length() * .49, b.length() * .49); a.setLength(r).add(p); b.setLength(r).add(p); for (let j = 0; j <= k; j++) { const t = j / k; o.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p, 2 * t * (1 - t)).addScaledVector(b, t * t)); } }
  return [...o, pts[pts.length - 1]];
}

export function yard(lod = 0, seed = 1) {
  const root = new THREE.Group(), hi = !lod, R = rng(seed * 7919 + 3), s = { hi, lod, R, g: root };
  const add = s.add = (geo, color, m = steelMat(), at, rot) => { if (color !== undefined && color !== null) paint(geo, color); const o = new THREE.Mesh(geo, m); if (at) o.position.set(...at); if (rot) o.rotation.set(...rot); s.g.add(o); return o; };
  s.sub = (at, rot, f) => { const o = s.g, g = new THREE.Group(); g.position.set(...at); g.rotation.set(...rot); o.add(g); s.g = g; f(s); s.g = o; return g; };
  // box from corner to corner; c = bevel
  s.box = (x0, y0, z0, x1, y1, z1, color, { m, c = 0 } = {}) => add(boxGeo(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), hi ? c : 0), color, m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  // rectangular beam between two points: w across, h up
  s.bar = (a, b, w, h, color, { m, up = [0, 1, 0], c = 0 } = {}) => { a = V(a); b = V(b); const d = b.clone().sub(a), l = d.length(); d.normalize(); let U = V(up).clone(); if (Math.abs(U.dot(d)) > .98) U.set(0, 0, 1); const X = new THREE.Vector3().crossVectors(U, d).normalize(); U.crossVectors(d, X); const g = boxGeo(w, h, l, hi ? c : 0); g.applyMatrix4(new THREE.Matrix4().makeBasis(X, U, d).setPosition(a.clone().add(b).multiplyScalar(.5))); return add(g, color, m); };
  s.ibeam = (a, b, w, h, color, o = {}) => { if (!hi) return s.bar(a, b, w * .8, h, color, o); const A = V(a), B = V(b), d = B.clone().sub(A).normalize(), U = V(o.up || [0, 1, 0]).clone(); if (Math.abs(U.dot(d)) > .98) U.set(0, 0, 1); const X = new THREE.Vector3().crossVectors(U, d).normalize(); U.crossVectors(d, X); const t = w * .14; s.bar(A, B, t, h - 2 * t, color, { ...o, up: U }); [-1, 1].forEach(k => { const q = U.clone().multiplyScalar(k * (h - t) / 2); s.bar(A.clone().add(q), B.clone().add(q), w, t, color, { ...o, up: U }); }); };
  s.rod = (a, b, r, color, { m, n = 8, r2 = r, cap = false } = {}) => add(tubeGeo([a, b], t => r + (r2 - r) * t, hi ? n : Math.max(3, Math.min(6, n >> 1)), cap), color, m);
  s.pipe = (pts, r, color, { m, n = 10, R: bR = r * 2.4, k = 4, cap = true } = {}) => add(tubeGeo(hi ? bend(pts, bR, k) : pts, r, hi ? n : 4, cap && hi), color, m);
  s.lathe = (P, n, color, { m, at, rot, ...o } = {}) => add(latheGeo(P, hi ? n : (o.lo ?? Math.max(6, n >> 1)), o), o.tint ? undefined : color, m, at, rot);
  // solid disc / cylinder with an axis: 'x' | 'y' | 'z'
  const ROT = { y: [0, 0, 0], x: [0, 0, -Math.PI / 2], z: [Math.PI / 2, 0, 0], '-z': [-Math.PI / 2, 0, 0], '-x': [0, 0, Math.PI / 2] };
  s.cyl = (at, r, h, color, { axis = 'y', n = 16, r2 = r, c = 0, ...o } = {}) => { const e = hi ? c : 0, P = [[0, 0], [r - e, 0], ...(e ? [[r, e], [r2, h - e]] : [[r, 0], [r2, h]]), ...(e ? [[r2 - e, h]] : []), [0, h]]; if (!e) { P.splice(1, 1); } return s.lathe(P, n, color, { at, rot: ROT[axis], ...o }); };
  s.prism = (A, B, color, { m } = {}) => add(prismGeo(A, B), color, m);
  s.frus = (x, z, y0, w0, d0, y1, w1, d1, color, o = {}) => { const q = (w, d, y, X = x, Z = z) => [[X - w / 2, y, Z - d / 2], [X + w / 2, y, Z - d / 2], [X + w / 2, y, Z + d / 2], [X - w / 2, y, Z + d / 2]]; return s.prism(q(w0, d0, y0), q(w1, d1, y1, o.x1 ?? x, o.z1 ?? z), color, o); };
  // atlas picture on a w × h quad; face: '-z' front, '+z', '-x', '+x', '+y'
  s.pic = (cell, at, w, h, face = '-z', rot) => { const g = new THREE.PlaneGeometry(w, h), i = CELLS.indexOf(cell), u = g.attributes.uv, e = .004; for (let k = 0; k < 4; k++) u.setXY(k, (i % 4 + e + u.getX(k) * (1 - 2 * e)) / 4, 1 - (Math.floor(i / 4) + e + (1 - u.getY(k)) * (1 - 2 * e)) / 4); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...({ '-z': [0, Math.PI, 0], '+z': [0, 0, 0], '-x': [0, -Math.PI / 2, 0], '+x': [0, Math.PI / 2, 0], '+y': [-Math.PI / 2, 0, 0], '-y': [Math.PI / 2, 0, 0] })[face]))); return add(g, null, panelMat(), at, rot); };
  s.bolts = (list, r = .07, h = .07, color = C.steel, axis = 'y') => { if (hi) list.forEach(p => { const g = latheGeo([[r, 0], [r, h], [0, h]], 5); add(g, color, steelMat(), p, ROT[axis]); }); };
  s.flange = (at, r, axis = 'y', color = C.steel, { t = .12, bolts = 6 } = {}) => { if (!hi) return; const o = { x: [t / 2, 0, 0], y: [0, t / 2, 0], z: [0, 0, t / 2] }[axis]; s.cyl(at.map((v, i) => v - o[i]), r, t, color, { axis, n: 14 }); s.sub(at, ROT[axis], () => s.bolts([...Array(bolts)].map((_, i) => { const a = i / bolts * 6.283; return [Math.cos(a) * r * .82, t / 2, Math.sin(a) * r * .82]; }), .045, .06, C.dark)); };
  s.wheel = (at, r, axis = 'y', color = C.red) => { if (!hi) return; const g = new THREE.TorusGeometry(r, r * .1, 4, 14).toNonIndexed(); g.rotateX(Math.PI / 2); s.sub(at, ROT[axis], () => { add(g, color); s.rod([-r, 0, 0], [r, 0, 0], r * .07, color, { n: 4 }); s.rod([0, 0, -r], [0, 0, r], r * .07, color, { n: 4 }); }); };
  // valve in a pipe running along `along`, hand wheel on the `stem` axis side
  s.valve = (at, r, along = 'x', stem = 'y', color = C.blue) => { if (!hi) return; const l = r * 3.2, o = { x: [l / 2, 0, 0], y: [0, l / 2, 0], z: [0, 0, l / 2] }; s.lathe([[r * 1.5, 0], [r * 1.5, l * .14], [r * 1.05, l * .16], [r * 1.6, l * .5], [r * 1.05, l * .84], [r * 1.5, l * .86], [r * 1.5, l], [0, l]], 12, color, { at: at.map((v, i) => v - o[along][i]), rot: ROT[along] }); const u = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-z': [0, 0, -1], '-x': [-1, 0, 0] }[stem], e = k => at.map((v, i) => v + u[i] * k); s.rod(at, e(r * 2.4), r * .7, color, { n: 8 }); s.rod(e(r * 2), e(r * 4.4), r * .18, C.steel, { n: 6 }); s.wheel(e(r * 4), r * 1.7, stem.replace('-', '')); };
  s.ladderLine = (a, b, side, w = 1.4, color = C.galv, gap = 1) => { a = V(a); b = V(b); const S = V(side).clone().multiplyScalar(w / 2), l = a.distanceTo(b); [-1, 1].forEach(k => s.bar(a.clone().addScaledVector(S, k), b.clone().addScaledVector(S, k), hi ? .1 : .16, .2, color)); if (hi) for (let y = gap / 2; y < l; y += gap) { const p = a.clone().lerp(b, y / l); s.rod(p.clone().sub(S), p.clone().add(S), .045, color, { n: 5 }); } };
  // vertical ladder: p = [x, z] on the wall, n = outward [nx, nz]; cage starts at `cage`
  s.ladder = (p, n, y0, y1, { off = .7, w = 1.4, cage = 0, color = C.galv, cageColor = C.yellow, from = y0, top = 3.4 } = {}) => {
    const x = p[0] + n[0] * off, z = p[1] + n[1] * off, sd = [-n[1], 0, n[0]]; s.ladderLine([x, y0, z], [x, y1 + (top ? .1 : 0), z], sd, w, color);
    if (!hi) { if (cage) s.rod([x + n[0] * 2, cage, z + n[1] * 2], [x + n[0] * 2, y1 + top, z + n[1] * 2], .07, cageColor); return; }
    for (let y = Math.max(from, y0) + 1; y < y1; y += 5) [-1, 1].forEach(k => { const X = sd[0] * k * w / 2, Z = sd[2] * k * w / 2; s.bar([p[0] + X, y, p[1] + Z], [x + X, y, z + Z], .08, .16, color); });
    if (!cage) return; const Q = 1.15, arc = t => { const a = (t - .5) * Math.PI * 1.28, o = Math.cos(a) * Q + Q * .72, l = Math.sin(a) * Q; return [x + n[0] * o + sd[0] * l, z + n[1] * o + sd[2] * l]; };
    const hoop = y => { const q = []; q.push([x - sd[0] * w / 2, y, z - sd[2] * w / 2]); for (let i = 0; i <= 8; i++) { const [a, b] = arc(i / 8); q.push([a, y, b]); } q.push([x + sd[0] * w / 2, y, z + sd[2] * w / 2]); add(tubeGeo(q, .05, 4, false), cageColor); };
    const Y1 = y1 + top, N = Math.max(1, Math.round((Y1 - cage) / 3)); for (let i = 0; i <= N; i++) hoop(cage + (Y1 - cage) * i / N); [0, .25, .5, .75, 1].forEach(t => { const [a, b] = arc(t); s.rod([a, cage, b], [a, Y1, b], .045, cageColor, { n: 4 }); });
    if (top) [-1, 1].forEach(k => s.rod([x + sd[0] * k * w / 2, y1, z + sd[2] * k * w / 2], [x + sd[0] * k * w / 2, Y1, z + sd[2] * k * w / 2], .06, color, { n: 5 }));
  };
  // hand railing along a path of [x, y, z] deck points
  s.rail = (pts, { h = 3.4, color = C.yellow, gap = 4, r = .065, toe = true } = {}) => { for (let i = 0; i < pts.length - 1; i++) { const a = V(pts[i]), b = V(pts[i + 1]), l = a.distanceTo(b), k = hi ? Math.max(1, Math.round(l / gap)) : 1, up = y => new THREE.Vector3(0, y, 0); for (let j = i ? 1 : 0; j <= k; j++) { const p = a.clone().lerp(b, j / k); s.rod(p, p.clone().add(up(h)), r, color, { n: 6 }); } s.rod(a.clone().add(up(h)), b.clone().add(up(h)), r * 1.15, color, { n: 6 }); if (hi) { s.rod(a.clone().add(up(h * .52)), b.clone().add(up(h * .52)), r * .8, color, { n: 5 }); if (toe) s.bar(a.clone().add(up(.2)), b.clone().add(up(.2)), .05, .35, color); } } };
  // open grating deck with a channel frame; y = walking surface
  s.deck = (x0, z0, x1, z1, y, color = C.blue, grid = C.steel) => { if (!hi) return s.box(x0, y - .35, z0, x1, y, z1, color); const X = x1 - x0 < z1 - z0; [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]].forEach(([a, b, c, d]) => s.bar([a, y - .25, b], [c, y - .25, d], .14, .5, color)); const L = X ? z1 - z0 : x1 - x0, n = Math.round(L / .36); for (let i = 1; i < n; i++) { const t = i / n * L; X ? s.bar([x0, y - .07, z0 + t], [x1, y - .07, z0 + t], .05, .13, grid) : s.bar([x0 + t, y - .07, z0], [x0 + t, y - .07, z1], .05, .13, grid); } const W = X ? x1 - x0 : z1 - z0, m = Math.max(2, Math.round(W / 1)); for (let i = 1; i < m; i++) { const t = i / m * W; X ? s.bar([x0 + t, y - .1, z0], [x0 + t, y - .1, z1], .05, .1, grid) : s.bar([x0, y - .1, z0 + t], [x1, y - .1, z0 + t], .05, .1, grid); } };
  // stair from a (bottom, centre of width) to b (top); side = horizontal unit vector across
  s.stairs = (a, b, side, { w = 2.6, color = C.blue, rail = C.yellow, h = 3.2 } = {}) => { a = V(a); b = V(b); const S = V(side), n = Math.max(2, Math.round((b.y - a.y) / .68)), o = k => S.clone().multiplyScalar(k * w / 2); [-1, 1].forEach(k => { s.bar(a.clone().add(o(k)), b.clone().add(o(k)), .14, .75, color); s.rod(a.clone().add(o(k)).add(V([0, h, 0])), b.clone().add(o(k)).add(V([0, h, 0])), .075, rail, { n: 6 }); if (hi) s.rod(a.clone().add(o(k)).add(V([0, h * .52, 0])), b.clone().add(o(k)).add(V([0, h * .52, 0])), .05, rail, { n: 5 }); const m = hi ? 4 : 1; for (let i = 0; i <= m; i++) { const p = a.clone().lerp(b, i / m).add(o(k)); s.rod(p, p.clone().add(V([0, h, 0])), .065, rail, { n: 6 }); } }); if (hi) { const run = V([b.x - a.x, 0, b.z - a.z]).normalize().multiplyScalar(.42); for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); s.bar(p.clone().add(o(-1)), p.clone().add(o(1)), run.length() * 2, .1, C.steel); } } else s.bar(a, b, w, .15, C.steel); };
  // electric motor along +x or +z etc. from `at` (mounting face centre), dir = unit axis with sign
  s.motor = (at, axis = 'x', sign = 1, r = .45, l = 1.4, color = C.blue) => { const rot = { x: [0, 0, sign > 0 ? -Math.PI / 2 : Math.PI / 2], z: [sign > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], y: [0, 0, 0] }[axis]; s.sub(at, rot, () => { if (!hi) return s.cyl([0, 0, 0], r, l, color, { n: 12 }); s.lathe([[0, 0], [r * 1.12, 0], [r * 1.12, .08], [r * .86, .1], [r * .86, l * .74], [r * 1.02, l * .75], [r * 1.02, l * .95], [r * .8, l], [0, l]], 14, color); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; s.bar([Math.cos(a) * r * .93, l * .1, Math.sin(a) * r * .93], [Math.cos(a) * r * .93, l * .73, Math.sin(a) * r * .93], .03, r * .2, color, { up: [Math.cos(a), 0, Math.sin(a)] }); } }); if (hi && axis !== 'y') { const p = at.slice(); p[axis === 'x' ? 0 : 2] += sign * l * .45; s.box(p[0] - .2, p[1] + r * .8, p[2] - .2, p[0] + .2, p[1] + r * 1.4, p[2] + .2, color, { c: .04 }); } };
  // bake, add grime and dust, then the kit's finish()
  s.done = (id, { dust = 1.6, amount = .5, wear = .16 } = {}) => {
    root.updateMatrixWorld(true); const out = new THREE.Group(), p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
    root.traverse(o => {
      if (!o.isMesh) return; let g = o.geometry; if (g.index) g = g.toNonIndexed(); g.applyMatrix4(o.matrixWorld); const P = g.attributes.position, N = g.attributes.normal, k = o.material.userData.tri;
      if (k) { const uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i += 3) { n.set(0, 0, 0); for (let j = 0; j < 3; j++) n.add(p.fromBufferAttribute(N, i + j)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); for (let j = i; j < i + 3; j++) { p.fromBufferAttribute(P, j); uv[j * 2] = (ay > ax && ay > az || az >= ax ? p.x : p.z) / k; uv[j * 2 + 1] = (ay > ax && ay > az ? p.z : p.y) / k; } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      if (o.material.vertexColors && g.attributes.color && !g.userData.clean) { const K = g.attributes.color; for (let i = 0; i < P.count; i += 3) { const y = [0, 1, 2].map(j => P.getY(i + j)), tall = Math.max(...y) - Math.min(...y); for (let j = i; j < i + 3; j++) { p.fromBufferAttribute(P, j); c.fromBufferAttribute(K, j).multiplyScalar(1 - wear / 2 + wear * noise(p.x * .7, p.y * .7, p.z * .7)); let d = 0; if (dust && tall < 5) d = Math.max(0, 1 - p.y / dust) ** 1.5 * amount; if (N.getY(j) > .6) d = Math.max(d, .16 * noise(p.x * 1.7, 1, p.z * 1.7)); c.lerp(DUST, d); K.setXYZ(j, c.r, c.g, c.b); } } }
      out.add(new THREE.Mesh(g, o.material));
    });
    return finish(out, id);
  };
  return s;
}
