// Surface library: tileable wall, roof and ground materials, drawn on canvas once and shared by every building.
//   surf('brick')            → MeshStandardMaterial with colour, normal and roughness maps, made on first use
//   feet(geometry)           → sets UVs in feet (box-like shapes); 1 UV unit = 1 ft on every surface here
//   SURFACES[name].tile      → how many feet one texture tile covers
// Every surface uses vertex colours as a tint: feet() adds white ones if the geometry has none, paint() sets others.
import * as THREE from 'three';
import { mat, canvasTex, rng } from './kit.js';

// ---------- noise that wraps ----------
const fields = new Map();
// value noise, fx × fy cells per tile, each octave twice as fine; stretched to 0…1
function field(n, fx, fy = fx, oct = 4, seed = 1) {
  const key = [n, fx, fy, oct, seed].join(); if (fields.has(key)) return fields.get(key);
  const out = new Float32Array(n * n); let amp = 1;
  for (let o = 0; o < oct; o++, amp *= 0.5) {
    const cx = Math.min(n, fx << o), cy = Math.min(n, fy << o), r = rng(seed * 131 + o * 17 + 3), g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = r();
    const X = new Int32Array(n), X1 = new Int32Array(n), U = new Float32Array(n);
    for (let x = 0; x < n; x++) { const f = x * cx / n, i = Math.floor(f), u = f - i; X[x] = i; X1[x] = (i + 1) % cx; U[x] = u * u * (3 - 2 * u); }
    const row = (j, to) => { const a = (j % cy) * cx; for (let x = 0; x < n; x++) { const p = g[a + X[x]]; to[x] = p + (g[a + X1[x]] - p) * U[x]; } return to; };   // one line of cells, stretched to n
    let P = new Float64Array(n), Q = row(0, new Float64Array(n));
    for (let y = 0, at = -1; y < n; y++) {
      const f = y * cy / n, j = Math.floor(f), v0 = f - j, v = v0 * v0 * (3 - 2 * v0), k = y * n; if (j !== at) { at = j; [P, Q] = [Q, P]; row(j + 1, Q); }
      for (let x = 0; x < n; x++) out[k + x] += (P[x] + (Q[x] - P[x]) * v) * amp;
    }
  }
  let lo = 9, hi = -9; for (let i = 0; i < out.length; i++) { const v = out[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  fields.set(key, out); return out;
}
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
const mix3 = (o, c, t) => { if (!t) return; o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; };

// a drawn layer that wraps: shapes = list of (ctx) => void, each repeated over the edges; returns RGBA bytes
function layer(n, shapes) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
  for (const dx of [0, -n, n]) for (const dy of [0, -n, n]) { g.setTransform(1, 0, 0, 1, dx, dy); shapes.forEach(s => s(g)); }
  return g.getImageData(0, 0, n, n).data;
}
// jagged cracks as random walks
function cracks(n, count, len, r, width = 1.4) {
  return Array.from({ length: count }, () => {
    let x = r() * n, y = r() * n, a = r() * 6.28; const pts = [[x, y]], k = len * (0.4 + r());
    for (let i = 0; i < k; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * n * 0.008; y += Math.sin(a) * n * 0.008; pts.push([x, y]); }
    return g => { g.strokeStyle = '#000'; for (let i = 1; i < pts.length; i++) { g.lineWidth = width * (1 - i / pts.length * 0.7); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); } };
  });
}

