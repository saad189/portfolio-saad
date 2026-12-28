// Farmland and ground (WP3b).
// The land round the mill is one flat plane. Its plots, banks, tracks and water are drawn once, from one list, into two pictures: a coarse one of all of it and
// a sharp one round the mill. Nothing repeats. The plots follow the real lines: the acre grid of the walls (220 × 198 ft) south of the road, the road itself north of it.
// The shader adds what a picture is too coarse for (sown rows, furrows, leaves, clods), a slow light / dark change, and the haze at the edge of the plane.
// That slow change is also added to soil, grass, concrete, road and asphalt, so their tiles do not show.
import * as THREE from 'three';
import { M, rng } from './lib.js';

const U = [220 / 228.166, 60.5 / 228.166], TURN = -0.11, CALM = 0.88;   // the road's direction (context.js); how far the land beyond the canal is turned; how strong the field colours are (1 = as drawn)
// three frames: [x axis, y axis, origin]. 0 the walls' grid · 1 along the road, y = ft north of the frontage · 2 beyond the canal
const FRAMES = [[1, 0, 0, 1, 0, 0], [U[0], U[1], -U[1], U[0], 0, 528], [Math.cos(TURN), Math.sin(TURN), -Math.sin(TURN), Math.cos(TURN), 0, 0]];
const plan = (f, x, y) => { const [a, b, c, d, e, g] = FRAMES[f]; return [a * x + c * y + e, b * x + d * y + g]; };
const ALL = { x: -2780, y: 3290, w: 6000 }, NEAR = { x: -620, y: 960, w: 1840 };  // north-west corner and width of the two pictures (plan ft)
const CANAL = [[-3400, 560], [-1900, 900], [-900, 1130], [0, 1290], [900, 1640], [1700, 2120], [3600, 2700]];

// what grows: share, colours (deep to light), rows drawn in the picture [every ft, strength], and what the shader draws close up (1 sown rows · 2 furrows · 3 leafy · 4 tufts)
const CROPS = {
  wheat: [58, ['#566d3f', '#5f7643', '#697f4b', '#4f663b', '#728453'], [9, 0.10], 1], thin: [14, ['#7a8058', '#82845d', '#737a50'], [9, 0.12], 1],
  ploughed: [9, ['#75654f', '#6b5b47', '#7f7058'], [6, 0.17], 2], wet: [3, ['#5b4e3f', '#625443'], [6, 0.12], 2], fallow: [9, ['#878062', '#7e785c', '#8f8769'], [0, 0], 4],
  mustard: [3, ['#8d8546', '#938b4d'], [7, 0.10], 3], clover: [4, ['#4b663a', '#526e3f'], [0, 0], 3],
};

