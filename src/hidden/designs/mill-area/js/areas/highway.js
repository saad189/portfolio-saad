// v55 (Saad): the Ultra lands' highway block (x 122.6–402.4, from the front drive's wall at y 430 to the highway), with seven designs.
// v57 (Saad): the seven designs redrawn from Saad's Gemini layouts (made on a screenshot of this block, 8.7 kanal): 1 petrol pump ·
// 2 trade centre · 3 karahi house · 4 pump + trade centre · 5 pump + karahi house · 6 trade centre + karahi house · 7 all three.
// The layouts are data (highway-data.js), written and checked in plan/ (d1–d7.py: everything inside the block, nothing overlapping,
// every parking stall with a full aisle in front of it), then drawn here. Kept from Gemini: where each building, the mosque, the
// pump canopy and the car parks stand, and the gates. Changed where Gemini's picture would not work: real stall sizes (9 × 18 ft,
// 22 ft aisles), the dispensers under the canopy, the mosque square to the plot with its mihrab on the west (qibla) wall, and the
// traffic: on this side of the highway traffic runs west, so cars come in at the east opening and leave at the west one (or use one
// two-way gate). Each mosque keeps a gate in the back wall onto the front drive, so the mill's staff can use it.
// Coordinates: plan (x, y) as everywhere; road frame (t, d) = ft along the frontage from x 0 · ft in from the frontage line.
import * as THREE from 'three';
import { M, P, box, slab, segBox, cyl, block, floorsBlock, partition, label, tag, car, truck, trees, waterTank, acUnit, solarArray, shutter, mergeByMaterial, place, roadArrow, decal, basin, solarRows, canopyTop } from '../lib.js';
import { VM, textSign, shopRow } from './variants.js';
import { mosque } from './extended.js';
import { wall } from './back.js';
import { HWD } from './highway-data.js';

export const HW_NAMES = ['Empty (nothing)', '1 · Petrol pump', '2 · Trade centre', '3 · Karahi house', '4 · Pump + trade centre',
  '5 · Pump + karahi house', '6 · Trade centre + karahi house', '7 · Pump + trade centre + karahi'];

const U0 = 220 / 228.166, U1 = 60.5 / 228.166, ANG = Math.atan2(U1, U0);
const F = (x) => 528 + 0.275 * x;
const X1 = 122.6, X2 = 402.4, Y0 = 430;
const MQX = 146.4, MQY = 412;                                                // the mosque's bounding-box corner in its own coordinates
const NOTE = 'Planning estimate at Dec 2026 prices (±40 % until quotations). Land not included (part of the front piece).';
const toPlan = (t, d) => [U0 * t + U1 * d, 528 + U1 * t - U0 * d];

// ---------- small helpers ----------
function roadFrame(g) { const r = new THREE.Group(); r.name = 'roadFrame'; r.position.copy(P(0, 528, 0)); r.rotation.y = ANG; g.add(r); return r; }
const rb = (r, t1, d1, t2, d2, h, mat, z = 0, cast = true) => box(r, t1, -d2, t2, -d1, h, mat, z, cast);
const rs = (r, pts, h, mat, z = 0) => slab(r, pts.map(([t, d]) => [t, -d]), h, mat, z);
const HD = { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 };          // in the road frame N = towards the highway
function sign(parent, mat, w, h, x, y, z, rotY = Math.PI) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.copy(P(x, y, z)); m.rotation.y = rotY; m.userData.keep = true; parent.add(m); return m;
}
const arrow = (g, x, y, dir, z = 0.3) => roadArrow(g, x, y, HD[dir] ?? dir, z);
const COLS = [0xffffff, 0x2b2f36, 0x9aa3a8, 0x7a1f1f, 0x1f2a44, 0xd8d4cc, 0x111418, 0xb0b5ba, 0x2f6db0];

// plan-aligned row of car bays (9 ft); nose = 'S' (cars face south, into the bay towards the building) or 'N'
function parkRow(g, x1, x2, y1, y2, nose = 'S', fill = [], w = 9) {
  const n = Math.floor((x2 - x1) / w + 0.01);
  for (let i = 0; i <= n; i++) box(g, x1 + i * w - .15, y1 + 1, x1 + i * w + .15, y2 - 0.5, 0.05, LINE || M.whitePaint, 0.24, false);
  const ws = nose === 'S' ? y1 + 1.2 : y2 - 2.2; for (let i = 0; i < n; i++) box(g, x1 + i * w + 2.5, ws, x1 + i * w + w - 2.5, ws + 1, 0.4, M.stoneDark, 0.24);
  fill.forEach((i, k) => { if (i < n) car(g, x1 + i * w + w / 2, (y1 + y2) / 2, nose === 'S' ? Math.PI : 0, COLS[(i * 3 + k) % COLS.length]); });
  return n;
}
// road-aligned bays off the service lane (10 ft), nose in from the lane
function rPark(r, t1, t2, d1, d2, fill = [], w = 10) {
  const n = Math.floor((t2 - t1) / w + 0.01);
  for (let i = 0; i <= n; i++) rb(r, t1 + i * w - .15, d1 + 0.5, t1 + i * w + .15, d2 - 1, 0.05, M.whitePaint, 0.24, false);
  for (let i = 0; i < n; i++) rb(r, t1 + i * w + 2.5, d2 - 2.4, t1 + i * w + w - 2.5, d2 - 1.4, 0.4, M.stoneDark, 0.24);
  fill.forEach((i, k) => { if (i < n) car(r, t1 + i * w + w / 2, -(d1 + d2) / 2, Math.PI, COLS[(i * 5 + k) % COLS.length]); });
  return n;
}
const lamp = (g, x, y, h = 20) => place(g, 'lamp', x, y, 0.22, { variant: 'double arm', height: h, heading: Math.PI / 2 });