// px(x, y, i, out): out.c = sRGB colour, out.h = height in inches, out.r = roughness
function maps(name, n, tile, depth, setup) {
  const px = setup(n, rng(name.length * 31 + 5)), half = limit < 1024 ? 1 : 0, rn = n >> half, col = new Uint8ClampedArray(n * n * 4), H = new Float32Array(n * n), R = new Float64Array(rn * rn), ru = new Uint8ClampedArray(rn * rn * 4), nm = new Uint8ClampedArray(n * n * 4), o = { c: [0, 0, 0], h: 0, r: 0.9 };
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    px(x, y, i, o); const k = i * 4; col[k] = o.c[0]; col[k + 1] = o.c[1]; col[k + 2] = o.c[2]; R[(y >> half) * rn + (x >> half)] += o.r; col[k + 3] = nm[k + 3] = 255; H[i] = o.h;
  }
  for (let i = 0; i < R.length; i++) { ru[i * 4 + 1] = R[i] * (half ? 63.75 : 255); ru[i * 4 + 3] = 255; } touch?.(col, n);
  const s = depth / 12 / (2 * tile / n), m = n - 1;                      // real slope × depth
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const a = (H[y * n + ((x - 1) & m)] - H[y * n + ((x + 1) & m)]) * s, b = (H[((y + 1) & m) * n + x] - H[((y - 1) & m) * n + x]) * s, l = 127.5 / Math.sqrt(a * a + b * b + 1), k = i * 4;
    nm[k] = a * l + 127.5; nm[k + 1] = b * l + 127.5; nm[k + 2] = l + 127.5;
  }
  const tex = (suffix, data, isData, n) => canvasTex(`${name}-${suffix}`, n, g => g.putImageData(new ImageData(data, n, n), 0, 0), { repeat: [1 / tile, 1 / tile], data: isData });
  return { map: tex('colour', col, false, n), normalMap: tex('normal', nm, true, n), roughnessMap: tex('rough', ru, true, rn), roughness: 1 };
}