// ---------- the layout, once ----------
function layout() {
  const r = rng(47), plots = [], banks = [], names = Object.keys(CROPS), total = names.reduce((s, n) => s + CROPS[n][0], 0);
  const pick = () => { let k = r() * total; return names.find(n => (k -= CROPS[n][0]) < 0) || 'wheat'; };
  const steps = (a, b, size, d) => { const o = [a]; while (Math.abs(b - o.at(-1)) > size * 0.6) o.push(o.at(-1) + Math.sign(b - a) * size * (1 - d + 2 * d * r())); return o; };
  // one block of an owner: long strips of uneven width, mostly the way its neighbours lie, mostly wheat
  const block = (f, x1, y1, x2, y2, along) => {
    const W = along ? x2 - x1 : y2 - y1, n = Math.max(1, Math.round(W / (23 + r() * 42))), cut = [0]; for (let i = 0; i < n; i++) cut.push(cut[i] + 0.5 + r());
    const own = r() < 0.72 ? 'wheat' : pick(), L = along ? y2 - y1 : x2 - x1;
    for (let i = 0; i < n; i++) {
      const a = (along ? x1 : y1) + W * cut[i] / cut[n], b = (along ? x1 : y1) + W * cut[i + 1] / cut[n], lo = along ? y1 : x1, mid = L > 150 && r() < 0.3 ? lo + L * (0.3 + 0.4 * r()) : 0;
      for (const [s, e] of mid ? [[lo, mid], [mid, lo + L]] : [[lo, lo + L]]) {
        const crop = r() < 0.6 ? own : pick(), cols = CROPS[crop][1];
        plots.push({ f, x1: along ? a : s, x2: along ? b : e, y1: along ? s : a, y2: along ? e : b, along, crop, c1: cols[Math.floor(r() * cols.length)], c2: cols[Math.floor(r() * cols.length)], v: r(), beds: crop !== 'fallow' && r() < 0.34 ? 34 + r() * 30 : 0 });
      }
      if (i) banks.push({ f, p: along ? [[a, y1], [a, y2]] : [[x1, a], [x2, a]], w: 1.5 + r() * 1.1 });
      if (mid) banks.push({ f, p: along ? [[a, mid], [b, mid]] : [[mid, a], [mid, b]], w: 1.6 });
    }
    banks.push({ f, p: [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]], w: 3 + r() * 1.6 });
  };
  const grid = (f, xs, ys, join = 0) => { for (let i = 0; i < xs.length - 1; i++) { let along = r() < 0.5; for (let j = 0; j < ys.length - 1; j++) {
    const j2 = j < ys.length - 2 && r() < join ? j + 2 : j + 1; if (r() < 0.45) along = !along;
    block(f, Math.min(xs[i], xs[i + 1]), Math.min(ys[j], ys[j2]), Math.max(xs[i], xs[i + 1]), Math.max(ys[j], ys[j2]), along); j = j2 - 1; } } };
  // the lines near the mill are written out: walls, streets, the water channel at x -282, and the banks the tree rows of context.js stand on
  const far = (a, b) => steps(a, b, 215, 0.12), W = [-60, -282, -480, -680, -926], E = [658, 820, 1020, 1220, 1370, 1522], S = far(-1010, -2900);
  grid(0, W.slice(0, 3), [790, 590, 390, 190, -10, -210, -410, -610, -826]); grid(0, W.slice(2), [690, 490, 290, 90, -110, -310, -560, -826]); grid(0, W, [-838, ...S]);       // west of the wall
  grid(0, far(-940, -2950), [...far(-826, 900), 1000], .28); grid(0, far(-940, -2950), [-838, ...S], .28);
  grid(0, [0, 220, 440], [0, -44, -198, -394, -608, -710, -826]); grid(0, [220, 262, 440], [280.5, 322, 460, 660]); grid(0, [0, 120, 266, 412], [-838, ...S]);              // the land behind and the front piece, as they are today
  grid(0, [440, 646], [690, 490, 290, 120, -50]); grid(0, [440, 646], [-62, -258, -346, -480]); grid(0, [440, 646], [-650, -826]); grid(0, [424, 646], [-838, -910, ...S]);   // up to the village street
  grid(0, E, [1040, 890, 690, 490, 290, 140, -10, -210, -360, -510, -650, -826]); grid(0, E, [-838, ...S]);
  grid(0, far(1534, 3300), [...far(-826, 1500), 1600], .28); grid(0, far(1534, 3300), [-838, ...S], .28);
  const N = [-1360, -1130, -910, -690, -466, -236, -10, 210, 425, 640, 860, 1080, 1300, 1520], out = far(705, 1900);                                                       // north of the road
  for (const x of [far(-1360, -3500), N, far(1520, 3500)]) { grid(1, x, [80, 290, 490]); grid(1, x, [502, ...out], .28); }
  grid(2, steps(-3300, 3700, 230, 0.14), steps(300, 3900, 200, 0.14), .28);                                                                    // beyond the canal
  return { plots, banks };
}