// ---------- pieces ----------
function carCanopy(r, v, t1, t2, d1, d2, rowsD, islands, h = 18) {
  rowsD.forEach(d => islands.forEach(([a, b]) => {
    rb(r, a, d - 1.8, b, d + 1.8, 0.6, M.slab, 0.22); rb(r, a - 0.2, d - 1.8, a + 1.2, d + 1.8, 0.7, v.fuelYellow, 0.22);
    [a + 1.6, b - 1.6].forEach(t => rb(r, t - .7, d - .7, t + .7, d + .7, h, M.whitePaint, 0.8));                           // columns on the islands
    const n = b - a > 20 ? [a + 7, b - 7] : [(a + b) / 2];
    n.forEach(t => place(r, 'dispenser', t, -d, 0.82));
  }));
  rb(r, t1, d1, t2, d2, 3, M.canopyWhite, h); canopyTop(r, t1 + .7, -d2 + .7, t2 - .7, -d1 - .7, h + 3); rb(r, t1 + 2, d1 + 2, t2 - 2, d2 - 2, 0.15, v.led, h - 0.1);
  [[t1 - .3, d1 - .3, t2 + .3, d1 + 1.2], [t1 - .3, d2 - 1.2, t2 + .3, d2 + .3], [t1 - .3, d1, t1 + 1.2, d2], [t2 - 1.2, d1, t2 + .3, d2]].forEach(([a, b, c, d]) => rb(r, a, b, c, d, 3.3, v.fuelGreen, h - 0.05));
  sign(r, v.fascia, Math.min(80, t2 - t1 - 4), 3, (t1 + t2) / 2, -d1 + 0.4, h + 1.5);                       // v59: outside the green rim
  if (t2 - t1 > 90) sign(r, v.fascia, 80, 3, (t1 + t2) / 2, -d2 - 0.4, h + 1.5, 0);                      // v59: the big canopy has its fascia on the back too
}
function pylon(r, v, t, d, plates = []) {
  rb(r, t - .8, d - .8, t + .8, d + .8, 6, M.stoneDark, 0.3);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(7, 22, 1.2), [v.fuelGreen, v.fuelGreen, v.fuelGreen, v.fuelGreen, v.pylonPrice, v.pylonPrice]);
  pl.position.copy(P(t, -d, 17)); pl.castShadow = true; pl.userData.keep = true; r.add(pl);
  plates.forEach((m, i) => { const z = 4.6 - i * 3.1 + (plates.length > 1 ? 1.6 : 0); rb(r, t - 4.6, d - 1, t + 4.6, d - .8, 3, M.steelDark, z - 1.5); sign(r, m, 9, 2.8, t, -d + 1.03, z); });   // on a board in front of the pillar
}
function signPost(r, mats, t, d) {                                                         // shared sign for the non-pump designs
  rb(r, t - 3.5, d - .6, t + 3.5, d + .6, 24, M.stoneDark, 0.3);
  mats.forEach((m, i) => { rb(r, t - 6.2, d - .95, t + 6.2, d - .6, 4.4, M.steelDark, 17.8 - i * 5); sign(r, m, 12, 4, t, -d + 0.98, 20 - i * 5); });
}
function tanks(r, list) { list.forEach(([t, d]) => cyl(r, t, -d, 1.6, 0.12, M.steelDark, 0.23, 16)); }
function mart(g, v, x1, y1, x2, y2) {
  block(g, { x1, y1, x2, y2 }, 1, 15, M.beige, { parapet: 2, roof: M.slab });
  box(g, x1 + 2, y2 - 0.2, x2 - 2, y2 + 0.3, 11, M.glass, 0.5); box(g, x1 - 0.5, y2, x2 + 0.5, y2 + 6, 0.5, v.fuelGreen, 13.4);
  [x1 + 1, x2 - 1].forEach(x => cyl(g, x, y2 + 5.6, 0.3, 13.4, M.steel, 0.2, 8));
  sign(g, v.martSign, Math.min(30, x2 - x1 - 8), 3.2, (x1 + x2) / 2, y2 + 0.4, 15.6); box(g, x2 - 2.6, y2, x2 - 1, y2 + 1.5, 7, M.darkMetal, 0.3);
  waterTank(g, x1 + 5, y1 + 4, 15); acUnit(g, x1 + 16, y1 + 4, 15); acUnit(g, x1 + 24, y1 + 4, 15); { const w = Math.max(10, x2 - x1 - 24) / 2, m = (x1 + x2) / 2 + 8; solarRows(g, m - w, y1 + 7, m + w, y2 - 3, 15); }
}
// trade centre: G+2, shops on the ground + 1st floors (open gallery in front of the 1st floor shades the ground-floor fronts), offices on
// the 2nd; a stair + lift core between the two halves (or at the east end if short)
function tradeCentre(g, v, x1, y1, x2, y2, core, arc = 8, o = {}) {
  const FH = 12, TC = { x1, y1, x2, y2 }, NF = o.floors || 3;
  floorsBlock(g, TC, NF, FH, M.plaster, { parapet: 3, bands: M.slab, colSpacing: 13 });
  const cut = (m, k) => { m.userData.cut = true; if (k) m.userData[k] = true; return m; };
  const spans = core ? [[x1, core[0]], [core[1], x2]] : [[x1, x2]];
  spans.forEach(([a, b]) => {
    for (let f = 2; f < NF; f++) cut(box(g, a + 0.5, y2 - 0.25, b - 0.5, y2 + 0.25, 7.2, v.marketUpper, f * FH + 0.6), 'upper2');
    const n = Math.max(1, Math.round((b - a) / 13)), w = (b - a) / n;
    [0.3, FH + 0.6].forEach((z, f) => shopRow(g, a + 0.5, b - 0.5, y2, n, (core && a === x1 ? n : 0) + f * 7 + (Math.round(x2 - x1) % 5), z, f ? 6.5 : 8.6, f ? FH + 7.2 : 8.95, f ? 1.5 : 1.6).forEach(m => cut(m, f ? 'upper' : null)));
    for (let k = 1; k < n; k++) [0.6, FH + 0.6].forEach(z => partition(g, [a + k * w, y1 + 0.6], [a + k * w, y2 - 0.6], z, 9.5));
  });
  if (core) { block(g, { x1: core[0], y1: y1, x2: core[1], y2: y2 + arc }, 1, NF * FH + 4, M.stoneDark, { parapet: 0 }); box(g, core[0] + 1, y2 + arc - 0.1, core[1] - 1, y2 + arc + 0.2, 8, M.glass, 0.3); }
  slab(g, [[x1, y2], [x2, y2], [x2, y2 + arc], [x1, y2 + arc]], 0.28, M.slab, 0.22);
  box(g, x1, y2, x2, y2 + arc, 0.7, M.slab, FH - 0.1); box(g, x1, y2 + arc - 0.4, x2, y2 + arc, 3.2, M.glassRail, FH + 0.6);
  for (let x = x1 + 1; x <= x2 - 0.5; x += 13) cyl(g, x, y2 + arc - 0.7, 0.4, FH - 0.1, M.stoneDark, 0.3, 10);
  const [sa, sb] = spans[0], mid = (sa + sb) / 2, sw = Math.min(34, sb - sa - 3);                  // on the roof edge beside the stair tower, which stands further out
  if (!o.noSign) { box(g, mid - sw / 2 - 1, y2 + 0.1, mid + sw / 2 + 1, y2 + 0.5, 6, M.darkMetal, 3 * FH + 0.6); sign(g, v.marketSign, sw, 5, mid, y2 + 0.6, 3 * FH + 3.6); }
  const rt = new THREE.Group(); rt.userData.cut = true; g.add(rt);
  for (let x = x1 + 10; x < x2 - 6; x += 40) waterTank(rt, x, y1 + 5, NF * FH); spans.forEach(([a, b]) => solarRows(rt, a + 4, y1 + 10, b - 4, y2 - 5, NF * FH));
}
// karahi house: G+1 in brick; the karahi line behind the glass front, main hall, family hall upstairs, roof terrace with umbrellas; in
// front a raised platform with charpais and a live tandoor under a timber canopy
function karahiHouse(g, v, x1, y1, x2, y2, plat = 14) {
  const FH = 12.5, KH = { x1, y1, x2, y2 }, cut = (m, k) => { m.userData.cut = true; if (k) m.userData[k] = true; return m; };
  floorsBlock(g, KH, 2, FH, v.brickRed, { parapet: 3, bands: M.timber, colSpacing: 14.8 });
  cut(box(g, x1 + 1.5, y2 - 0.1, x2 - 1.5, y2 + 0.4, 9.5, M.glass, 0.6)); cut(box(g, x1 + 1.5, y2 - 0.1, x2 - 1.5, y2 + 0.4, 8, M.glass, FH + 1.6), 'upper');
  const nk = Math.min(6, Math.floor((x2 - x1 - 12) / 9));
  for (let k = 0; k < nk; k++) {
    const x = x1 + 8 + k * 9; box(g, x - 3.2, y2 - 3.9, x + 3.2, y2 - 1, 3, M.stainless, 0.8);
    const w = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), v.wok); w.position.copy(P(x, y2 - 2.5, 4.9)); g.add(w);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 8), v.flame); f.position.copy(P(x, y2 - 2.5, 3.9)); g.add(f);
  }
  box(g, x1 + 3, y2 - 4.4, x1 + 8 + nk * 9, y2 - 0.6, 1.4, M.stainless, 9.4);
  for (let x = x1 + 8; x < x2 - 6; x += 9) for (let y = y1 + 8; y < y2 - 8; y += 11) { box(g, x - 2.5, y - 1.4, x + 2.5, y + 1.4, 0.2, M.wood, 2.6); const m = box(g, x - 2.5, y - 1.4, x + 2.5, y + 1.4, 0.2, M.wood, FH + 3.4); m.userData.upper = true; }
  if (plat > 0) {
    const yp = y2 + plat;
    box(g, x1, y2, x2, yp, 0.9, M.stone, 0.22); box(g, x1, y2, x2, yp + 0.5, 0.45, M.timber, 10.6);
    for (let x = x1 + 0.7; x <= x2; x += Math.max(14, (x2 - x1) / Math.round((x2 - x1) / 18))) cyl(g, Math.min(x, x2 - 0.7), yp - 0.2, 0.35, 9.4, M.timber, 1.1, 8);
    for (let x = x1 + 6; x < x2 - 14; x += 9) { place(g, 'charpai', x, y2 + 4.6, 1.12, { variant: 'plain' }); box(g, x - 1.2, y2 + 7.9, x + 1.2, y2 + 9.1, 1.7, M.wood, 1.1); }
    box(g, x2 - 9, y2 + 2.6, x2 - 3.5, y2 + 7.6, 3.4, M.brick, 1.1); cyl(g, x2 - 6.25, y2 + 5.1, 1.8, 0.5, M.stoneDark, 4.5, 12);    // tandoor
  }
  const rk = new THREE.Group(); rk.userData.cut = true; g.add(rk);
  waterTank(rk, x1 + 5, y1 + 5, 2 * FH); cyl(rk, x1 + 9, y2 - 6, 1.1, 6, M.steelDark, 2 * FH, 10);
  for (let x = x1 + 18; x < x2 - 6; x += 12) for (let y = y1 + 10; y < y2 - 4; y += 12) { cyl(rk, x, y, 1.4, 0.12, M.wood, 2 * FH + 2.8, 10); cyl(rk, x, y, 0.08, 6.5, M.steel, 2 * FH, 6); const u = new THREE.Mesh(new THREE.ConeGeometry(3, 1.2, 8), v.umbrella); u.position.copy(P(x, y, 2 * FH + 6.9)); rk.add(u); }
  const sx = (x1 + x2) / 2; box(g, sx - 13, y2 + 0.1, sx + 13, y2 + 0.8, 5.8, M.timber, 2 * FH + 0.4); sign(g, v.karahiSign, 25, 4, sx, y2 + 0.9, 2 * FH + 3.5);
  if (plat > 0) {                                                                           // two guests on their charpais, the tandoor man, one just arriving
    [[6, 0], [7.6, 1], [24, 2]].forEach(([dx, i]) => place(g, 'man', x1 + dx, y2 + 5.7, 1.12, { variant: 'sitting', seed: i + 1 }));
    place(g, 'worker', x2 - 6.2, y2 + 9.4, 1.12, { variant: 'standing', heading: Math.PI }); place(g, 'man', sx, y2 + 11, 1.12, { variant: 'walking', heading: Math.PI, seed: 2 });
  }
  [8, 26].forEach((dx, i) => place(g, 'worker', x1 + dx, y2 - 5.6, 0.8, { variant: 'standing', seed: i + 1, near: true }));   // cooks at the karahi line
}