// ---------- the drawings ----------
const DRAW = {
  // Punjab brick, 9 × 3 in, English bond: a row of long faces, then a row of short ends
  brick: [1024, 7.5, 1.1, (n, r) => {
    const L = field(n, 3, 3, 4, 2), M = field(n, 14, 14, 4, 3), G = field(n, 180, 180, 2, 4), R = Array.from({ length: 600 }, r), Q = Array.from({ length: 600 }, r);
    const pal = [[176, 88, 62], [190, 103, 70], [160, 76, 56], [201, 121, 86], [183, 94, 72]];
    return (x, y, i, o) => {
      const Y = (y + .5) / n * 30, row = Math.floor(Y), k = row % 2 ? 20 : 10, X = ((x + .5) / n * k + (row % 2 ? .5 : 0)) % k, b = Math.floor(X), id = row * 20 + b, fx = X - b, fy = Y - row, w = 90 / k;
      const dx = Math.min(fx, 1 - fx) * w, dy = Math.min(fy, 1 - fy) * 3, e = Math.min(dx, dy, Math.hypot(Math.min(dx, .4), Math.min(dy, .4)) * .8), s = step(.12, .34, e + (M[i] - .5) * .22);
      const p = pal[Math.floor(R[id] * 5)], t = .93 + Q[id] * .14, dark = R[(id * 7 + 3) % 600] > .965 ? .76 : 1; o.c[0] = p[0] * t * dark; o.c[1] = p[1] * t * dark; o.c[2] = p[2] * t * dark;
      const g = .88 + G[i] * .16 + M[i] * .08; o.c[0] *= g; o.c[1] *= g; o.c[2] *= g;
      mix3(o.c, [212, 186, 162], step(.62, .95, L[i] * .75 + M[i] * .3) * .3);          // salt bloom
      const m = 146 + G[i] * 34 + (L[i] - .5) * 26, q = 1 - s; mix3(o.c, [m, m * .92, m * .8], q); if (e < .5) { const a = 1 - (1 - e / .5) * .16; o.c[0] *= a; o.c[1] *= a; o.c[2] *= a; }
      o.h = s * .22 + G[i] * .05 + M[i] * .05 + Q[id] * .06 * s; o.r = .86 + G[i] * .1;
    };
  }],
  // painted lime / cement plaster, near-white so a tint can colour it
  plaster: [1024, 12, 1.6, (n, r) => {
    const L = field(n, 2, 2, 5, 5), M = field(n, 10, 10, 4, 6), T = field(n, 9, 30, 3, 7), G = field(n, 256, 256, 1, 8), S = field(n, 40, 3, 3, 9), F = field(n, 60, 60, 3, 10), C = layer(n, cracks(n, 9, 26, r, 1.2)), W = n - 1;
    return (x, y, i, o) => {
      const l2 = L[(((y + 400) & W) * n) + ((x + 300) & W)], v = 226 + (L[i] - .5) * 22 + (T[i] - .5) * 10 + (G[i] - .5) * 9 - step(.55, .9, S[i]) * 9, wear = step(.66, .92, l2), ck = C[i * 4 + 3] / 255;
      o.c[0] = v; o.c[1] = v * .992; o.c[2] = v * .97; mix3(o.c, [196, 186, 168], wear * .4);
      const peel = step(.93, .95, M[i] * .8 + l2 * .3 + (F[i] - .5) * .16); mix3(o.c, [190, 182, 168], peel * .6);   // paint gone, cement shows
      mix3(o.c, [120, 112, 100], ck * .5); o.h = T[i] * .1 + M[i] * .09 + G[i] * .018 - ck * .05 - peel * .05; o.r = .84 + G[i] * .08 + peel * .06;
    };
  }],
  concrete: [1024, 16, 1.5, (n, r) => {
    const L = field(n, 3, 3, 5, 11), M = field(n, 20, 20, 4, 12), G = field(n, 220, 220, 2, 13), S = field(n, 60, 3, 3, 14), C = layer(n, [...cracks(n, 5, 40, r, 1.6), ...Array.from({ length: 420 }, () => { const x = r() * n, y = r() * n, s = .6 + r() * r() * 3.2; return g => { g.fillStyle = 'rgba(0,0,0,.75)'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }; })]);
    return (x, y, i, o) => {
      const v = 172 + (L[i] - .5) * 26 + (M[i] - .5) * 18 + (G[i] - .5) * 24 - step(.55, .95, S[i]) * 14, p = C[i * 4 + 3] / 255, f = (y / n * 8) % 1, line = f < .016 ? 1 : 0;   // board joints every 2 ft
      o.c[0] = v; o.c[1] = v * .975; o.c[2] = v * .925; mix3(o.c, [98, 92, 84], p * .55 + line * .22); o.h = M[i] * .12 + G[i] * .07 - p * .12 - line * .08; o.r = .88 + G[i] * .1;
    };
  }],
  // cast yard slabs, 8 × 8 ft, 3 × 3 to a tile
  slabs: [1024, 24, 1.6, (n, r) => {
    const L = field(n, 3, 3, 5, 15), M = field(n, 24, 24, 4, 16), G = field(n, 256, 256, 1, 17), B = field(n, 6, 200, 2, 18), R = Array.from({ length: 9 }, r), W = n - 1;
    const C = layer(n, cracks(n, 7, 34, r, 1.3)), O = layer(n, Array.from({ length: 7 }, () => { const x = r() * n, y = r() * n, s = 16 + r() * 36; return g => { const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(.5, 'rgba(0,0,0,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); }; }));
    return (x, y, i, o) => {
      const X = (x + .5) / n * 3, Y = (y + .5) / n * 3, id = Math.floor(Y) * 3 + Math.floor(X), fx = X % 1, fy = Y % 1, d = Math.min(fx, 1 - fx, fy, 1 - fy) * 96 + (M[i] - .5) * .5, j = 1 - step(.35, .95, d), l2 = L[(((y + 311) & W) * n) + ((x + 517) & W)];
      const v = 176 + (R[id] - .5) * 18 + (L[i] - .5) * 30 + (M[i] - .5) * 14 + (G[i] - .5) * 16 + (B[i] - .5) * 9, ck = C[i * 4 + 3] / 255, oil = O[i * 4 + 3] / 255 * M[i];
      o.c[0] = v; o.c[1] = v * .965; o.c[2] = v * .895; mix3(o.c, [188, 166, 132], step(.5, .95, l2) * .5); mix3(o.c, [92, 84, 74], oil * .75);
      mix3(o.c, [104, 92, 74], j * .8 + ck * .45); if (d < 4) { const e = .93 + .07 * d / 4; o.c[0] *= e; o.c[1] *= e; o.c[2] *= e; }
      o.h = -j * .5 + M[i] * .1 + G[i] * .05 + B[i] * .05 - ck * .15 + R[id] * .1; o.r = .9 - oil * .3 + G[i] * .06;
    };
  }],
  asphalt: [1024, 16, 1.2, (n, r) => {
    const L = field(n, 3, 3, 5, 19), M = field(n, 26, 26, 3, 20), G = field(n, 340, 340, 1, 21), K = field(n, 512, 512, 1, 22), W = n - 1, C = layer(n, cracks(n, 8, 50, r, 1.7));
    return (x, y, i, o) => {
      const l2 = L[(((y + 211) & W) * n) + ((x + 617) & W)], st = step(.72, .95, G[i]), v = 82 + (L[i] - .5) * 24 + (M[i] - .5) * 12 + (K[i] - .5) * 26 + st * 42, ck = C[i * 4 + 3] / 255;
      o.c[0] = v; o.c[1] = v * .985; o.c[2] = v * .965; mix3(o.c, [168, 150, 122], step(.4, 1, l2) * .3 + .08); mix3(o.c, [44, 42, 40], ck * .7);
      o.h = G[i] * .16 + K[i] * .05 + M[i] * .1 - ck * .2; o.r = .86 + K[i] * .12;
    };
  }],
  // box-profile sheet: a rib every foot (on the whole-foot lines), two shallow swages between, a lap and screws every 8 / 4 ft
  sheet: [1024, 16, 1, (n, r) => sheet(n, false)], rust: [1024, 16, 1, (n, r) => sheet(n, true)],
  // clay pan-and-roll tiles, 8 in wide, 12 in to the weather
  tiles: [1024, 8, .8, (n, r) => {
    const L = field(n, 3, 3, 4, 27), M = field(n, 20, 20, 4, 28), G = field(n, 200, 200, 2, 29), R = Array.from({ length: 96 }, r), Q = Array.from({ length: 96 }, r);
    return (x, y, i, o) => {
      const X = (x + .5) / n * 12, c = Math.floor(X), fx = X - c, Y = (y + .5) / n * 8 + (Q[c] - .5) * .06 + 8, rw = Math.floor(Y) % 8, fy = Y - Math.floor(Y), id = rw * 12 + c;   // fy: 0 = under the row above, 1 = lower lip
      const pr = Math.sin(fx * Math.PI), roll = Math.pow(pr, .55), lip = 1 - step(0, .1, fy), t = .8 + R[id] * .3;
      o.c[0] = mix(178, 204, Q[id]) * t; o.c[1] = mix(88, 118, Q[id]) * t; o.c[2] = mix(58, 82, Q[id]) * t; const s = (.5 + .5 * roll) * (1 - lip * .5) * (.9 + G[i] * .16); o.c[0] *= s; o.c[1] *= s; o.c[2] *= s;
      mix3(o.c, [96, 88, 70], step(.55, .95, L[i] * .7 + M[i] * .35) * .55); mix3(o.c, [206, 178, 150], step(.6, 1, M[i]) * .18 * roll); o.h = roll * 2.2 + fy * .9 + G[i] * .07 + M[i] * .12; o.r = .84 + G[i] * .12;
    };
  }],
  earth: [1024, 20, 2.2, (n, r) => {
    const L = field(n, 3, 3, 5, 31), M = field(n, 18, 18, 5, 32), G = field(n, 256, 256, 2, 33), W = n - 1, P = layer(n, Array.from({ length: 520 }, () => { const x = r() * n, y = r() * n, s = .8 + r() * r() * 4, a = r() * 3, k = 110 + r() * 90; return g => { g.fillStyle = `rgb(${k},${k * .92},${k * .8})`; g.beginPath(); g.ellipse(x, y, s, s * .7, a, 0, 7); g.fill(); }; }));
    return (x, y, i, o) => {
      const l2 = L[(((y + 401) & W) * n) + ((x + 157) & W)], v = .84 + L[i] * .2 + (M[i] - .5) * .16 + (G[i] - .5) * .14, p = P[i * 4 + 3] / 255;
      o.c[0] = 190 * v; o.c[1] = 160 * v; o.c[2] = 120 * v; mix3(o.c, [142, 114, 82], step(.55, .95, l2) * .4); mix3(o.c, [P[i * 4], P[i * 4 + 1], P[i * 4 + 2]], p * .75);
      o.h = M[i] * .55 + G[i] * .12 + L[i] * .5 + p * .18; o.r = .93 + G[i] * .06;
    };
  }],
  // tired grass over dry earth
  grass: [1024, 18, 1.4, (n, r) => {
    const L = field(n, 4, 4, 4, 35), M = field(n, 16, 16, 4, 36), G = field(n, 256, 256, 2, 37), W = n - 1, blades = [];
    const greens = [[104, 126, 56], [126, 144, 66], [88, 110, 50], [148, 152, 80], [172, 162, 98], [116, 134, 60]];
    for (let k = 0; k < 21000; k++) { const x = r() * n, y = r() * n, i = (Math.floor(y) & W) * n + (Math.floor(x) & W); if (L[i] * .6 + M[i] * .5 < .36 + r() * .2) continue; const c = greens[Math.floor(r() * 6)], t = .74 + r() * .42, a = -1.57 + (r() - .5) * 2.6, l = 5 + r() * 9; blades.push([x, y, Math.cos(a) * l, Math.sin(a) * l, `rgb(${c.map(v => v * t | 0)})`, 1 + r() * 1.3]); }
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = 'round';
    for (const [x, y, dx, dy, s, w] of blades) { g.strokeStyle = s; g.lineWidth = w; for (const ox of x < 16 ? [0, n] : x > n - 16 ? [0, -n] : [0]) for (const oy of y < 16 ? [0, n] : y > n - 16 ? [0, -n] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + dx * .3, y + oy + dy * .7, x + ox + dx, y + oy + dy); g.stroke(); } }
    const B = g.getImageData(0, 0, n, n).data;
    return (x, y, i, o) => { const v = .82 + (M[i] - .5) * .2 + G[i] * .18, b = B[i * 4 + 3] / 255; o.c[0] = 168 * v; o.c[1] = 146 * v; o.c[2] = 102 * v; mix3(o.c, [118, 124, 68], step(.35, .7, L[i]) * .55); mix3(o.c, [B[i * 4], B[i * 4 + 1], B[i * 4 + 2]], b); const lum = (o.c[1] - 90) / 100; o.h = b * (.35 + lum * .7) + M[i] * .5; o.r = .95; };
  }],
  // furrows 2 ft apart, running along v
  plough: [1024, 16, .8, (n, r) => {
    const L = field(n, 3, 3, 4, 39), M = field(n, 30, 30, 4, 40), G = field(n, 220, 220, 2, 41), S = field(n, 4, 4, 3, 42), C = field(n, 56, 40, 3, 43);
    return (x, y, i, o) => {
      const X = (x + .5) / n * 8 + (S[i] - .5) * .22 + (M[i] - .5) * .16, f = .5 + .5 * Math.cos(X * 2 * Math.PI), clod = step(.45, .8, C[i]), h = f * .75 + clod * .3 * (0.4 + f), v = .62 + h * .42 + (G[i] - .5) * .16 + (L[i] - .5) * .14;
      o.c[0] = 152 * v; o.c[1] = 116 * v; o.c[2] = 82 * v; mix3(o.c, [196, 166, 124], step(.6, 1.05, h) * .4); o.h = f * 4.4 + clod * 1.6 + M[i] * .8 + G[i] * .2; o.r = .95;
    };
  }],
  wood: [1024, 8, 1.2, (n, r) => {
    const A = field(n, 90, 2, 3, 45), B = field(n, 24, 3, 4, 46), L = field(n, 3, 3, 4, 47), G = field(n, 340, 24, 1, 48), W = n - 1, R = Array.from({ length: 12 }, r), Q = Array.from({ length: 12 }, r);
    return (x, y, i, o) => {
      const X = (x + .5) / n * 12, p = Math.floor(X), fx = X - p, yy = (y + Math.floor(R[p] * n)) & W, xx = (x + Math.floor(Q[p] * 300)) & W, a = A[yy * n + xx], b = B[yy * n + xx], e = Math.min(fx, 1 - fx) * 8, end = yy < 5 ? 1 : 0, gap = Math.max(1 - step(.08, .22, e), end), t = .82 + Q[p] * .3;
      o.c[0] = 158 * t; o.c[1] = 116 * t; o.c[2] = 78 * t; const g = .74 + a * .3 + b * .16 + G[i] * .08; o.c[0] *= g; o.c[1] *= g; o.c[2] *= g; mix3(o.c, [150, 142, 130], step(.3, 1, L[i]) * .3); mix3(o.c, [48, 36, 26], gap * .85);
      const ny = Math.abs(((yy / n * 4) % 1) - .5) * 24, nx = Math.min(Math.abs(fx - .22), Math.abs(fx - .78)) * 8, nail = 1 - step(.1, .24, Math.hypot(nx, ny)); mix3(o.c, [62, 48, 40], nail * .8);
      o.h = a * .07 + b * .05 + G[i] * .02 - gap * .4 + R[p] * .1; o.r = .8 + b * .14;
    };
  }],
  // painted steel, near-white so the vertex colours give the paint
  steel: [512, 4, 1, (n, r) => {
    const L = field(n, 2, 2, 4, 49), M = field(n, 26, 26, 4, 50), S = field(n, 30, 2, 3, 51), G = field(n, 200, 200, 1, 52);
    return (x, y, i, o) => { const chip = step(.86, .9, M[i] * .8 + L[i] * .24), v = 228 + (L[i] - .5) * 22 + (G[i] - .5) * 6 - step(.5, .95, S[i]) * 16; o.c[0] = v; o.c[1] = v; o.c[2] = v * .985; mix3(o.c, [140, 92, 66], chip * .7); o.h = G[i] * .012 - chip * .03 + M[i] * .02; o.r = .46 + L[i] * .14 + chip * .4 + step(.5, .95, S[i]) * .1; };
  }],
};
function sheet(n, rusty) {
  const L = field(n, 4, 4, 5, 23), S = field(n, 130, 4, 4, 24), M = field(n, 44, 28, 4, 25), G = field(n, 200, 200, 1, 26), W = n - 1;
  return (x, y, i, o) => {
    const f = ((x + .5) / n * 16) % 1, d = Math.min(f, 1 - f), rib = 1 - step(.1, .17, d), sw = Math.max(1 - step(.012, .03, Math.abs(f - .37)), 1 - step(.012, .03, Math.abs(f - .63))), Y = (y / n * 16) % 8, lap = Y < .05 ? 1 : 0;
    const sy = (Y + 7.55) % 4, scr = 1 - step(.018, .034, Math.hypot(d, sy - 0.02)), run = d < .05 ? Math.max(0, 1 - sy / 1.4) * step(.0, .04, sy) * M[i] : 0, streak = S[i];
    const v = 224 + (L[i] - .5) * 16 + (G[i] - .5) * 5 - step(.5, .95, streak) * 20 - sw * 7 - (Math.abs(d - .15) < .03 ? 13 : 0);
    if (rusty) {
      const q = L[i] * .75 + streak * .38 + M[i] * .22, a = step(.36, .74, q); o.c[0] = v * .7; o.c[1] = v * .67; o.c[2] = v * .62; mix3(o.c, [mix(178, 118, M[i]), mix(108, 62, M[i]), mix(66, 38, M[i])], a * .95); mix3(o.c, [84, 50, 36], step(.82, 1.05, q) * .7); o.r = .55 + a * .4;
    } else { o.c[0] = v; o.c[1] = v * .998; o.c[2] = v * .985; mix3(o.c, [176, 160, 136], step(.62, .95, L[(((y + 300) & W) * n) + ((x + 90) & W)]) * .3); o.r = .5 + streak * .2; }
    mix3(o.c, [150, 88, 52], run * (rusty ? .3 : .5)); mix3(o.c, [92, 84, 78], scr * .8); mix3(o.c, [70, 66, 62], lap * .5);
    o.h = rib * 1.1 + sw * .14 - lap * .12 + scr * .12 + M[i] * .03;
  };
}

const plaster = c => ({ draw: 'plaster', tile: 12, color: c }), metal = (c, draw = 'sheet') => ({ draw, tile: 16, color: c, metalness: draw === 'rust' ? .15 : .25 });
export const SURFACES = {
  brick: { draw: 'brick', tile: 7.5 },
  plasterWhite: plaster(0xffffff), plasterCream: plaster(0xf6e3bd), plasterPink: plaster(0xe8b8a0), plasterGreen: plaster(0xb4d0b2), plasterBlue: plaster(0xa9c8d6), plasterOchre: plaster(0xe5b264),
  concrete: { draw: 'concrete', tile: 16 }, slabs: { draw: 'slabs', tile: 24 }, asphalt: { draw: 'asphalt', tile: 16 },
  sheetWhite: metal(0xffffff), sheetBlue: metal(0x6b9cc4), sheetGreen: metal(0x76a88a), sheetGrey: metal(0xb7bfc4), sheetRust: metal(0xffffff, 'rust'),
  rooftile: { draw: 'tiles', tile: 8 }, earth: { draw: 'earth', tile: 20 }, grass: { draw: 'grass', tile: 18 }, plough: { draw: 'plough', tile: 16 },
  wood: { draw: 'wood', tile: 8 }, steel: { draw: 'steel', tile: 4, metalness: .2 },
};
const drawn = new Map(), made = new Map();
let limit = 1024, touch = null;
// largest texture in px (a tile under 5 ft gets half; below 1024 the roughness is drawn at half too), and what to do to the colours, RGBA bytes, of each picture: call before the first surf()
export const setSize = (n, fn = null) => { limit = n; touch = fn; };
export const freeNoise = () => fields.clear();       // the drawing cache holds up to 168 MB; call once every surface is drawn
export function surf(name) {
  if (!made.has(name)) {
    const { draw, tile, ...o } = SURFACES[name]; if (!drawn.has(draw)) { const [n, t, depth, setup] = DRAW[draw]; drawn.set(draw, maps(draw, Math.min(n, t < 5 ? limit / 2 : limit), t, depth, setup)); }
    made.set(name, mat(name, { ...drawn.get(draw), vertexColors: true, ...o }));
  }
  return made.get(name);
}

// dirt on top of any wall: transparent, tinted by vertex colour. u in feet; v 0.5…1 = runs from the top edge down, 0…0.5 = splash and damp rising from the ground
export const GRIME = { drip: [0.503, 0.997], splash: [0.003, 0.49] };
export function grime() {
  if (!made.has('grime')) {
    const n = limit, S = field(n, 90, 2, 4, 61), S2 = field(n, 26, 1, 4, 62), M = field(n, 14, 14, 4, 63), L = field(n, 5, 3, 4, 64), d = new Uint8ClampedArray(n * n * 4);
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
      const t = (y * 2 / n) % 1; let a;
      if (y < n / 2) { const reach = .12 + .88 * Math.pow(S2[(n >> 2) * n + x], 1.6); a = Math.pow(clamp(1 - t / reach), 1.3) * (.35 + S[i] * .9) + clamp(1 - t * 14) * .4; }
      else { const top = .35 + L[i] * .6, h = 1 - t; a = Math.pow(clamp(1 - h / top), .9) * (.45 + M[i] * .7); }
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = clamp(a * .8) * 255;
    }
    made.set('grime', mat('grime', { map: canvasTex('grime-colour', n, g => g.putImageData(new ImageData(d, n, n), 0, 0), { repeat: [1 / 16, 1] }), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .95 }));
  }
  return made.get('grime');
}

// UVs in feet, taken from the face each point belongs to; off shifts the pattern so neighbours do not match
export function feet(geo, off = [0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), up = ay > ax && ay > az;
    uv[i * 2] = (ax > az && !up ? p.getZ(i) : p.getX(i)) + off[0]; uv[i * 2 + 1] = (up ? p.getZ(i) : p.getY(i)) + off[1];
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  return g;
}
// slow light / dark drift over big areas, so tiles do not show from far away: paint(geo, drift())
export function drift(amount = 0.14, size = 60, base = 0xffffff) {
  const f = field(256, 6, 6, 4, 71), c = new THREE.Color(), b = new THREE.Color(base);
  return p => { const u = Math.floor(((p.x / size % 1) + 1) * 256) & 255, v = Math.floor((((p.z + p.y * .7) / size % 1) + 1) * 256) & 255; return c.copy(b).multiplyScalar(1 - amount * f[v * 256 + u]); };
}