// ---------- drawing it ----------
const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
// win = which part; code = false: the picture, true: what the shader must draw at each spot (kind × 8 + direction, × 4) in red and 255 minus it in green: a spot half on a bank does not add up and counts as none
function paint({ plots, banks }, win, n, code) {
  const c = canvas(n), g = c.getContext('2d'), s = n / win.w, r = rng(5);
  const frame = (f) => { const [a, b, e, d, x, y] = FRAMES[f]; g.setTransform(s, 0, 0, -s, -win.x * s, win.y * s); g.transform(a, b, e, d, x, y); };
  const seen = (f, x1, y1, x2, y2) => { const p = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(q => plan(f, ...q)), X = p.map(q => q[0]), Y = p.map(q => q[1]); return Math.max(...X) > win.x && Math.min(...X) < win.x + win.w && Math.max(...Y) > win.y - win.w && Math.min(...Y) < win.y; };
  const line = (f, p, w, col) => { frame(f); g.lineWidth = w; g.strokeStyle = code ? '#000' : col; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const canal = (close) => { frame(0); g.beginPath(); g.moveTo(...CANAL[0]); for (let i = 1; i < CANAL.length - 1; i++) { const [a, b] = CANAL[i], [d, e] = CANAL[i + 1]; g.quadraticCurveTo(a, b, (a + d) / 2, (b + e) / 2); } g.lineTo(...CANAL.at(-1)); if (close) { g.lineTo(3600, close); g.lineTo(-3400, close); g.closePath(); } };
  const zone = (f) => {                                                             // each frame only where it belongs
    if (f === 2) { canal(6000); g.clip(); return; }
    if (f === 1) { canal(-6000); g.clip(); } frame(1); g.beginPath(); f ? g.rect(-4000, 54, 9000, 9000) : g.rect(-4000, 10, 9000, -9000); g.clip();
  };
  g.lineCap = 'butt'; g.fillStyle = code ? '#000' : '#7d7a55'; g.fillRect(0, 0, n, n);
  for (const f of [0, 1, 2]) {
    g.save(); zone(f); frame(f);
    for (const p of plots) {
      if (p.f !== f || !seen(f, p.x1, p.y1, p.x2, p.y2)) continue;
      const [, , [every, strength], kind] = CROPS[p.crop], w = p.x2 - p.x1, h = p.y2 - p.y1;
      if (code) { const v = (kind * 8 + f * 2 + (p.along ? 1 : 0)) * 4; g.fillStyle = `rgb(${v},${255 - v},0)`; g.fillRect(p.x1, p.y1, w, h); continue; }
      const q = p.along ? g.createLinearGradient(0, p.y1, 0, p.y2) : g.createLinearGradient(p.x1, 0, p.x2, 0); q.addColorStop(0, p.c1); q.addColorStop(0.35 + p.v * 0.3, p.c1); q.addColorStop(1, p.c2);
      g.fillStyle = q; g.fillRect(p.x1, p.y1, w, h);
      if (every) {                                                                   // rows; the ends, where the tractor turns, are worked the other way
        const a = p.along ? p.x1 : p.y1, b = p.along ? p.x2 : p.y2, lo = p.along ? p.y1 : p.x1, hi = p.along ? p.y2 : p.x2;
        g.fillStyle = `rgba(38,30,16,${strength})`;
        for (let x = a + every * 0.5; x < b - 1; x += every * (0.85 + r() * 0.3)) p.along ? g.fillRect(x, lo + 9, every * 0.34, h - 18) : g.fillRect(lo + 9, x, w - 18, every * 0.34);
        g.fillStyle = 'rgba(150,132,92,.16)'; for (const y of [lo, hi - 9]) p.along ? g.fillRect(p.x1, y, w, 9) : g.fillRect(y, p.y1, 9, h);
      }
      if (p.beds) { g.fillStyle = 'rgba(98,104,62,.6)'; for (let y = (p.along ? p.y1 : p.x1) + p.beds; y < (p.along ? p.y2 : p.x2) - 15; y += p.beds) p.along ? g.fillRect(p.x1, y, w, 1.5) : g.fillRect(y, p.y1, 1.5, h); }   // low banks that hold the water in
    }
    if (!code) for (const [dx, col, k] of [[1.3, 'rgba(30,26,12,.34)', 0.9], [0, '#6d7347', 1], [-0.7, 'rgba(172,164,112,.3)', 0.4]]) for (const b of banks) {       // banks: shadow on the north-east, grass, light on the south-west
      const xs = b.p.map(q => q[0]), ys = b.p.map(q => q[1]); if (b.f !== f || !seen(f, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))) continue;
      line(f, b.p.map(([x, y]) => [x + dx, y + dx]), b.w * k, col);
    } else for (const b of banks) if (b.f === f) line(f, b.p, b.w);
    g.restore();
  }
  const track = (f, p, w = 9) => { line(f, p, w + 7, '#6b7046'); line(f, p, w, '#a08e6b'); line(f, p, w * 0.22, 'rgba(112,112,70,.6)'); };   // two wheel ruts with grass between
  const water = (f, p, w = 2.6) => { line(f, p, w + 5, '#606b3f'); line(f, p, w + 1.2, '#474530'); line(f, p, w * 0.8, '#46524c'); };
  const belt = (f, p, w = 17) => line(f, p, w, '#6f7750');                                                                                                // rough grass under the tree rows
  g.save(); zone(0);
  belt(0, [[-43, -3000], [-43, 700]], 20); water(0, [[-57, -3000], [-57, 700]]); track(0, [[-14, -3000], [-14, 700]]);                                     // along the west wall
  belt(0, [[-26, -44], [440, -44]], 11); belt(0, [[220, 322], [440, 322]], 8); belt(0, [[262, 322], [262, 640]], 8); water(0, [[-282, -3000], [-282, 440]], 6);
  [[-838 + 6, -3000, 3300], [-1704, -3000, 3300]].forEach(([y, a, b]) => { track(0, [[a, y], [b, y]]); water(0, [[a, y - 12], [b, y - 12]]); });
  [-932, -1836, 1528, 2420].forEach(x => { track(0, [[x, -3000], [x, 1500]]); water(0, [[x + 12, -3000], [x + 12, 1500]]); });
  track(0, [[418, -700], [418, -3000]], 11); track(0, [[652, -3000], [652, 900]], 11); water(0, [[665, -3000], [665, 900]]);                                // the village streets run on as earth tracks
  if (!code) for (const [x, y, d] of [[418, -720, -1], [652, -720, -1], [652, 30, 1]]) { frame(0); const q = g.createLinearGradient(0, y, 0, y + d * 130); q.addColorStop(0, '#9b9487'); q.addColorStop(1, 'rgba(155,148,135,0)'); g.fillStyle = q; g.fillRect(x - 6, Math.min(y, y + d * 130), 12, 130); }
  if (!code) { frame(0); g.fillStyle = '#9a8968'; g.beginPath(); g.moveTo(446, -486); g.lineTo(646, -478); g.lineTo(646, -652); g.lineTo(456, -648); g.fill(); }  // trodden earth round the village houses
  belt(1, [[-3500, 4], [4500, 4]], 12); g.restore();
  g.save(); zone(1);
  belt(1, [[-3500, 66], [4500, 66]], 24); water(1, [[-3500, 60], [4500, 60]], 3);
  [-466, 640, 1520, -1360].forEach(x => { track(1, [[x, 50], [x, 2200]]); water(1, [[x + 12, 72], [x + 12, 2200]]); }); track(1, [[-3500, 496], [4500, 496]]);
  g.restore();
  for (const [w, col] of [[74, '#6a7044'], [62, '#97875f'], [44, '#626b3e'], [27, '#45442f'], [22, '#485853']]) { canal(); g.lineWidth = w; g.strokeStyle = code ? '#000' : col; g.stroke(); }   // the canal with a track on both banks
  line(1, [[-3500, 32], [4500, 32]], 44, '#a4906c'); line(1, [[-3500, 32], [4500, 32]], 28, '#4d4f52');                                                    // the road runs on to the haze
  return c;
}