// ======================= v57: pieces for the Gemini layouts =======================
let _S = null, LINE = null;                                                 // bay-line paint for the design being built
const S2 = () => _S || (_S = {
  tyre: new THREE.MeshStandardMaterial({ map: textSign([['TYRE  ·  LUBE  ·  BATTERY', 64, 0.55]], '#1d2329', '#f2c230', 1024, 128, 'sans-serif'), roughness: 0.6 }),
  service: new THREE.MeshStandardMaterial({ map: textSign([['SERVICE  ·  OIL CHANGE', 64, 0.55]], '#0f7a4a', '#ffffff', 1024, 128, 'sans-serif'), roughness: 0.6 }),
  roofTile: new THREE.MeshStandardMaterial({ color: 0x9a5a3a, roughness: 0.8 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x2f6db0, roughness: 0.6 }),
});
// a child group with the building's front facing `face`: fn(group, w, l) builds it in local coords x −w/2…w/2, y −l/2…l/2, front at +l/2
function faced(g, it, fn) {
  const { x1, y1, x2, y2, face } = it, c = new THREE.Group(); c.position.copy(P((x1 + x2) / 2, (y1 + y2) / 2, 0));
  const turn = { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 }[face] || 0; c.rotation.y = turn; g.add(c);
  const side = face === 'W' || face === 'E';
  fn(c, side ? y2 - y1 : x2 - x1, side ? x2 - x1 : y2 - y1); return c;
}
// plan-aligned column of bays stacked along y (cars nose 'E' or 'W'), 9 ft wide
function parkCol(g, y1, y2, x1, x2, nose = 'E', fill = [], acc = [], w = 9) {
  const n = Math.floor((y2 - y1) / w + 0.01);
  for (let i = 0; i <= n; i++) box(g, x1 + 0.5, y1 + i * w - .15, x2 - 1, y1 + i * w + .15, 0.05, LINE || M.whitePaint, 0.24, false);
  const ws = nose === 'E' ? x2 - 2.2 : x1 + 1.2; for (let i = 0; i < n; i++) box(g, ws, y1 + i * w + 2.5, ws + 1, y1 + i * w + w - 2.5, 0.4, M.stoneDark, 0.24);
  acc.forEach(i => { if (i < n) box(g, x1 + 1, y1 + i * w + 0.4, x2 - 1, y1 + i * w + w - 0.4, 0.04, S2().blue, 0.245, false); });
  fill.forEach((i, k) => { if (i < n) car(g, (x1 + x2) / 2, y1 + i * w + w / 2, nose === 'E' ? -Math.PI / 2 : Math.PI / 2, COLS[(i * 3 + k + 1) % COLS.length]); });
  return n;
}
// road-aligned row (along t, depth d1–d2), cars nose 'N' (towards the highway) or 'S' (in)
function rParkN(r, t1, t2, d1, d2, nose = 'N', fill = [], w = 9) {
  const n = Math.floor((t2 - t1) / w + 0.01);
  for (let i = 0; i <= n; i++) rb(r, t1 + i * w - .15, d1 + 0.5, t1 + i * w + .15, d2 - 0.5, 0.05, LINE || M.whitePaint, 0.24, false);
  const ws = nose === 'N' ? d1 + 1.2 : d2 - 2.2; for (let i = 0; i < n; i++) rb(r, t1 + i * w + 2.5, ws, t1 + i * w + w - 2.5, ws + 1, 0.4, M.stoneDark, 0.24);
  fill.forEach((i, k) => { if (i < n) car(r, t1 + i * w + w / 2, -(d1 + d2) / 2, nose === 'N' ? 0 : Math.PI, COLS[(i * 5 + k) % COLS.length]); });
  return n;
}
const palm = (g, x, y, s = 1) => place(g, 'palm', x, y, 0.3, { variant: 'date palm', height: 22 * s, heading: x * 1.3 + y });
function gazebo(g, x, y, s = 12) {
  const a = s / 2 - 0.6;
  [[-a, -a], [a, -a], [-a, a], [a, a]].forEach(([dx, dy]) => box(g, x + dx - .35, y + dy - .35, x + dx + .35, y + dy + .35, 8.5, M.timber, 0.3));
  box(g, x - s / 2, y - s / 2, x + s / 2, y + s / 2, 0.5, M.timber, 8.6);
  const r = new THREE.Mesh(new THREE.ConeGeometry(s * 0.78, 4.2, 4), S2().roofTile); r.position.copy(P(x, y, 11.2)); r.rotation.y = Math.PI / 4; r.castShadow = true; g.add(r);
  box(g, x - 2.2, y - 1.2, x + 2.2, y + 1.2, 2.5, M.wood, 0.3); [[-3, 0], [3, 0]].forEach(([dx]) => box(g, x + dx - .6, y - 1, x + dx + .6, y + 1, 1.5, M.wood, 0.3));
}
function pergola(g, x1, y1, x2, y2) {
  const along = x2 - x1 >= y2 - y1;
  [[x1 + .6, y1 + .6], [x2 - .6, y1 + .6], [x1 + .6, y2 - .6], [x2 - .6, y2 - .6]].forEach(([x, y]) => box(g, x - .35, y - .35, x + .35, y + .35, 9, M.timber, 0.3));
  if (along) { for (let x = x1 + 1; x < x2 - 0.5; x += 2) box(g, x - .2, y1, x + .2, y2, 0.5, M.timber, 9.2); box(g, x1, y1 + .3, x2, y1 + .9, 0.8, M.timber, 8.6); box(g, x1, y2 - .9, x2, y2 - .3, 0.8, M.timber, 8.6); }
  else { for (let y = y1 + 1; y < y2 - 0.5; y += 2) box(g, x1, y - .2, x2, y + .2, 0.5, M.timber, 9.2); box(g, x1 + .3, y1, x1 + .9, y2, 0.8, M.timber, 8.6); box(g, x2 - .9, y1, x2 - .3, y2, 0.8, M.timber, 8.6); }
}
function fountain(g, x, y, r = 5) { basin(g, x, y, r, 1.4, M.stone, M.water, 0.3, 24); cyl(g, x, y, 0.6, 3, M.stone, 0.3, 10); cyl(g, x, y, 1.4, 0.3, M.stone, 3.2, 12); }
function tablesAt(g, v, list, kind) {
  list.forEach(([x, y]) => {
    cyl(g, x, y, 1.8, 0.15, M.wood, 3, 12); cyl(g, x, y, 0.15, 2.7, M.steelDark, 0.3, 6);
    [[-2.8, 0], [2.8, 0], [0, -2.8], [0, 2.8]].forEach(([dx, dy]) => box(g, x + dx - .6, y + dy - .6, x + dx + .6, y + dy + .6, 2, M.wood, 0.3));
    if (kind === 'umbrella') { cyl(g, x, y, 0.1, 8, M.steel, 0.3, 6); const u = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.4, 8), v.umbrella2); u.position.copy(P(x, y, 8.5)); g.add(u); }
  });
}
function firepit(g, x, y) { cyl(g, x, y, 3, 1.4, M.stoneDark, 0.3, 16); cyl(g, x, y, 2.2, 0.3, M.soil, 1.5, 16); [[0, 6], [6, 0], [0, -6], [-6, 0]].forEach(([dx, dy]) => box(g, x + dx - 1.5, y + dy - 1.5, x + dx + 1.5, y + dy + 1.5, 2, M.wood, 0.3)); }
function zebra(g, x1, y1, x2, y2, along) {
  if (along === 'x') for (let x = x1 + 0.5; x < x2 - 0.5; x += 2.4) box(g, x, y1, x + 1.2, y2, 0.04, M.whitePaint, 0.25, false);
  else for (let y = y1 + 0.5; y < y2 - 0.5; y += 2.4) box(g, x1, y, x2, y + 1.2, 0.04, M.whitePaint, 0.25, false);
}
const tanker = (g, x, y, rot) => place(g, 'tanker', x, y, 0.24, { variant: 'cream and green', heading: rot });
function loadingBay(g, x1, y1, x2, y2) {
  [[x1, y1, x2, y1 + .4], [x1, y2 - .4, x2, y2], [x1, y1, x1 + .4, y2], [x2 - .4, y1, x2, y2]].forEach(([a, b, c, d]) => box(g, a, b, c, d, 0.05, M.yellow, 0.24, false));
  for (let y = y1 + 3; y < y2 - 2; y += 4) box(g, x1 + 1, y, x2 - 1, y + 0.6, 0.05, M.yellow, 0.24, false);
}
function shopUnit(c, w, l, v, kind) {                                                     // tyre + lube shop, front at +l/2
  block(c, { x1: -w / 2, y1: -l / 2, x2: w / 2, y2: l / 2 }, 1, 15, M.ops, { parapet: 1.5 });
  const n = Math.max(1, Math.floor(w / 13)); for (let k = 0; k < n; k++) shutter(c, -w / 2 + (k + 0.5) * w / n, l / 2, 'N', 9, 10.5, v.fuelYellow);
  [-w / 2 + 2.2, 0, w / 2 - 2.2].forEach((x, i) => { for (let k = 0; k < 4 - i; k++) cyl(c, x, l / 2 + 2, 1.25 - (k % 2) * 0.12, 0.75, M.tyre, 0.22 + k * 0.78, 14); });   // tyres stacked between the shutters
  sign(c, S2().tyre, Math.min(30, w - 4), 2.8, 0, l / 2 + 0.3, 12.6);
}
function serviceBays(c, w, l, v) {                                                        // open bays with car lifts, front at +l/2
  slab(c, [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]], 0.3, M.tile, 0.22);
  box(c, -w / 2, -l / 2, w / 2, -l / 2 + 0.8, 14, M.plaster); box(c, -w / 2, -l / 2, -w / 2 + 0.8, l / 2, 14, M.plaster); box(c, w / 2 - 0.8, -l / 2, w / 2, l / 2, 14, M.plaster);
  box(c, -w / 2 - 0.4, -l / 2, w / 2 + 0.4, l / 2 + 1, 1, M.roof, 14);
  const nb = Math.max(1, Math.round(w / 16)), bw = w / nb;
  for (let k = 0; k < nb; k++) {
    const x = -w / 2 + (k + 0.5) * bw; if (k) box(c, x - bw / 2 - .4, -l / 2, x - bw / 2 + .4, l / 2, 14, M.plaster);
    [[-4.2, -6], [4.2, -6], [-4.2, 6], [4.2, 6]].forEach(([dx, dy]) => box(c, x + dx - .35, dy - .35, x + dx + .35, dy + .35, 7, M.steelBlue, 0.4));
    box(c, x - 4, -7, x + 4, 7, 0.4, M.steelDark, k ? 0.6 : 4.2);
    if (k === 0) car(c, x, 0, 0, 0xffffff, { z: 4.6 });
  }
  sign(c, S2().service, Math.min(28, w - 4), 2.6, 0, l / 2 + 1.1, 15.6);
}
function smallBldg(c, w, l) { block(c, { x1: -w / 2, y1: -l / 2, x2: w / 2, y2: l / 2 }, 1, 11, M.beige, { parapet: 1 }); box(c, -2, l / 2 - .1, 2, l / 2 + .2, 7, M.darkMetal, 0.3); waterTank(c, -w / 4, 0, 11); }
function glassFaces(g, it, h) {
  const { x1, y1, x2, y2 } = it;
  (it.glass || []).forEach(f => { const q = { N: [x1 + .5, y2 - .1, x2 - .5, y2 + .3], S: [x1 + .5, y1 - .3, x2 - .5, y1 + .1], W: [x1 - .3, y1 + .5, x1 + .1, y2 - .5], E: [x2 - .1, y1 + .5, x2 + .3, y2 - .5] }[f]; box(g, ...q, h - 1, M.glass, 0.5); });
}
function gateBooth(r, t, kind) {
  rb(r, t - 2.2, 1, t + 2.2, 16, 0.6, M.stone, 0.22); rb(r, t - 1.8, 6, t + 1.8, 12, 8, M.cabin, 0.8); rb(r, t - 2.2, 5.6, t + 2.2, 12.4, 0.5, M.trimRed, 8.8);
  [[-1, 'W'], [1, 'E']].forEach(([s]) => { rb(r, t + s * 2.6 - .4, 3, t + s * 2.6 + .4, 3.8, 3.2, M.steelDark, 0.2); rb(r, s > 0 ? t + 2.6 : t - 13, 3.2, s > 0 ? t + 13 : t - 2.6, 3.6, 0.4, M.yellow, 3.4); });
}
const SLAB_MAT = { grass: () => M.grass, garden: () => M.grass, paver: () => M.paver, tile: () => M.tile, deck: () => M.wood, water: () => M.water, concrete: () => M.concrete };

// one design from its data: base paving, the frontage (low wall + planting, broken at the gates, aprons out to the highway),
// the back wall with the mosque's gate, the mosque, then every item
function design(scene, D) {
  const k = D.k, o = new THREE.Group(); o.name = 'hwOption' + k; o.userData.ultraOnly = true; scene.add(o);
  const g = new THREE.Group(); g.name = 'hwOption' + k + 'Inner'; g.userData.hw = [k]; o.add(g);
  const r = roadFrame(g), v = VM(); LINE = D.base === 'concrete' ? M.yellow : null;
  slab(g, [[X1 + 0.6, Y0 + 0.6], [X2 - 0.6, Y0 + 0.6], [X2 - 0.6, F(X2) - 0.6], [X1 + 0.6, F(X1) - 0.6]], 0.22, D.base === 'concrete' ? M.concrete : M.asphalt);
  // frontage: a low wall with pilasters between the gates; aprons to the highway at the gates
  const gs = [...D.gates].sort((a, b) => a[0] - b[0]), segs = []; let t0 = 127.6;
  gs.forEach(([a, b]) => { segs.push([t0, a]); t0 = b; }); segs.push([t0, 416.9]);
  segs.forEach(([a, b]) => {
    if (b - a < 3) return;
    const A = toPlan(a, 0.5), B = toPlan(b, 0.5); segBox(g, A, B, 0.9, 3, M.brick, 0.2); segBox(g, A, B, 1.3, 0.4, M.plaster, 3.2);
    for (let t = a + 10; t < b - 2; t += 20) { const [x, y] = toPlan(t, 0.5); box(g, x - .7, y - .7, x + .7, y + .7, 4, M.brick, 0.2); }
  });
  gs.forEach(([a, b, kind], i) => {
    if (kind !== 'ped') rs(r, [[a, -0.5], [b, -0.5], [b + 6, -18], [a - 6, -18]], 0.2, M.road, -0.15);
    else rs(r, [[a, -0.5], [b, -0.5], [b, -6], [a, -6]], 0.2, M.paver, -0.15);
    if (D.booth.includes(D.gates.indexOf(gs[i]))) gateBooth(r, (a + b) / 2, kind);
    label(r, { in: 'Entry', out: 'Exit', both: 'Entry + exit', ped: 'Pedestrian gate' }[kind], (a + b) / 2, 12, 2, 'road', 2);
  });
  // back wall on the front drive, with the gate into the mosque's courtyard for the mill's staff
  const [m0, m1] = D.mg; wall(g, [X1, Y0], [m0, Y0]); wall(g, [m1, Y0], [403, Y0]);
  [m0, m1].forEach(x => box(g, x - 1, Y0 - 1, x + 1, Y0 + 1, 10, M.brick));
  box(g, m0 + 0.4, Y0 + 0.2, m0 + 0.8, Y0 + 3.6, 6.5, M.steelGreen, 0.2); box(g, m1 - 0.8, Y0 + 0.2, m1 - 0.4, Y0 + 3.6, 6.5, M.steelGreen, 0.2);
  label(g, 'Gate from the front drive (mill staff)', (m0 + m1) / 2, Y0 + 2, 9, '', 2);
  const mq = D.items.find(i => i.T === 'mosque');
  const mw = new THREE.Group(); mw.position.set(mq.x - MQX, 0, -(mq.y - MQY)); g.add(mw); mosque(mw);
  mw.traverse(o2 => { if (o2.name === 'mosque') o2.userData.info = MOSQUE_CARD; });
  corrected(D, mq).forEach(it => { const fn = ITEM[it.T]; if (fn) fn(g, r, v, it); });
  life(g, D);
  label(g, D.title, 262, 520, 58, 'variant', 1);
  finish(g, CARDS[k]);
}
const ITEM = {
  slab: (g, r, v, it) => {
    const m = (SLAB_MAT[it.mat] || SLAB_MAT.paver)(), h = it.mat === 'water' ? 0.1 : 0.3, z = it.mat === 'water' ? 0.46 : 0.22;   // the water just above the courtyard's tiles
    slab(g, it.pts, h, m, z);
    if (it.mat === 'water') { const xs = it.pts.map(p => p[0]), ys = it.pts.map(p => p[1]); const [a, b, c, d] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      [[a - .6, b, a, d], [c, b, c + .6, d], [a - .6, b - .6, c + .6, b], [a - .6, d, c + .6, d + .6]].forEach(q => box(g, ...q, 0.9, M.stone, 0.22)); }
  },
  hedge: (g, r, v, it) => segBox(g, it.a, it.b, 1.6, it.h || 2.2, M.hedge, 0.3),
  park: (g, r, v, it) => {
    if (it.f === 'road') return rParkN(r, it.a1, it.a2, it.b1, it.b2, it.nose, it.fill, it.w);
    if (it.along === 'x') { const n = parkRow(g, it.a1, it.a2, it.b1, it.b2, it.nose, it.fill, it.w); it.acc.forEach(i => box(g, it.a1 + i * it.w + .4, it.b1 + 1, it.a1 + (i + 1) * it.w - .4, it.b2 - 1, 0.04, S2().blue, 0.245, false)); return n; }
    return parkCol(g, it.a1, it.a2, it.b1, it.b2, it.nose, it.fill, it.acc, it.w);
  },
  bldg: (g, r, v, it) => {
    if (it.kind === 'tc') { faced(g, it, (c, w, l) => tradeCentre(c, v, -w / 2, -l / 2, w / 2, l / 2, w > 80 ? [-5, 5] : null, it.arc ?? 8, { noSign: !it.sign, floors: it.floors })); glassFaces(g, it, 12 * (it.floors || 3)); }
    else if (it.kind === 'karahi') faced(g, it, (c, w, l) => karahiHouse(c, v, -w / 2, -l / 2, w / 2, l / 2, it.plat ?? 14));
    else if (it.kind === 'mart') faced(g, it, (c, w, l) => mart(c, v, -w / 2, -l / 2, w / 2, l / 2));
    else if (it.kind === 'shop') faced(g, it, (c, w, l) => shopUnit(c, w, l, v));
    else if (it.kind === 'bays') faced(g, it, (c, w, l) => serviceBays(c, w, l, v));
    else faced(g, it, (c, w, l) => smallBldg(c, w, l));
  },
  canopy: (g, r, v, it) => {
    let fr = r;
    if (it.frame !== 'road') { fr = new THREE.Group(); fr.rotation.y = it.frame === 'py' ? Math.PI / 2 : 0; g.add(fr); }
    carCanopy(fr, v, it.t1, it.t2, it.d1, it.d2, it.rows, it.spans, it.h);
  },
  tanks: (g, r, v, it) => it.list.forEach(([x, y]) => { cyl(g, x, y, 1.6, 0.12, M.steelDark, 0.23, 16); cyl(g, x, y, 0.5, 0.2, M.yellow, 0.3, 10); }),
  trees: (g, r, v, it) => trees(g, it.list, it.seed),
  palms: (g, r, v, it) => it.list.forEach(([x, y, s]) => palm(g, x, y, s)),
  gazebo: (g, r, v, it) => gazebo(g, it.x, it.y, it.s),
  pergola: (g, r, v, it) => pergola(g, it.x1, it.y1, it.x2, it.y2),
  fountain: (g, r, v, it) => fountain(g, it.x, it.y, it.r),
  tables: (g, r, v, it) => tablesAt(g, v, it.list, it.kind),
  firepit: (g, r, v, it) => firepit(g, it.x, it.y),
  zebra: (g, r, v, it) => zebra(g, it.x1, it.y1, it.x2, it.y2, it.along),
  loading: (g, r, v, it) => loadingBay(g, it.x1, it.y1, it.x2, it.y2),
  lamps: (g, r, v, it) => it.list.forEach(([x, y]) => lamp(g, x, y)),
  vehicle: (g, r, v, it) => it.kind === 'tanker' ? tanker(g, it.x, it.y, it.rot) : it.kind === 'truck' ? truck(g, it.x, it.y, it.rot, it.load) : car(g, it.x, it.y, it.rot, it.col ?? 0xffffff, { z: it.z, idle: it.idle }),
  arrow: (g, r, v, it) => arrow(g, it.x, it.y, it.rot),
  label: (g, r, v, it) => label(g, it.text, it.x, it.y, it.h, it.cls, it.tier),
  sign: (g, r, v, it) => {
    const mats = it.plates.map(p => ({ mart: v.martSign, market: v.marketSign, karahi: v.karahiSign }[p]));
    if (it.kind === 'pylon') pylon(r, v, it.t, it.d, mats); else signPost(r, mats, it.t, it.d);
  },
};