// ---------- noise: r slow, g fine; both tile ----------
function noiseTex() {
  const n = 256, d = new Uint8Array(n * n * 4), r = rng(91);
  [[8, 16, 32], [32, 64, 128]].forEach((octaves, ch) => {
    const v = new Float32Array(n * n); let lo = 9, hi = -9;
    octaves.forEach((k, o) => { const grid = Float32Array.from({ length: k * k }, r), e = (t) => t * t * (3 - 2 * t);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x * k / n, Y = y * k / n, i = X | 0, j = Y | 0, a = e(X - i), b = e(Y - j), i2 = (i + 1) % k, j2 = (j + 1) % k;
        v[y * n + x] += ((grid[j * k + i] * (1 - a) + grid[j * k + i2] * a) * (1 - b) + (grid[j2 * k + i] * (1 - a) + grid[j2 * k + i2] * a) * b) / 2 ** o; } });
    for (const q of v) { lo = Math.min(lo, q); hi = Math.max(hi, q); } v.forEach((q, i) => { d[i * 4 + ch] = 255 * (q - lo) / (hi - lo); });
  });
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const picture = (c, o) => { const t = new THREE.CanvasTexture(c); t.flipY = false; return Object.assign(t, o); };

const SLOW = 'float gA = texture2D(gNoise, vG / 720.).r - .5, gB = texture2D(gNoise, vec2(vG.y - vG.x * .4, vG.x + vG.y * .4) / 3100.).r - .5;\n';
function shade(m, key, uniforms, map, fog = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 gW = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\ngW = instanceMatrix * gW;\n#endif\nvG = (modelMatrix * gW).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vG; uniform sampler2D gNoise; ${Object.keys(uniforms).filter(k => k !== 'gNoise').map(k => `uniform sampler2D ${k};`).join(' ')}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + SLOW + map).replace('#include <fog_fragment>', '#include <fog_fragment>\n' + fog);
  };
  m.customProgramCacheKey = () => 'ground-' + key; m.needsUpdate = true;
}