// ---------- corrections to highway-data.js (generated, not edited by hand) and the life of each design ----------
// what stood in something else: 'design x,y' → its new place
const MOVE = {
  '1 372,482': { x: 380, y: 492, rot: -Math.PI / 2, z: 1 },                                          // through the wall of the service bays → on the low lift
  '5 173,518': { t: 162, d: 48, idle: 'pump5' }, '5 196,525': { t: 186, d: 61.8 },                                  // on the fuel island → in the lanes beside it
  '7 163,524': { x: 156.5, y: 503 }, '7 183,499': { x: 190.4, y: 499 },
  '1 217,548': { x: 217.38, y: 548.37, idle: 'pump1' }, '4 192,531': { x: 192, y: 531, idle: 'pump4' },   // js/work/ultra.js has a car come to these pumps instead
  '3 243,520': { x: 247.6, y: 519 }, '3 243,470': { x: 247.6, y: 468 },                              // lamps in the middle of the walk
};
// the items with MOVE applied, and no tree in a sign or in the mosque
function corrected(D, mq) {
  const signs = D.items.filter(i => i.T === 'sign').map(i => toPlan(i.t, i.d)), to = (x, y) => { const m = MOVE[`${D.k} ${Math.round(x)},${Math.round(y)}`]; if (!m) return null; const [a, b] = m.t ? toPlan(m.t, m.d) : [m.x, m.y]; return { ...m, x: a, y: b }; };
  const free = ([x, y]) => signs.every(([a, b]) => Math.hypot(x - a, y - b) > 7) && !(x > mq.x - 3 && x < mq.x + 47 && y > mq.y - 3 && y < mq.y + 52);
  return D.items.map(it => it.T === 'trees' ? { ...it, list: it.list.filter(free) } : it.T === 'lamps' ? { ...it, list: it.list.map(([x, y]) => { const m = to(x, y); return m ? [m.x, m.y] : [x, y]; }) } : it.T === 'vehicle' ? { ...it, ...to(it.x, it.y) } : it);
}
// who is there and what they do: [model, variant, place, what they look at (or a heading), height of the floor, more]. R = ft along the frontage, ft in from it
const R = toPlan, GARDEN = 0.52, W_ = Math.PI / 2, E_ = -Math.PI / 2;
const LIFE = {
  1: [['worker', 'standing', R(190, 28.2), R(190, 24)], ['worker', 'standing', R(246, 60.4), R(246, 66)],                            // attendants filling the car and the truck
    ['worker', 'standing', [177, 446.5], [171, 440]], ['man', 'talking', [180.5, 448], [177, 446.5]],                                 // tanker man and the pump's manager over the tank covers
    ['worker', 'standing', [380, 480.1], [380, 474], 0.52], ['worker', 'standing', [371, 497.5], [376, 493], 0.52], ['man', 'standing', [356.4, 489], [380, 492]],   // mechanics under the lift and at the second car, its owner waiting
    ['worker', 'standing', [351.5, 446], [354, 443]], ['motorbike', 'parked', [354, 443], W_], ['man', 'talking', [350.5, 441.5], [351.5, 446]],   // a puncture at the tyre shop
    ['man', 'talking', [356, 531], [356, 534.6]], ['man', 'standing', [356, 534.6], [356, 531]], ['woman', 'carrying', [356.4, 563], [356, 550]],
    ['man', 'sitting', [349.2, 584], [352, 584], GARDEN], ['man', 'sitting', [354.8, 584], [352, 584], GARDEN], ['man', 'walking', [316, 454], W_, 0.22, { walk: { a: [331, 478], b: [313, 455], speed: 4 } }],
    ...pots([[357.2, 512], [357.2, 520], [357.2, 562]]), ...roses([[241.5, 434.5], [241.5, 470], [252, 491.5], [298, 491.5]]), ...bloom([[398, 582], [398, 606], [341, 606]])],
  2: [['guard', 'standing', R(285.6, 10), R(291, 4)], ['man', 'walking', [296.5, 512], 0, GARDEN, { walk: { a: [296.5, 512], b: [296.5, 540], speed: 4 } }], ['woman', 'walking', [270, 540.6], E_], ['man', 'walking', [267, 542.8], E_],   // over the zebra to the shops
    ['man', 'talking', [313, 563.4], [316.6, 564.2], GARDEN], ['man', 'talking', [316.6, 564.2], [313, 563.4], GARDEN], ['man', 'sitting', [300, 589.2], [300, 592], GARDEN], ['man', 'sitting', [326, 598.8], [326, 596], GARDEN], ['man', 'sitting', [328.8, 596], [326, 596], GARDEN],
    ['woman', 'carrying', [350, 594], W_, GARDEN], ['woman', 'standing', [346.4, 594.6], [350, 594], GARDEN], ['worker', 'carrying', [298.6, 462], E_], ['worker', 'standing', [296.6, 451], [298.6, 462]],   // unloading for the shops
    ['sacks', 'small pile', [287, 443.5], 0], ['motorbike', 'parked', [286, 512], E_, GARDEN], ['motorbike', 'parked', [286, 515.4], E_, GARDEN], ['rickshaw', 'empty', R(248, -14), W_ + ANG, -0.15],
    ...pots([[299, 512], [299, 526], [338, 591.5], [366, 591.5], [394, 591.5]]), ...roses([[250, 494], [262, 494]]), ...bloom([[368, 604], [398, 603]])],
  3: [['guard', 'standing', R(223.6, 10), R(229, 4)], ['man', 'walking', [242.7, 500], 0, GARDEN, { walk: { a: [242.7, 470], b: [242.7, 536], speed: 4 } }],
    ['man', 'sitting', [312, 563.2], [312, 566], GARDEN], ['man', 'sitting', [312, 568.8], [312, 566], GARDEN], ['man', 'sitting', [344, 568.8], [344, 566], GARDEN], ['man', 'sitting', [336, 585.2], [336, 588], GARDEN], ['man', 'sitting', [338.8, 588], [336, 588], GARDEN],
    ['man', 'walking', [340, 555], [344, 566], GARDEN], ['woman', 'standing', [355.6, 572.4], [362, 574], GARDEN], ['woman', 'walking', [307, 596], [312, 580], GARDEN],                   // a guest on his way to a table, women at the fountain and coming in by the small gate
    ['man', 'sitting', [330, 493.2], [330, 496], GARDEN], ['man', 'sitting', [332.8, 496], [330, 496], GARDEN], ['man', 'talking', [306.6, 507], [310, 509.4], GARDEN], ['worker', 'standing', [322, 498], [330, 496], GARDEN],
    ['motorbike', 'parked', [166, 446], Math.PI], ['motorbike', 'with milk cans', [169.4, 445], Math.PI], ['motorbike', 'parked', [172.8, 446], Math.PI], ['rickshaw', 'empty', R(322, -14), W_ + ANG, -0.15],
    ...pots([[347.6, 474], [347.6, 516], [304, 472.4], [326, 472.4]]), ...roses([[298, 512], [366, 580.5], [357, 578], [366, 601.4]]), ...bloom([[398, 534], [262, 434], [284, 434]])],
  4: [['worker', 'standing', [169, 517.9], [169, 512]], ['worker', 'standing', [195, 525.6], [195, 531]], ['worker', 'standing', [136.4, 492.5], [130.5, 500]],
    ['man', 'talking', [173, 464.8], [176.6, 465.4]], ['man', 'standing', [176.6, 465.4], [173, 464.8]], ['woman', 'carrying', [192, 465.2], E_], ['motorbike', 'parked', [208, 468], Math.PI], ['motorbike', 'parked', [211.4, 468], Math.PI],
    ['man', 'talking', [328, 527], [331.4, 528.4], GARDEN], ['man', 'talking', [331.4, 528.4], [328, 527], GARDEN], ['man', 'sitting', [330, 573.2], [330, 576], GARDEN], ['man', 'sitting', [332.8, 576], [330, 576], GARDEN],
    ['woman', 'walking', [326, 556], 0, GARDEN, { walk: { a: [326, 548], b: [326, 566], speed: 4 } }], ['man', 'walking', [348, 594], E_, GARDEN], ['man', 'walking', [289, 454], W_, GARDEN],
    ...pots([[153, 465], [201, 465], [353, 588.5], [375, 588.5], [397, 588.5]]), ...roses([[260, 502], [272, 502]]), ...bloom([[372, 604], [398, 604]])],
  5: [['worker', 'standing', R(162, 52.4), R(162, 48)], ['worker', 'standing', R(188, 57.4), R(188, 62)], ['worker', 'standing', [137, 492], [131, 500]],
    ['man', 'standing', [196, 477], [199.4, 478]], ['man', 'talking', [199.4, 478], [196, 477]], ['woman', 'carrying', [214, 477.6], E_], ['motorbike', 'parked', [230, 466], Math.PI], ['motorbike', 'with milk cans', [233.4, 466], Math.PI],
    ['man', 'sitting', [312, 523.2], [312, 526], GARDEN], ['man', 'sitting', [312, 528.8], [312, 526], GARDEN], ['man', 'sitting', [328.8, 532], [326, 532], GARDEN], ['man', 'walking', [334, 523.6], [326, 532], GARDEN], ['man', 'walking', [330, 546], Math.PI],
    ['man', 'sitting', [347.2, 470], [350, 470], GARDEN], ['man', 'sitting', [352.8, 470], [350, 470], GARDEN], ['woman', 'standing', [360, 479], [366, 484], GARDEN], ['woman', 'walking', [342, 454], E_, GARDEN], ['man', 'walking', [296, 454], W_, GARDEN],
    ...pots([[305, 541.6], [349, 541.6], [355, 559], [398, 559], [180, 476.5], [222, 476.5]]), ...roses([[326, 446], [380, 446], [364, 484], [340, 484]]), ...bloom([[304, 434.5], [398, 456], [398, 486]])],
  6: [['man', 'walking', [168, 547], Math.PI, GARDEN], ['woman', 'walking', [172, 548], Math.PI, GARDEN], ['man', 'talking', [148, 552], [151.4, 553.4], GARDEN], ['man', 'talking', [151.4, 553.4], [148, 552], GARDEN], ['woman', 'carrying', [190, 543], E_, GARDEN],
    ['man', 'sitting', [350, 535.4], [350, 530], GARDEN], ['man', 'sitting', [344.6, 530], [350, 530], GARDEN], ['man', 'sitting', [366, 523.2], [366, 526], GARDEN], ['man', 'sitting', [366, 528.8], [366, 526], GARDEN], ['man', 'walking', [372, 532], [380, 540], GARDEN],
    ['man', 'sitting', [340, 587.2], [340, 590], GARDEN], ['man', 'sitting', [337.2, 590], [340, 590], GARDEN], ['woman', 'standing', [362, 592], [356, 600], GARDEN], ['man', 'walking', [283, 454], W_, GARDEN], ['man', 'walking', [246, 497.6], W_],
    ['motorbike', 'parked', [212, 540.5], W_], ['motorbike', 'parked', [212, 544], W_], ['rickshaw', 'empty', R(256, -14), W_ + ANG, -0.15],
    ...pots([[128, 541], [150, 541], [180, 541], [202, 541]]), ...roses([[238, 494], [262, 494], [318, 552], [380, 553]]), ...bloom([[398, 560], [398, 600], [318, 602]])],
  7: [['worker', 'standing', [160.2, 500], [156.5, 500]], ['worker', 'standing', [185.8, 501], [190.4, 501]], ['worker', 'standing', [136.4, 492.5], [130.5, 500]],
    ['man', 'standing', [170, 461.6], [173.4, 461]], ['man', 'talking', [173.4, 461], [170, 461.6]], ['motorbike', 'parked', [201, 463], Math.PI], ['motorbike', 'parked', [204.4, 463], Math.PI],
    ['man', 'walking', [300, 520], [298, 512], GARDEN], ['woman', 'carrying', [312, 520], E_, GARDEN], ['man', 'walking', [265.6, 455], W_, GARDEN], ['man', 'talking', [240, 503], [243.6, 503.6]], ['man', 'talking', [243.6, 503.6], [240, 503]],
    ['man', 'sitting', [354, 557.2], [354, 560], GARDEN], ['man', 'sitting', [356.8, 560], [354, 560], GARDEN], ['man', 'sitting', [370, 554.8], [370, 552], GARDEN], ['man', 'walking', [363, 547], [370, 552], GARDEN], ['man', 'sitting', [362.6, 455], [368, 455], GARDEN], ['man', 'sitting', [368, 460.4], [368, 455], GARDEN],
    ...pots([[274, 518], [322, 518], [153, 461.4], [195, 461.4]]), ...roses([[244, 497], [256, 497], [362, 565], [378, 568]]), ...bloom([[398, 527], [330, 460], [330, 528]])],
};
function pots(l) { return l.map(p => ['shrub', 'potted plant', p, 0, GARDEN]); }
function roses(l) { return l.map(p => ['shrub', 'roses', p, p[0], GARDEN]); }
function bloom(l) { return l.map(p => ['shrub', 'bougainvillea', p, p[1], GARDEN]); }
function life(g, D) {
  LIFE[D.k].forEach(([model, variant, [x, y], look, z = 0.24, more], i) => place(g, model, x, y, z, { variant, seed: model === 'motorbike' ? 1 : i + 1, heading: Array.isArray(look) ? Math.atan2(x - look[0], look[1] - y) : look, ...more }));
  // wheel marks at the gates, oil beside the fuel islands and under the tanker, dust on the loading bay
  D.gates.forEach(([a, b, kind]) => { if (kind !== 'ped') [0.3, 0.7].slice(kind === 'both' ? 0 : 1).forEach(k => decal(g, ...toPlan(kind === 'both' ? a + (b - a) * k : (a + b) / 2, 6), 6, 34, 'tracks', ANG, 0.23)); });
  D.items.forEach(it => {
    if (it.T === 'canopy') it.rows.forEach(d => it.spans.forEach(([a, b], i) => [-6.5, 6.5].forEach((o, j) => { const t = (a + b) / 2 + (i * 5 + j * 7) % 8 - 4, [x, y] = it.frame === 'road' ? toPlan(t, d + o) : it.frame === 'py' ? [d + o, t] : [t, -d + o]; decal(g, x, y, 5, 7, 'oil', i + j * 2, 0.23); })));
    if (it.T === 'vehicle' && it.kind === 'tanker') decal(g, it.x, it.y, 7, 10, 'oil', it.rot, 0.23);
    if (it.T === 'loading') { decal(g, (it.x1 + it.x2) / 2, it.y1 + 6, 12, 14, 'dust', 0, 0.3); decal(g, (it.x1 + it.x2) / 2, it.y2 + 12, 8, 30, 'tracks', 0, 0.23); }
  });
}

export function build(scene) { HWD.forEach(D => design(scene, D)); }

function finish(g, info) { tag(g, null, info); mergeByMaterial(g); }

// =====================================================================================================================
// cards
const MOSQUE_CARD = {
  name: 'Mosque · highway block', status: 'new', size: '24 × 34 ft hall + verandah + courtyard', area: '≈1,000 sq ft covered · courtyard ≈380 sq ft', round: 57,
  notes: 'Saad: every design needs a mosque (a petrol pump has one anyway). Extended Land’s mosque — prayer hall with the mihrab on the west (qibla) wall, dome, minaret, arched verandah, courtyard, wuzu under a canopy, washrooms. v57: where Saad’s Gemini layouts put it (in the middle of the back wall in six designs, at the front of the karahi house in one), always square to the plot (Gemini turned it at an angle; the mihrab must stay on the west wall), with a gate in the back wall onto the front drive (or a walk from it) so the mill’s staff can use it too. Open to the highway’s travellers as well.',
  finance: { rows: [['Build cost', 'Rs 0.6–1.0 cr (in each design’s total)']], note: NOTE } };
const V57 = 'v57 (Saad): redrawn from Saad’s Gemini layout (made on a screenshot of this block, 8.7 kanal) and checked against the real block — every building inside it, nothing overlapping, every parking bay 9 × 18 ft with a full aisle in front. ';
const CARDS = {
  1: { name: 'Highway block · 1 · Petrol pump', status: 'review', size: '≈280 ft wide · ≈290 ft frontage · 130–210 ft deep · canopy 118 × 58 ft', area: '≈47,600 sq ft (≈8.75 kanal) · buildings ≈5,900 sq ft · canopy ≈6,800 sq ft', round: 59,
    notes: V57 + 'v59 (Saad): “the canopy is too small … move the exit at the far end, remove or reduce parking, and extend the canopy to make it look grand”. Cars come in at the east opening and leave at the far west corner (traffic on this side runs west). The canopy, 118 × 58 ft and 20 ft high, square to the road across the middle of the plot: 2 rows of 4 islands, 2 dispensers each — 16 dispensers (petrol, hi-octane, diesel); cars and trucks drive west through it and straight on to the exit. Behind it a one-way lane west from the forecourt to the exit; in the corner behind that, the tanker bay on the back wall over 4 underground tanks, air + water, and 4 bays. Along the east wall, facing the forecourt: tyre + lube, 2 service / oil-change bays, the mart + café + ATM + washrooms with 6 bays (1 accessible) in front, a garden with seating in the front corner. The mosque in the middle of the back wall, in its garden. Car bays: 10 (was 32 — the west car park is now the exit forecourt). Changed from Gemini: the dispensers under the canopy, the traffic the other way round, the lane behind the east buildings dropped, the mosque square to the plot.',
    finance: { rows: [['Build cost', 'Rs 13.4–20.7 cr (≈ Rs 10–15.5 cr if the oil company funds tanks, dispensers + branding)'], ['— forecourt paving, canopy ≈6,800 sq ft', 'Rs 3.8–6.0 cr'], ['— 4 tanks, 16 dispensers, piping', 'Rs 4.4–6.4 cr'],
      ['— mart, tyre + lube, service bays, air + water (≈5,900 sq ft)', 'Rs 2.65–4.1 cr'], ['— mosque', 'Rs 0.6–1.0 cr'], ['— licences, working capital', 'Rs 1.95–3.2 cr'],
      ['Net per year (8,000–12,000 L/day)', '≈ Rs 2.2–3.6 cr (fuel margin + mart, tyre, service bays) — 16 dispensers handle a busy highway’s peaks; the sales depend on the traffic, not the canopy'], ['Payback', '≈ 5–7 years']], note: NOTE + ' Decide only after a 7-day traffic count and 2–3 oil-company offers.' } },
  2: { name: 'Highway block · 2 · Trade centre', status: 'review', size: 'L-shaped: 93 × 98 ft + 67 × 46 ft, G+2', area: '≈12,200 sq ft footprint · ≈36,600 sq ft built: ≈36 shops + 15 offices', round: 57,
    notes: V57 + 'The trade centre as an L against the east wall: the west wing opens onto a promenade (palms, kiosks, seating) behind an arcade, the front wing faces the highway with the sign, glass on the inner faces. One two-way gate with a guard booth and booms; the main drive splits — east to the service lane and loading bay behind the promenade, west into the car park. The mosque in the middle of the back wall, in its garden, with its gate to the mill. Car park: 3 N–S aisles meeting an aisle along the frontage, plus a row along the frontage — 47 bays (Gemini drew ≈70 with stalls ≈12 ft deep). Zebra crossings from the promenade to the car park. Changed from Gemini: real bay sizes; the mosque square to the plot; Gemini’s road round the back of the mosque left out (the mosque keeps its gate onto the front drive).',
    finance: { rows: [['Build cost', 'Rs 22.7–33.7 cr'], ['— building ≈36,600 sq ft @ Rs 5,500–8,000', 'Rs 20.1–29.3 cr'], ['— car park, promenade, lights, trees', 'Rs 1.2–2.0 cr'], ['— mosque', 'Rs 0.6–1.0 cr'], ['— lifts, generator, solar', 'Rs 0.8–1.4 cr'],
      ['Rent (estimate)', '≈36 shops @ Rs 35,000–60,000 + 15 offices @ Rs 20,000–35,000 a month ≈ Rs 1.9–3.2 cr a year (or sell the shops)'], ['Parking', '47 bays ≈ 1 per 780 sq ft — enough for a highway centre, short for a busy mall']], note: NOTE } },
  3: { name: 'Highway block · 3 · Karahi house', status: 'review', size: 'Two G+1 wings: 51 × 97 ft + 50 × 37 ft', area: '≈13,600 sq ft built + roof dining · ≈400 covers inside, ≈150 on the roof, ≈200 in the courtyard + garden', round: 57,
    notes: V57 + 'The karahi house as an L in the east back corner (karahi line + halls, a family hall upstairs, dining on the roof). Between its wings and the mosque, a courtyard with a fountain and a water channel; in front, garden dining with gazebos, pergolas and fountains, seen from the highway, and a pedestrian gate from the highway under a pergola. The mosque at the front (where Gemini put it), with a walk to it from the gate in the back wall. Car park on the west: 2 two-way aisles and an aisle along the frontage, 42 bays (2 accessible; Gemini ≈45), a kitchen store + staff block in its back corner, one two-way gate with a guard booth. Parking is the limit: 42 bays ≈ 170 diners arriving by car at once; on weekend and Eid nights cars will queue or park outside.',
    finance: { rows: [['Build cost', 'Rs 11.5–17.6 cr'], ['— building ≈13,600 sq ft @ Rs 5,500–8,000', 'Rs 7.5–10.9 cr'], ['— kitchen, furniture', 'Rs 1.5–2.5 cr'], ['— courtyard, gardens, water, gazebos', 'Rs 1.2–2.0 cr'], ['— car park, store', 'Rs 0.7–1.2 cr'], ['— mosque', 'Rs 0.6–1.0 cr'],
      ['Net per year', 'run it: ≈ Rs 2–5.5 cr on ≈ Rs 18–40 cr of sales · or lease ≈ Rs 0.8–1.3 cr']], note: NOTE } },
  4: { name: 'Highway block · 4 · Petrol pump + trade centre', status: 'review', size: 'Trade centre 52 × 144 ft + 53 × 69 ft, G+2 · pump: mart 54 × 28 ft, canopy 58 × 36 ft', area: '≈33,400 sq ft of shops + offices (≈32 shops + 14 offices) · mart ≈1,500 sq ft · 4 dispensers', round: 57,
    notes: V57 + 'The trade centre in the east as an L — a wing on the highway with the sign and a wing facing the car park — with a promenade of palms between it and the car park. The mosque in the middle of the back wall. Car park in the middle: 2 N–S aisles and a row along the frontage, 25 bays. The pump on the west: the mart with 6 bays in front, one canopy over 2 islands (4 dispensers; cars drive west under it), air + water, the tanker bay on the west wall beside 3 tanks. Gates: the car park’s two-way gate, the pump’s entry, and the exit at the far west (trucks and the tanker leave there). Parking is tight: 25 + 6 bays for ≈33,000 sq ft of shops — G+1 would match it better.',
    finance: { rows: [['Build cost', 'Rs 25.3–37.4 cr'], ['— trade centre ≈33,400 sq ft @ Rs 5,500–8,000', 'Rs 18.4–26.7 cr'], ['— pump: canopy, 3 tanks, 4 dispensers, mart, air, licences', 'Rs 5.5–8.3 cr'], ['— car park, promenade', 'Rs 0.8–1.4 cr'], ['— mosque', 'Rs 0.6–1.0 cr'],
      ['Net per year', 'pump ≈ Rs 1.0–1.8 cr · rent ≈ Rs 1.7–2.9 cr']], note: NOTE } },
  5: { name: 'Highway block · 5 · Petrol pump + karahi house', status: 'review', size: 'Karahi house 49 × 62 ft + 50 × 24 ft, G+1 · pump: canopy 52 × 34 ft, mart 50 × 38 ft', area: '≈8,500 sq ft karahi house (≈260 covers inside + roof + garden) · mart ≈1,900 sq ft · 4 dispensers', round: 57,
    notes: V57 + 'The karahi house in the east, its karahi line facing its car park, a dining court between its wings and a garden with pergolas and gazebos behind. The mosque between the two. The pump on the west with its canopy square to the road (as Gemini drew it) over 2 islands (4 dispensers), the mart, tyre + air, the tanker bay on the west wall. One two-way gate between them — east to the karahi house’s car park, west to the pump — and the exit at the far west. Parking: 36 bays (a row along the frontage, a row facing the karahi house, 10 by the mosque).',
    finance: { rows: [['Build cost', 'Rs 13.6–20.4 cr'], ['— karahi house ≈8,500 sq ft @ Rs 5,500–8,000', 'Rs 4.7–6.8 cr'], ['— kitchen, furniture, garden, court', 'Rs 1.8–2.9 cr'], ['— pump: canopy, 3 tanks, 4 dispensers, mart, tyre + air, licences', 'Rs 5.8–8.6 cr'], ['— car park', 'Rs 0.7–1.1 cr'], ['— mosque', 'Rs 0.6–1.0 cr'],
      ['Net per year', 'pump ≈ Rs 1.0–1.8 cr · karahi house run ≈ Rs 1.2–3.5 cr or leased ≈ Rs 0.5–0.8 cr']], note: NOTE } },
  6: { name: 'Highway block · 6 · Trade centre + karahi house', status: 'review', size: 'Trade centre 82 × 97 ft, G+2 · karahi house 109 × 66 ft, G+1', area: '≈23,700 sq ft of shops + offices (≈24 shops + 10 offices) · ≈14,400 sq ft karahi house (≈300 covers inside + roof)', round: 57,
    notes: V57 + 'The trade centre in the west, facing the highway across a plaza; the karahi house in the east (karahi line facing north onto its platform, a courtyard with a fire pit, a garden with gazebos in front); the mosque between them at the back. One car park in the middle with an entry (east) and an exit (west) split by a planted island. Parking: only 19 bays at real sizes (Gemini drew ≈35) — this pair is short of parking. Either drop the trade centre to G+1, or give up its front plaza for ≈9 more bays along the frontage.',
    finance: { rows: [['Build cost', 'Rs 24.1–35.8 cr'], ['— trade centre ≈23,700 sq ft @ Rs 5,500–8,000', 'Rs 13.0–19.0 cr'], ['— karahi house ≈14,400 sq ft @ Rs 5,500–8,000', 'Rs 7.9–11.5 cr'], ['— kitchen, furniture', 'Rs 1.2–2.0 cr'], ['— courtyard, garden, plaza, car park', 'Rs 1.4–2.3 cr'], ['— mosque', 'Rs 0.6–1.0 cr'],
      ['Net per year', 'rent ≈ Rs 1.2–2.0 cr · karahi house run ≈ Rs 1.5–4.0 cr or leased ≈ Rs 0.6–1.0 cr']], note: NOTE } },
  7: { name: 'Highway block · 7 · Petrol pump + trade centre + karahi house', status: 'review', size: 'Trade centre 56 × 74 ft, G+2 · karahi house 57 × 56 ft, G+1 · pump: canopy 46 × 60 ft, mart 48 × 24 ft', area: '≈12,400 sq ft of shops + offices · ≈6,400 sq ft karahi house (≈180 covers + gardens) · mart ≈1,150 sq ft · 4 dispensers', round: 57,
    notes: V57 + 'The karahi house in the east (facing west onto its platform, a rear courtyard garden with a fire pit, a front garden with pavilions), the trade centre in the middle facing the highway, the mosque between it and the pump, the pump in the west — its canopy has N–S islands, so cars fuel heading in, then drive back past the mart and out up the west lane. One car park in front of all three: a row along the frontage and a row facing the mosque and the trade centre, 27 bays (Gemini drew ≈60). Gates: the main two-way gate, the pump’s entry for trucks, the exit at the far west.',
    finance: { rows: [['Build cost', 'Rs 18.1–27.1 cr'], ['— trade centre ≈12,400 sq ft @ Rs 5,500–8,000', 'Rs 6.8–9.9 cr'], ['— karahi house ≈6,400 sq ft + kitchen, gardens', 'Rs 4.9–7.4 cr'], ['— pump: canopy, 3 tanks, 4 dispensers, mart, air, licences', 'Rs 5.2–7.8 cr'], ['— car park', 'Rs 0.6–1.0 cr'], ['— mosque', 'Rs 0.6–1.0 cr'],
      ['Net per year', 'pump ≈ Rs 0.9–1.6 cr · rent ≈ Rs 0.7–1.2 cr · karahi house ≈ Rs 0.8–2.2 cr run or ≈ Rs 0.35–0.6 cr leased']], note: NOTE } },
};