// close up, on Medium and High: grass or earth from the yard's own pictures (by how green the spot is), and the rows
const CLOSE = `float gD = length(vViewPosition), gK = 1. - smoothstep(150., 800., gD);
    vec2 gN = texture2D(gCode, gU).rg * 255.; float gT = floor(gN.x / 4. + .5), gS = mod(gT, 8.); gT = floor(gT / 8.) * step(250., gN.x + gN.y) * step(gE.x, .5) * step(gE.y, .5);
    float gG = smoothstep(-.02, .025, gC.g - gC.r);
    if ((gT < .5 || gT > 3.5) && gDry > .5) gC = mix(gC, vec3(.27, .20, .115), .4 * gG * gK * smoothstep(.5, .8, gM.r + .5 * (gM.g - .5)));           // bare patches in rough grass
    vec3 gP = texture2D(gEarth, vG / 17.).rgb / textureLod(gEarth, vec2(.5), 12.).rgb, gB1 = texture2D(gGrass, vG.yx / 13.).rgb / textureLod(gGrass, vec2(.5), 12.).rgb;
    vec2 gX = gS < 2. ? vec2(1., 0.) : gS < 4. ? vec2(${U[0].toFixed(5)}, ${(-U[1]).toFixed(5)}) : vec2(${Math.cos(TURN).toFixed(5)}, ${(-Math.sin(TURN)).toFixed(5)});
    if (mod(gS, 2.) < .5) gX = vec2(-gX.y, gX.x);                                                                                    // across the rows
    float gR = gT > 1.5 ? 2.4 : 1.15, gQ = (dot(vG, gX) + (gM.g - .5) * .9) / gR, gV = 1. - smoothstep(.25, .8, (abs(dot(dFdx(vG), gX)) + abs(dot(dFdy(vG), gX))) / gR);
    float gW = .5 + .5 * cos(gQ * 6.2832), gY = dot(gB1, vec3(.3, .5, .2));
    if (gT > .5 && gT < 1.5) gC = mix(gC * mix(1., gY, gK), mix(vec3(.175, .138, .08) * gP, gC * (.55 + .62 * gY), smoothstep(.12, .62, gW + (gY - 1.) * .7)), gV * .7);   // sown rows on earth
    else if (gT > 2.5 && gT < 3.5 && gG < .5) gC *= mix(vec3(1.), gB1 * mix(vec3(.6, .85, .55), vec3(1.16, 1.12, 1.05), smoothstep(.3, .62, texture2D(gNoise, vG / 23.).g)), gK);   // mustard: yellow heads over green
    else { if (gT > 1.5 && gT < 2.5) gC *= mix(1., .68 + .56 * gW, gV); gC *= mix(vec3(1.), mix(gP, gB1, gG), gK * gDry); }                  // furrows; the rest, but not water
`;

// close up on Low: only the light and dark of the grass picture
const CLOSE_LOW = 'gC *= mix(1., dot(texture2D(gGrass, vG / 13.).rgb, vec3(.4, .4, .2)) / dot(textureLod(gGrass, vec2(.5), 12.).rgb, vec3(.4, .4, .2)), .8 * gDry * (1. - smoothstep(100., 600., length(vViewPosition))));';

// main.js calls it once, after surfaces.apply() and before any area is built
export function apply(level) {
  const n = level === 'low' ? 1024 : 2048, l = layout(), gNoise = { value: noiseTex() }, soft = { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 };
  const at = (w) => `(vG - vec2(${w.x}., ${-w.y}.)) / ${w.w}.`;
  M.fields.map = null;
  shade(M.fields, 'fields-' + level, { gNoise, gGrass: { value: M.grass.map }, gEarth: { value: M.soil.map }, gAll: { value: picture(paint(l, ALL, n), soft) }, gNear: { value: picture(paint(l, NEAR, n), soft) },
    gCode: { value: level === 'low' ? null : picture(paint(l, NEAR, 1024, true), { format: THREE.RGFormat, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false }) } }, `
    vec2 gU = ${at(NEAR)}, gE = abs(gU - .5); float gIn = 1. - smoothstep(.44, .5, max(gE.x, gE.y));
    vec3 gC = mix(texture2D(gAll, ${at(ALL)}).rgb, texture2D(gNear, gU).rgb, gIn); float gDry = step(gC.b, gC.r);                                                          // water is the only thing bluer than red
    vec4 gM = texture2D(gNoise, vG.yx / 170.);
    gC *= 1. + .34 * gA + .30 * gB + .2 * (gM.g - .5); gC = mix(gC, gC * vec3(1.13, 1.0, .82), smoothstep(-.1, .4, gA - gB));       // poorer ground: paler, yellower
    gC = mix(vec3(dot(gC, vec3(.3, .6, .1))), gC, ${CALM});
    ${level === 'low' ? CLOSE_LOW : CLOSE}
    diffuseColor.rgb = gC;`, `float gH = length(vViewPosition), gL = smoothstep(400., 60., cameraPosition.y);                                                       // from low down the far land fades into the winter haze
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(smoothstep(2250., 2950., length(vG - vec2(220., -290.))), gL * .85 * smoothstep(500., 2600., gH)));`);
  for (const k of ['soil', 'grass', 'concrete', 'road', 'asphalt']) shade(M[k], 'yard', { gNoise }, 'diffuseColor.rgb *= 1. + .2 * gA + .16 * gB;');
}

// once a frame, before drawing: the near distance follows the height (nothing is taller than 95 ft), so thin layers such as road on verge do not flicker from far up
export function tick(camera) {
  const near = Math.max(2, camera.position.y / 20); if (Math.abs(near - camera.near) > camera.near * 0.02) { camera.near = near; camera.updateProjectionMatrix(); }
}
