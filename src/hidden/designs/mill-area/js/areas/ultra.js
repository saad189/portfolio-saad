// v43 — "Ultra Extended Land" (Saad, 11 Dec 2026): Option A of the 2D study (split by product, three highway gates) built in 3D,
// with the main gate moved east so the people's road runs dead straight from the highway to the houses street (x 214–238, 24 ft).
// The land: today's compound + the fields east of the main road up to the highway (the "front piece") + all the land behind
// (as Super Extended Land) ≈ 12.1 acres. Fixed: the flour mill, the paddy store (≈900 t) and the saila plant. Everything else is
// laid out again:
//  · Rice (west gate): waiting lanes + in/out weighbridges in a gate yard → 24 ft rice spine past the paddy store, the paddy godown
//    (v45: on the old drying yard), the saila and the boiler → rice hub behind (v45: all the drying, one-way loop). Rice trucks side-load at the hall's
//    east docks (east lane) and north docks (truck strip), then leave up the spine.
//  · Flour (east gate): 36 ft flour road down the east edge with in/out weighbridges → yard with 2 × 2 wheat silos (side by side,
//    so the main road stays straight), intake pit, truck bays → the mill's north apron → out. Wheat comes in bulk to the silos, so
//    the wheat godown's two north doors become the flour despatch docks.
//  · People (main gate): the main road to the head office on the highway, the mosque, the rice office, the staff flats, the houses
//    and the farms. No truck uses it; a 9 ft wall keeps the rice side apart.
// Everything here carries userData.ultraOnly (the group); what Ultra replaces carries userData.ultraOff (context, rice, storage, …).
// v53 (Saad): two Ultra lands. "Super Ultra Extended Land" = the above (the land behind as Super Extended Land, to y −608: solar farm,
// smart farms south of the houses street). "Ultra Extended Land" = the same three-gate layout on Extended Land's land behind (cut at the
// red line, y −394): a shorter drying floor (hub south lane at y −214..−190), the rice-side smart farm south of the hub, a green belt
// south of the houses street, no solar farm. Inside this group: userData.superOnly = Super Ultra only, userData.extOnly = Ultra only.
// v54 (Saad): the front between the rice gate yard and the flour road is a "highway block" that holds nothing or (v55) one of seven
// designs made for it (highway.js) (userData.hw lists the block options a part shows in). The main gate, the shops and the mosque go with it.
// Cars come in by a car gate beside the rice gate (or the flour gate) and use the front drive along the block's back to the main road,
// the head office (moved south, facing the drive) and the flour road. The silos move behind the flour mill; a belt from the intake
// pit in the flour yard fills them.
import * as THREE from 'three';
import { M, P, box, boxR, slab, slabR, segBox, cyl, label, tag, trees, truck, car, tractor, strut, plants, solarArray, rng,
  shutter, railRect, elevator, mergeByMaterial, boom as boomArm, place, darkSheet, flag, roadArrow, decal, freeZone, footpath, FOOTPATH_CARD, panel, rectPts, worldBox, roundRectPts, basin, trough } from '../lib.js';
import { BM, wall, lamp, fenceRun, flatsBlock, houseUnit, guardPost, roundabout, dryingFloor, cornerGarden, slidingGate, smartFarmWest, greenBelt,
  farmerHome, cowShed, greenhouse, highTunnel } from './back.js';
import { hqBuilding, paddyGodownFront } from './extended.js';
import { millHall } from './rice.js';
import { YARD_R } from './storage.js';
import * as offices from './offices.js';

// ---------- frontage geometry (the Sargodha–Gujrat Road side is slanted) ----------
const F = (x) => 528 + 60.5 * x / 220;                                                      // frontage line y at x
const U = [220 / 228.166, 60.5 / 228.166], N = [-U[1], U[0]];                                 // along / out of the frontage
const ANG = Math.atan2(U[1], U[0]), FACE = Math.atan2(N[0], -N[1]);                           // rotation.y along the frontage / facing the road
const at = (t, off = 0) => [U[0] * t + N[0] * off, 528 + U[1] * t + N[1] * off];              // t = ft along the frontage, off = outwards
const upTo = (x1, x2, y1, back = 0) => [[x1, y1], [x2, y1], [x2, F(x2) - back], [x1, F(x1) - back]];   // strip from y1 up to the frontage

export const UL = {
  spine: { x1: 44.6, x2: 68.6, y1: -24 },                    // rice spine, two-way 24 ft (in-lane east, traffic keeps left)
  hallDX: 10.6,                                              // rice mill hall 10.6 ft east of the plan (x 68.6–188.6)
  laneE: { x1: 188.6, y1: -290, x2: 212.6, y2: 110 },         // east lane: hub loop (south of y −24) + docks lane (north of y 12)
  strip: { x1: 68.6, y1: 110, x2: 212.6, y2: 140 },           // truck strip along the hall's north docks, one-way west
  yard: { x1: 68.6, y1: 185, x2: 212.6, y2: 396.4 },          // v43 drying yard (was x 59–195); v45: the paddy godown's apron; v57: square, out to the walls
  godownF: { x1: 84.5, y1: 209, x2: 188.5, y2: 372 },          // v45 (Saad): the paddy godown where the drying yard was; v57 (Saad): 104 × 163 ft (≈2,100 t), a 24 ft truck lane on its north, east and south
  hubN: { x1: 0.6, y1: -24, x2: 212.6, y2: 12 },
  hubW: { x1: 0.6, y1: -290, x2: 24, y2: -24 },
  hubS: { x1: 0.6, y1: -290, x2: 212.6, y2: -265 },
  dryFloor: { x1: 28, y1: -265, x2: 186, y2: -25 },           // v45: all the drying (the v43 godown x 28–128 moved to the front)
  div: 213.2,                                                 // 9 ft wall between the rice side and the people's road
  road: { x1: 214, x2: 238, y1: -358, y2: 400 },              // main road (people); v54: from the front drive to the houses street
  linkC: { x1: 238, y1: -358, x2: 440, y2: -334 },            // houses street → houses + farms gate (as Super Extended)
  riceGate: [44.6, 80.6], flourGate: [406, 436],
  carGate: [96.6, 123.4],                                     // v54 (Saad): car gate beside the rice gate (pillar centres; 23.2 ft clear)
  carLane: { x1: 98, x2: 122 },                               // v54: two-way car lane down the gate yard's east side to the front drive
  drive: { x1: 98, y1: 400, x2: 403, y2: 424 },               // v54: front drive (cars), car lane → main road → head office → flour road
  block: { x1: 122.6, x2: 402.4, y1: 430 },                  // v54: highway block (v55: its seven designs in highway.js)
  scaleOut: { x1: 45.1, y1: 425, x2: 55.6, y2: 485 },        // rice out-scale (northbound, west half of the spine)
  scaleIn: { x1: 73, y1: 420, x2: 83.5, y2: 480 },            // rice in-scale (scale lane x 71–86 after the waiting lanes)
  mosqueDX: 18,
  flourRoad: { x1: 404, x2: 439.4, y1: 99 },
  apron: { x1: 239.6, y1: 99, x2: 404, y2: 134 },
  flourYard: { x1: 239.6, y1: 134, x2: 404, y2: 220 },        // v54: shorter (the silos went behind the mill); v56: 16 ft more to the head office
  silos: [[374, -42], [416, -42], [374, -84], [416, -84]],    // v54: behind the flour mill, in the free land's north-east corner
  pit: { x1: 338, y1: 158, x2: 354, y2: 174 },                // v54: wheat intake pit on the yard's entry lane
  bays: { x1: 239.6, y1: 150, x2: 278, y2: 210 },             // v54: 5 bays; v56 (Saad): 4
  gateHouse: { x1: 380, y1: 186, x2: 402, y2: 216 },          // v56 (Saad): moved south, clear of the head office's tree line
  fScaleIn: { x1: 425.5, y1: 190, x2: 436, y2: 250 },         // flour road: in-scale on the east (southbound) half (v54: 50 ft south)
  fScaleOut: { x1: 408, y1: 190, x2: 418.5, y2: 250 },        // out-scale on the west (northbound) half
  hq: { x1: 240.4, y1: 220.6, x2: 402.4, y2: 400 },           // v54: between the flour yard and the front drive; v56: from y 220.6 (tree line)
  free: { x1: 240, y1: -226, x2: 436, y2: -6 },
  solar: { x1: 4, y1: -604, x2: 210, y2: -296 },
  round: { x: 226, y: -358, R: 32, island: 10, apron: 14 },   // v45 (Saad): the roundabout; v48: centred on this main road, as it sits on the main road in the other lands (the wall opens round it)
  // v53 (Saad): Ultra Extended Land — the land behind as Extended Land's (cut at the red line); the hub keeps its loop, shorter
  cut: -394,
  hubYS: { super: [-290, -265], cut: [-214, -190] },          // the hub's south lane: Super Ultra / Ultra (as Extended Land's truck lane)
  farmGate: [-275, -265],                                     // Ultra: the rice-side smart farm's road → a gate onto the main road
  // v61 (Saad): option — the drying floor carried on to the back wall; the old south lane stays as a cross lane (floor's top = its south edge)
  ext: { super: { south: [-607.4, -583.4], cross: -290 }, cut: { south: [-393.4, -369.4], cross: -214 } },
};
// a child group that shows in one of the two Ultra lands only
const dxGroup = (parent, name, on, card) => { const g = new THREE.Group(); g.name = name; g.userData.dx = on ? 'on' : 'off'; parent.add(g); tag(g, null, card); return g; };   // v61
const only = (parent, name, which) => { const g = new THREE.Group(); g.name = name; g.userData[which === 'super' ? 'superOnly' : 'extOnly'] = true; parent.add(g); return g; };
const NOTE = 'Planning estimate at Dec 2026 prices (±40 % until quotations).';

// ---------- local materials: gate signs ----------
let _um = null;
function UM() {
  if (_um) return _um;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const sign = (l1, l2, bg, fg, acc) => std({ side: THREE.DoubleSide, map: tex(1024, 160, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = acc; x.lineWidth = 8; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 58px Georgia, serif'; x.fillText(l1, w / 2, h * 0.38);
    x.fillStyle = acc; x.font = 'bold 32px sans-serif'; x.fillText(l2, w / 2, h * 0.76); }) });
  _um = {
    rice: sign('MASHALLAH RICE MILL', 'RICE GATE  ·  PADDY IN  ·  RICE OUT', '#7a3e10', '#ffffff', '#f2c230'),
    flour: sign('AL-SADIQ FLOUR MILLS', 'FLOUR GATE  ·  WHEAT IN  ·  FLOUR OUT', '#6e1b27', '#ffffff', '#f2c230'),
    cars: sign('MASHALLAH  ·  AL-SADIQ', 'CAR GATE  ·  STAFF  ·  VISITORS', '#1d2329', '#ffffff', '#f2c230'),
    shop: (() => { const t = M.shutter.map.clone(); t.repeat.set(2.6, 6); t.needsUpdate = true; const m = M.shutter.clone(); m.map = t; return m; })(),
  };
  return _um;
}

// ---------- small helpers ----------
const arrows = (g, list, z = 0.3) => list.forEach(([x, y, d]) => roadArrow(g, x, y, { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 }[d], z));
const dashY = (g, x, y1, y2, z = 0.25) => { for (let y = y2 - 8; y > y1 + 4; y -= 14.5) box(g, x - .25, y - 4, x + .25, y + 4, 0.06, M.whitePaint, z, false); };
const dashX = (g, y, x1, x2, z = 0.25) => { for (let x = x1 + 8; x < x2 - 4; x += 14.5) box(g, x - 4, y - .25, x + 4, y + .25, 0.06, M.whitePaint, z, false); };
// catalogue people and things. Headings: which way they look
const [LN, LW, LS, LE] = [0, Math.PI / 2, Math.PI, -Math.PI / 2], look = (x, y, tx, ty) => Math.atan2(x - tx, ty - y);
const who = (g, model, variant, x, y, z, heading, o) => place(g, model, x, y, z, { variant, heading, seed: Math.abs(Math.round(x + y)) + 1, ...o });
const bed = (g, x, y, z, i = 0) => place(g, 'charpai', x, y, z, { heading: LW, variant: i % 2 ? 'with bedding' : 'plain' });             // long side north–south; sit at x ± 0.9
const roses = (g, list, z) => list.forEach(([x, y, k], i) => place(g, 'shrub', x, y, z, { variant: 'roses', scale: k, seed: i + 1, heading: i * 2.1 }));
// bench 5 ft long looking north, south, east or west; its seat is 1.8 ft up, as the sitting man needs
function bench(g, x, y, face, z = 0.3) {
  const b = new THREE.Group(); b.position.copy(P(x, y, z)); b.rotation.y = face; g.add(b);
  box(b, -2.5, -.6, 2.5, .6, 0.25, M.wood, 1.55); box(b, -2.5, -.75, 2.5, -.6, 1.1, M.wood, 2.1); [-2, 2].forEach(q => { box(b, q - .1, -.5, q + .1, .5, 1.55, M.steelDark); box(b, q - .1, -.85, q + .1, -.75, 3.2, M.steelDark); });
}
// hens round the coops (drawn within 250 ft only)
function hensAt(g, coops, n, seed) {
  const h = rng(seed);
  for (let i = 0; i < n; i++) {
    const [cx, cy] = coops[i % coops.length], a = h() * 6.28, d = 7 + h() * h() * 16;
    place(g, 'hen', cx + d * Math.cos(a), cy + d * Math.sin(a), 0.1, { variant: i % 11 === 0 ? 'rooster' : i % 2 ? 'pecking' : 'hen', heading: h() * 6.28 });
  }
}
// pit-type weighbridge platform (long side along y), yellow guide kerbs, deck joints
function scale(g, r) {
  boxR(g, r, 0.42, M.steel, 0, false);
  box(g, r.x1 - 0.6, r.y1, r.x1, r.y2, 0.8, M.yellow); box(g, r.x2, r.y1, r.x2 + 0.6, r.y2, 0.8, M.yellow);
  for (let y = r.y1 + 10; y < r.y2; y += 10) box(g, r.x1 + .2, y - .15, r.x2 - .2, y + .15, 0.47, M.steelDark, 0, false);
}
// boom barrier across a lane along x (pole at x0, arm towards x1), shown down
function boom(g, x0, x1, y) {
  box(g, x0 - .7, y - .7, x0 + .7, y + .7, 4, M.yellow, 0.25);
  boomArm(g, x0, x1, y, Math.max(2, Math.round(Math.abs(x1 - x0) / 3)));
}
// gate on the slanted frontage: two brick pillars, a beam with the name board facing the road
function frontGate(g, xa, xb, h, mat, signW) {
  const A = [xa, F(xa)], B = [xb, F(xb)];
  [A, B].forEach(([x, y]) => { box(g, x - 1.8, y - 1.8, x + 1.8, y + 1.8, h, M.brick); box(g, x - 2.2, y - 2.2, x + 2.2, y + 2.2, 1, M.plaster, h); cyl(g, x, y, 0.7, 1.6, M.whitePaint, h + 1, 10); });
  segBox(g, A, B, 1.4, 3.6, M.plaster, h - 3.6);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(signW, 3), mat);
  s.position.copy(P((xa + xb) / 2 + N[0] * 0.75, (A[1] + B[1]) / 2 + N[1] * 0.75, h - 1.8)); s.rotation.y = FACE; s.userData.keep = true; g.add(s);
}
// road apron from a gate (or the shops' forecourt) out to the carriageway, flared
function apron(g, x1, x2, flare = 10) {
  slab(g, [[x1, F(x1) - 0.4], [x2, F(x2) - 0.4], [x2 + flare + N[0] * 19, F(x2 + flare) + N[1] * 19], [x1 - flare + N[0] * 19, F(x1 - flare) + N[1] * 19]], 0.2, M.road, -0.15);
}

// =====================================================================================================================
export function build(scene) {
  const u = new THREE.Group(); u.name = 'ultraLand'; u.userData.ultraOnly = true; scene.add(u);
  ground(u);
  walls(u);
  mainRoad(u);
  riceGate(u);
  frontDrive(u);
  highwayBlock(u);
  riceCore(u);
  riceHub(u);
  solar(only(u, 'ultraSuperBehind', 'super'));
  landBehindCut(only(u, 'ultraCutBehind', 'cut'));
  solarOnFree(only(u, 'ultraFreeSolar', 'super'));                // v61: the option's solar farm, on the free land
  farmOnFree(only(u, 'ultraFreeFarm', 'cut'));                    // v61: the option's smart farm, on the free land
  flourSide(u);
  silosBehind(u);
  headOffice(u);
  backEast(u);
  mergeByMaterial(u);
  return u;
}

// ---------- ground: the land behind + the front piece (today's compound keeps its own ground) ----------
function ground(u) {
  const g = new THREE.Group(); g.name = 'ultraGround'; u.add(g);
  [['super', -608, LAND_CARD], ['cut', UL.cut, LAND_CARD_C]].forEach(([k, y0, card]) => {                // v53: Super Ultra to −608, Ultra to the red line
    const gg = only(g, 'ultraGround_' + k, k);
    slab(gg, [[0, y0], [440, y0], [440, 0], [0, 0]], 0.1, M.soil, -0.1);
    slab(gg, [[220, 280.5], [440, 280.5], [440, F(440)], [220, F(220)]], 0.1, M.soil, -0.1);
    tag(gg, null, card);
  });
}

// ---------- walls: boundary, frontage pieces, the rice-side wall along the main road, flour yard + head office walls ----------
function walls(u) {
  const w = new THREE.Group(); w.name = 'ultraWalls'; u.add(w);
  wall(w, [0, UL.cut], [0, F(0) - 0.6]);
  wall(w, [440, UL.cut], [440, -358]); wall(w, [440, -334], [440, F(440) - 0.6]);        // gap −358..−334 = the houses + farms gate (kept)
  const wS = only(w, 'ultraWallsSuper', 'super'), wC = only(w, 'ultraWallsCut', 'cut');        // v53: Super Ultra to −608 · Ultra on the red line
  wall(wS, [0, -608], [0, UL.cut]); wall(wS, [0, -608], [440, -608]); wall(wS, [440, -608], [440, UL.cut]);
  wall(wC, [0, UL.cut], [440, UL.cut]);
  const fw = (x1, x2) => wall(w, [x1, F(x1) - 0.6], [x2, F(x2) - 0.6]);
  fw(0, 41); fw(84.2, 94.8);                                                             // either side of the rice gate (v54: the car gate from x 94.8)
  // rice side ↔ people's road: 9 ft wall, a door to the rice office, then a low wall + railing past the mosque (gateway) and the shops
  const D = UL.div;
  const dR = Math.sqrt(35 * 35 - (D - UL.round.x) ** 2);                                                 // v45: opened round the roundabout (3 ft off its edge)
  // v46 (Saad): open along the rice office's front (y 140–185) — the office faces the main road; bollards keep trucks on the rice side
  // v51 (Saad): no wall between the smart farm and the solar farm south of the roundabout (the solar farm's fence is enough), and a
  // 24 ft sliding gate from the main road into the rice hub's south lane, just north of the roundabout
  // v53: Super Ultra — the hub gate at y −290..−265 · Ultra — the hub gate at y −214..−190 + a 10 ft farm gate at the smart farm's road
  const pil = (g, y) => { box(g, D - 1, y - 1, D + 1, y + 1, 10, M.brick); box(g, D - 1.3, y - 1.3, D + 1.3, y + 1.3, 0.5, M.plaster, 10); };
  const gateAt = (g, [y1, y2], text) => {
    slidingGate(g, 'y', D, y1 + 1.4, y2 - 1.4, -2, 1);
    slab(g, [[212.6, y1], [214, y1], [214, y2], [212.6, y2]], 0.25, M.concrete);
    label(g, text, 213.2, (y1 + y2) / 2, 11, '', 2);
  };
  wall(w, [D, -190], [D, 140]); wall(w, [D, 185], [D, 397]);
  pil(w, UL.round.y + dR);
  // v54: the rice side's north edge — a 9 ft wall between the godown's apron and the front drive, a low wall + railing between the
  // gate yard's waiting lane and the car lane
  wall(w, [97.7, 397], [D, 397]); pil(w, 397); box(w, 96.7, 396, 98.7, 398, 10, M.brick);
  segBox(w, [97.7, 397.6], [97.7, F(97.7) - 3], 1.1, 3.5, M.brick); segBox(w, [97.7, 397.6], [97.7, F(97.7) - 3], 1.4, 0.4, M.plaster, 3.5); panel(w, [97.7, 397.6], [97.7, F(97.7) - 3], 3.9, 2.6, M.railBlue);
  const [s1, s2] = UL.hubYS.super, [c1, c2] = UL.hubYS.cut, [f1, f2] = UL.farmGate;
  wall(wS, [D, UL.round.y + dR], [D, s1]); wall(wS, [D, s2], [D, -190]); [s1, s2].forEach(y => pil(wS, y));
  gateAt(wS, [s1, s2], 'Hub gate (from the roundabout)');
  slab(dxGroup(wS, 'ultraStripSouth', false, WALLS_CARD), [[210.6, -607.4], [220, -607.4], [220, -392], [210.6, -392]], 0.2, M.grass);   // the strip where the wall stood
  { // v61: with the drying floor carried on to the back wall, the rice side is walled off south of the roundabout too
    const ws = dxGroup(wS, 'ultraWallSouth', true, WALLS_CARD), T = UL.round, FR = 35;
    wall(ws, [D, T.y - dR], [D, -607.4]); pil(ws, T.y - dR);
    slab(ws, [[213.8, -607.4], [220, -607.4], [220, -392], [213.8, -392]], 0.2, M.grass);
    const a0 = Math.atan2(dR, D - T.x), a1 = Math.atan2(-dR, D - T.x) + 2 * Math.PI, arcP = [];
    for (let k = 0; k <= 16; k++) { const a = a0 + (a1 - a0) * k / 16; arcP.push([T.x + FR * Math.cos(a), T.y + FR * Math.sin(a)]); }
    for (let k = 0; k < arcP.length - 1; k++) fenceRun(ws, arcP[k], arcP[k + 1]);
  }
  wall(wC, [D, UL.round.y + dR], [D, f1]); wall(wC, [D, f2], [D, c1]); [f1, f2, c1, c2].forEach(y => pil(wC, y));
  gateAt(wC, [c1, c2], 'Hub gate (from the main road)');
  gateAt(dxGroup(wC, 'ultraFarmGateOpen', false, WALLS_CARD), [f1, f2], 'Farm gate');
  wall(dxGroup(wC, 'ultraFarmGateShut', true, WALLS_CARD), [D, f1], [D, f2]);          // v61: walled up with the option (the farm has moved)
  [140, 185].forEach(y => box(w, D - 1, y - 1, D + 1, y + 1, 10, M.brick));
  // v46 (Saad): the flour yard's wall on the main road starts at the first truck bay (y 148), so the mill's north apron is open to the
  // main road (bollards: people, bikes and hand trolleys through, no trucks); one gate from the yard to the head office's walk (x 255–263);
  // a gate + drive from the flour road into the head office forecourt (y 534–558), like the campus gate on the main road
  // v54: the yard ends at y 236 (head office south of the front drive); the flour road's gate to the drive at y 400–424
  wall(w, [239.6, 148], [239.6, 220]);                                                   // flour yard ↔ main road
  wall(w, [239.6, 220], [254.6, 220]); wall(w, [263.4, 220], [403, 220]);                // head office ↔ flour yard, gate at the walk (v56: y 220)
  wall(w, [403, 220], [403, 400]); wall(w, [403, 424], [403, F(403) - 2.4]);             // head office / block ↔ flour road, gate at the front drive
  [[239.6, 148], [254.6, 220], [263.4, 220]].forEach(([x, y]) => { box(w, x - 1, y - 1, x + 1, y + 1, 10, M.brick); box(w, x - 1.3, y - 1.3, x + 1.3, y + 1.3, 0.5, M.plaster, 10); });
  const bol = (x, y) => { cyl(w, x, y, 0.45, 3, M.steelDark, 0, 10); cyl(w, x, y, 0.47, 0.4, M.yellow, 2.2, 10); };
  for (let y = 101; y < 117; y += 6) bol(239.4, y);                                      // apron ↔ main road (v50: y ≈119–147 is the flour office car park's entrance)
  [205.6, 209.2, 212.6].forEach(x => { bol(x, 141); bol(x, 184); });                     // rice office forecourt ↔ truck strip / godown apron
  box(w, 255.2, 220.4, 255.6, 224.4, 6.5, M.steelGreen, 0.2); box(w, 262.4, 220.4, 262.8, 224.4, 6.5, M.steelGreen, 0.2);   // pedestrian gate, both leaves open
  segBox(w, [403.6, 134], [403.6, 150], 0.9, 3, M.brick); segBox(w, [403.6, 182], [403.6, 220], 0.9, 3, M.brick);   // kerb wall, yard ↔ flour road (entry y 150–182)
  [400.6, 423.4].forEach(y => { box(w, 401.8, y - 1.2, 404.2, y + 1.2, 10, M.stoneDark); box(w, 401.5, y - 1.5, 404.5, y + 1.5, 0.6, M.darkMetal, 10); });   // gate pillars: flour road → front drive
  tag(w, null, WALLS_CARD);
}

// ---------- the main road (people only), straight from the front drive to the houses street (v54: no main gate on the highway) ----------
function mainRoad(u) {
  const r = new THREE.Group(); r.name = 'ultraMainRoad'; u.add(r);
  const R = UL.road, C = UL.linkC;
  slab(r, [[R.x1, R.y1], [R.x2, R.y1], [R.x2, R.y2], [R.x1, R.y2]], 0.25, M.road);
  dashY(r, 226, -322, R.y2 - 4);
  slabR(r, C, 0.25, M.road); dashX(r, -346, 261, C.x2);
  footpath(r, { x1: 250, y1: -334, x2: 438.5, y2: -329 }, ['S'], FOOTPATH_CARD);              // v48: both start where the roundabout ends
  footpath(r, { x1: 260, y1: -363, x2: 436.6, y2: -358 }, ['N'], FOOTPATH_CARD);
  roundabout(r, ROUND_CARD, UL.round);                                                                           // v45 (Saad): as in Extended Land
  for (let y = 380; y > -330; y -= 80) if (y < 95 || y > 300) lamp(r, 238.7, y, 'W');
  [300, 400].forEach(x => lamp(r, x, -333.4, 'S'));
  [[232, 340, LS, 0xffffff], [220, 200, LN, 0x2b2f36], [232, -100, LS, 0x7a1f1f]].forEach(q => car(r, ...q, { idle: 'familyU' }));                 // keep left: south on the east half
  who(r, 'man', 'walking', 236.3, 330, 0.25, LS, { walk: { a: [236.3, 330], b: [236.3, 250], speed: 4 } });
  tag(r, null, MAIN_ROAD_CARD);
  label(r, 'Main road · people only · 24 ft, straight', 226, 330, 1, 'road', 2);
  label(r, 'Houses street', 330, -346, 1, 'road', 2);
}

// ---------- v54 (Saad): car gate beside the rice gate, car lane, front drive along the highway block's back ----------
// Staff, visitors and the family come in by the car gate (or the flour gate) and drive along the front drive to the main road, the head
// office and the flour road; no truck uses it. Traffic keeps left: in on the lane's east half, out on its west half.
function frontDrive(u) {
  const r = new THREE.Group(); r.name = 'ultraFrontDrive'; u.add(r);
  const C = UL.carLane, Dv = UL.drive, [ga, gb] = UL.carGate;
  slab(r, upTo(C.x1 + 0.3, C.x2, Dv.y2 - 1), 0.25, M.road);
  slabR(r, Dv, 0.25, M.road);
  dashY(r, 110, Dv.y2 + 2, F(110) - 6); dashX(r, 412, 126, 210); dashX(r, 412, 242, 400);
  arrows(r, [[116, 520, 'S'], [116, 450, 'S'], [104, 470, 'N'], [104, 530, 'N'], [160, 418, 'E'], [300, 418, 'E'], [190, 406, 'W'], [340, 406, 'W']]);
  footpath(r, { x1: 122.6, y1: 424.4, x2: 402.4, y2: 429.4 }, ['S'], FOOTPATH_CARD);
  [150, 290, 380].forEach(x => lamp(r, x, 429, 'S')); lamp(r, 122.2, 480, 'W');
  const cg = new THREE.Group(); cg.name = 'ultraCarGate'; r.add(cg);
  frontGate(cg, ga, gb, 15, UM().cars, 22);
  apron(cg, ga + 1.4, gb, 2);
  boom(cg, gb - 2.4, ga + 2.4, F(110) - 14);
  decal(cg, 116, 535, 7, 24, 'tracks', 0, 0.25); decal(cg, 104, 535, 7, 24, 'tracks', 0, 0.25);
  tag(cg, null, CAR_GATE_CARD);
  label(cg, 'Car gate · staff + visitors', 110, F(110) - 2, 21, 'major', 1);
  [[116, 505, LS, 0xffffff], [104, 440, LN, 0x2b2f36], [180, 418, LE, 0x7a1f1f], [330, 406, LW, 0xd8d4cc]].forEach(q => car(r, ...q, { idle: 'visitorU' }));
  tag(r, null, FRONT_DRIVE_CARD);
  label(r, 'Front drive · cars · 24 ft', 300, 412, 1, 'road', 2);
  label(r, 'Car lane', 110, 470, 1, 'road', 2);
}

// ---------- v54 (Saad): the highway block — empty, or (v55) one of seven designs made for it (built in highway.js) ----------
function highwayBlock(u) {
  const b = new THREE.Group(); b.name = 'ultraHighwayBlock'; u.add(b);
  const K = UL.block;
  slab(b, [[K.x1, K.y1 + 0.6], [K.x2, K.y1 + 0.6], [K.x2, F(K.x2) - 0.6], [K.x1, F(K.x1) - 0.6]], 0.12, M.soil, -0.06);
  wall(b, [K.x1, K.y1], [K.x1, F(K.x1) - 0.6]);
  tag(b, null, BLOCK_CARD);
  // v55: the seven designs (highway.js) bring their own back wall (with the mosque's gate) and an open frontage; empty is walled all round
  const e = new THREE.Group(); e.name = 'ultraBlockEmpty'; e.userData.hw = [0]; b.add(e);
  wall(e, [K.x1, K.y1], [403, K.y1]); wall(e, [125.2, F(125.2) - 0.6], [K.x2, F(K.x2) - 0.6]);
  tag(e, null, BLOCK_CARD);
  label(e, 'Highway block · empty (choose under Front zone)', 262, 512, 4, 'major', 1);
}

// ---------- rice gate yard: gate, waiting lanes, in/out weighbridges round a cabin island, paddy purchase office; the spine ----------
function riceGate(u) {
  const g = new THREE.Group(); g.name = 'ultraRiceGate'; u.add(g);
  const S = UL.spine, [ga, gb] = UL.riceGate;
  // the spine: 24 ft, two-way, from the gate to the hub; in-lane on the east half (traffic keeps left)
  slab(g, upTo(S.x1, S.x2, S.y1), 0.25, M.road);
  dashY(g, 56.6, S.y1, 405);
  arrows(g, [[62.6, 380, 'S'], [62.6, 250, 'S'], [62.6, 100, 'S'], [62.6, 2, 'S'], [50.6, 40, 'N'], [50.6, 200, 'N'], [50.6, 370, 'N']]);
  // gate yard: paving each side of the spine, waiting lanes on the east (entered right inside the gate), scale lane, turn onto the spine
  slab(g, upTo(S.x2, 97.1, 395), 0.24, M.concrete);                                               // v54: the car lane takes x 98–122
  slab(g, upTo(0.6, S.x1, 410.5), 0.24, M.concrete);
  box(g, 85.8, 486, 86.2, F(86) - 3, 0.05, M.whitePaint, 0.24, false);
  box(g, 70.8, 418, 71.2, 486, 0.05, M.whitePaint, 0.24, false);
  arrows(g, [[78.3, 530, 'S'], [91.8, 520, 'S'], [78.3, 500, 'S'], [74, 409, 'W']], 0.25);
  // cabin island between the out-scale (west) and the in-scale (east): weighbridge operator + paddy sampler, windows both sides
  box(g, 57, 430, 71, 480, 0.6, M.stone);
  box(g, 59, 440, 69, 470, 10, M.cabin, 0.6); box(g, 58.4, 439.4, 69.6, 470.6, 0.5, M.trimRed, 10.6);
  box(g, 58.8, 446, 59, 464, 4, M.glass, 4); box(g, 69, 446, 69.2, 464, 4, M.glass, 4); box(g, 63, 469.9, 66, 470.1, 7, M.wood, 0.6);
  scale(g, UL.scaleOut); scale(g, UL.scaleIn);
  cyl(g, 87.5, 466, 0.6, 16, M.steelBlue, 0, 10); strut(g, [87.5, 466, 15.4], [78.3, 456, 15.4], 0.6, M.steelBlue); strut(g, [78.3, 456, 15], [78.3, 456, 13.4], 0.25, M.steel);   // paddy probe, drawn up over the load
  [[71.5, 418, 0], [57, 487, 1]].forEach(([x, y]) => { cyl(g, x, y, 0.25, 9, M.steel, 0.25, 8); box(g, x - .6, y - .3, x + .6, y + .3, 2.4, M.steelDark, 9.2); });  // traffic lights
  boom(g, 71.5, 85.5, 419); boom(g, 56.2, 45.4, 487);
  // paddy purchase office on the west (farmers' counter, cash, washrooms), with a shade tree + charpais
  box(g, 6, 440, 38, 476, 11, M.plaster, 0.24); box(g, 5.6, 439.6, 38.4, 476.4, 0.6, M.slab, 11.2);
  box(g, 38.4, 446, 38.6, 470, 4.5, M.glass, 3.5); box(g, 38.2, 455, 40.5, 461, 0.4, M.slab, 8.5);
  box(g, 10, 476.4, 34, 482, 0.4, M.slab, 9); [10.5, 22, 33.5].forEach(x => cyl(g, x, 481.5, 0.3, 9, M.steel, 0.24, 8));
  trees(g, [[20, 500, 0.6, 0], [8, 425, 0.45, 0]], 61);
  box(g, 20, 476, 23.6, 476.15, 7, M.wood, 0.24); box(g, 12, 476, 17, 476.15, 3.6, M.glass, 3.4);        // door + window under the canopy
  [14, 24].forEach((x, i) => bed(g, x, 492, 0.24, i)); who(g, 'man', 'sitting', 14.9, 491, 0.24, LE); who(g, 'man', 'sitting', 23.1, 492.6, 0.24, LW);      // two farmers waiting to be paid
  place(g, 'sacks', 29.4, 479, 0.24, { variant: 'jute small pile', heading: LS, scale: 0.8 });                  // samples
  place(g, 'motorbike', 8, 486, 0.24, { heading: 2.2 });
  box(g, 30, 512, 38, 520, 8, M.house, 0.24); box(g, 29.6, 511.6, 38.4, 520.4, 0.5, M.slab, 8.24); box(g, 38.4, 514, 38.6, 518, 3.5, M.glass, 3);   // gate guard
  // gate on the highway + apron
  frontGate(g, ga - 1.8, gb + 1.8, 17, UM().rice, 32);
  apron(g, ga - 2, gb + 2, 10);
  // traffic
  // one on the in-scale, a trolley and a truck waiting, one just turning in from the gate; an empty one weighing out
  truck(g, 78.3, 450, LS, true, { z: 0.47, idle: 'riceU' }); tractor(g, 78.3, 500, LS, true, 0, { idle: 'riceU' }); truck(g, 91.8, 515, LS, true, { variant: 'paddy sacks' }); truck(g, 65, 529, LS + 0.2, true, { variant: 'paddy sacks', idle: 'riceU' });
  truck(g, 50.4, 455, LN, false, { z: 0.47, idle: 'riceU' });
  who(g, 'man', 'standing', 40.2, 458, 0.24, LW); who(g, 'man', 'talking', 41.6, 462, 0.24, look(41.6, 462, 40.2, 458));       // at the farmers' counter
  who(g, 'worker', 'standing', 70.1, 455, 0.6, LE); who(g, 'worker', 'standing', 68, 484, 0.25, look(68, 484, 78, 495));        // sampler; the man who calls the next one onto the scale
  who(g, 'guard', 'saluting', 41.5, 524, 0.24, look(41.5, 524, 65, 529));
  decal(g, 64, 532, 9, 24, 'tracks', 0.2, 0.25); decal(g, 50.4, 512, 8, 34, 'tracks', 0, 0.25); decal(g, 73, 409, 12, 9, 'paddy', 0, 0.24); decal(g, 91.8, 503, 7, 9, 'oil', 0, 0.24); decal(g, 66, 400, 8, 24, 'tracks', -0.35, 0.25); decal(g, 24, 486, 16, 9, 'dust', 0, 0.24);
  tag(g, { x1: 0, y1: 410, x2: 97.7, y2: F(97.7) }, RICE_GATE_CARD);
  label(g, 'Rice gate · paddy in, rice out', 62.6, F(62.6) - 2, 23, 'major', 1);
  label(g, 'Waiting lane', 92, 515, 14, '', 2);
  label(g, 'Weighbridges · in + out', 64, 455, 16, '', 1);
  label(g, 'Paddy purchase office', 22, 458, 15, '', 2);
  const sp = new THREE.Group(); sp.name = 'riceSpine'; g.add(sp);
  tag(sp, null, SPINE_CARD);
  label(sp, 'Rice spine · 24 ft · two-way', 56.6, 140, 1, 'road', 2);
}

// ---------- rice core: paddy godown on the old drying yard (v45), truck strip, east lane, rice mill hall (10.6 ft east), rice office ----------
function riceCore(u) {
  const c = new THREE.Group(); c.name = 'ultraRiceCore'; u.add(c);
  // v57 (Saad): every side has room for a truck to pass — 24 ft lanes on the north, east and south (one-way, clockwise: in off the spine or
  // straight from the in-scale, east along the north end, south down the east side, west along the south end back to the spine); on the
  // west, the ≈16 ft apron where trucks stand at the doors, beside the 24 ft spine. The apron is square and runs out to the walls.
  const Y = UL.yard, gdn = paddyGodownFront(c, { GD: UL.godownF, apron: [[Y.x1, Y.y1], [Y.x2, Y.y1], [Y.x2, Y.y2], [Y.x1, Y.y2]], eastDoors: [], westDoors: [247, 295, 343],
    card: GODOWN_CARD, trucks: [[77.5, 295, Math.PI], [200.6, 268, Math.PI]], title: 'Paddy godown · ≈2,100 t (24 ft truck lanes round it)' });   // v45 (Saad)
  gdn.children.forEach(o => { if (o.userData.place?.model === 'truck') o.userData.idle = 'riceU'; });
  const GL = new THREE.Group(); GL.name = 'ultraGodownLanes'; gdn.add(GL);
  arrows(GL, [[112, 384.2, 'E'], [164, 384.2, 'E'], [200.6, 340, 'S'], [200.6, 225, 'S'], [164, 197, 'W'], [112, 197, 'W']], 0.32);
  tag(GL, null, GODOWN_LANES_CARD);
  label(GL, 'Truck lane · 24 ft · one-way', 200.6, 300, 1, 'road', 2);
  const L = new THREE.Group(); L.name = 'ultraRiceLanes'; c.add(L);
  slabR(L, UL.strip, 0.26, M.concrete);
  slabR(L, { x1: UL.laneE.x1, y1: 12, x2: UL.laneE.x2, y2: 110 }, 0.26, M.concrete);
  slabR(L, { x1: 68.6, y1: 140, x2: 150, y2: 185 }, 0.24, M.concrete);
  slab(L, [[204, 140], [214, 140], [214, 185], [204, 185]], 0.3, M.paver);                             // office forecourt, open to the main road (v46)
  box(L, 68.6, 110.4, 212.6, 110.9, 0.05, M.yellow, 0.26, false);
  arrows(L, [[200.6, 40, 'N'], [200.6, 90, 'N'], [184, 125, 'W'], [126, 125, 'W'], [84, 125, 'W']]);
  freeZone(L, { x1: 72, y1: 143, x2: 124, y2: 182 }, 'Open yard · saila access');                 // v50: east end → the rice office's car park
  truck(L, 193.6, 60, LN, true, { idle: 'riceU' }); truck(L, 152, 115, LW, true); truck(L, 110, 128, LW, false, { idle: 'riceU' });
  who(L, 'worker', 'carrying', 194.4, 41, 0.26, LN, { idle: 'riceU' }); who(L, 'worker', 'carrying', 171.5, 114.6, 0.26, LW); place(L, 'sacks', 179, 114, 0.26, { variant: 'pallet stack' });      // bags from the docks to the tail boards
  decal(L, 200.6, 28, 8, 26, 'tracks', 0, 0.26); decal(L, 180, 116, 14, 9, 'dust', 0, 0.26); decal(L, 152, 117, 7, 10, 'oil', LW, 0.26); decal(L, 78, 127, 8, 22, 'tracks', LW, 0.26);
  tag(L, null, RICE_LANES_CARD);
  label(L, 'East docks lane · one-way north', 200.6, 66, 3, 'road', 2);
  label(L, 'Truck strip · north docks · one-way west', 140, 132, 3, 'road', 2);
  const h = millHall(c, UL.hallDX, HALL_CARD);
  [138, 168].forEach(x => shutter(h, x, 110, 'N', 12, 14, true, true));                                // 2 more north docks (finished goods)
  const ow = new THREE.Group(); ow.position.set(38, 0, -14); c.add(ow); offices.buildOps(ow);          // rice office → x 150–204 × y 140–181
  ow.traverse(o => { if (o.name === 'offices') o.userData.info = { ...o.userData.info, ...RICE_OFFICE_CARD }; });
  who(c, 'man', 'walking', 209, 152, 0.3, LW);
  // v50 (Saad): 4 car bays for the rice mill, against the office's west wall at the east end of the open yard; side door from the walkway
  const pk = new THREE.Group(); pk.name = 'ultraRiceParking'; c.add(pk);
  slab(pk, [[128, 143], [148, 143], [148, 182], [128, 182]], 0.27, M.road);
  slab(pk, [[148, 141], [150, 141], [150, 182], [148, 182]], 0.36, M.slab);
  [144.5, 153.5, 162.5, 171.5, 180.5].forEach(y => box(pk, 130, y - .15, 148, y + .15, 0.05, M.whitePaint, 0.28, false));
  [149, 158, 167, 176].forEach(y => box(pk, 145.6, y - 2.5, 146.4, y + 2.5, 0.4, M.yellow, 0.28));
  [[0x7a1f1f, 149], [0xffffff, 167], [0x2b2f36, 176]].forEach(([col, y]) => car(pk, 138, y, LE, col));
  box(pk, 149.7, 163.5, 150.1, 169.5, 7.2, M.glass, 0.4); box(pk, 146.8, 162.5, 150, 170.5, 0.4, M.darkMetal, 9.2);   // side door + canopy
  tag(pk, { x1: 128, y1: 141, x2: 150, y2: 182 }, RICE_PARK_CARD);
  label(pk, 'Rice office parking · 4', 138, 162, 4, 'road', 2);
}

// ---------- rice hub behind the hall: one-way loop round the godown + drying floor; belt from the godown to the saila ----------
function riceHub(u) {
  const hb = new THREE.Group(); hb.name = 'ultraRiceHub'; u.add(hb);
  // v53: the north lane, the belt and the label are the same in both Ultra lands; the loop's south end (and so the floor) differs —
  // Super Ultra: south lane y −290..−265, floor 158 × 240 ft · Ultra: south lane y −214..−190 (Extended Land's truck lane), floor 158 × 165 ft
  label(hb, 'Rice hub · one-way loop round the drying floor', 100, -6, 2, 'road', 2);
  truck(hb, 120, -8, -Math.PI / 2, true, { idle: 'riceU' });
  [['super', HUB_CARD, DRY_CARD], ['cut', HUB_CARD_C, DRY_CARD_C]].forEach(([k, hubCard, dryCard]) => {
    const [yS, yF] = UL.hubYS[k], ym = (yS + yF) / 2, g = only(hb, 'ultraHub_' + k, k);
    const ln = new THREE.Group(); ln.name = 'ultraHubLanes'; g.add(ln);
    arrows(ln, [[100, -10, 'E'], [160, -10, 'E'], [30, 4, 'E']]);
    [UL.hubN, { x1: UL.hubW.x1, y1: yS, x2: UL.hubW.x2, y2: -24 }, { x1: 0.6, y1: yS, x2: 212.6, y2: yF }, { x1: UL.laneE.x1, y1: yS, x2: UL.laneE.x2, y2: -24 }].forEach(r => slabR(ln, r, 0.24, M.concrete));
    slab(ln, [[186, yF], [188.6, yF], [188.6, -25], [186, -25]], 0.26, M.grass);
    slab(ln, [[24, yF], [28, yF], [28, -25], [24, -25]], 0.26, M.grass);
    arrows(ln, [[200.6, -60, 'S'], [200.6, -150, 'S'], [200.6, yF + 25, 'S'], [150, ym, 'W'], [60, ym, 'W'], [12, yF + 25, 'N'], [12, -120, 'N'], [12, -50, 'N']]);
    truck(ln, 200.6, -110, Math.PI, true, { idle: 'riceU' }); truck(ln, 12, k === 'super' ? -170 : -150, 0, false, { idle: 'riceU' });
    decal(ln, 200.6, -30, 8, 26, 'tracks', 0, 0.24); decal(ln, 12, -36, 8, 26, 'tracks', 0, 0.24); decal(ln, 192, yF - 4, 14, 9, 'paddy', 0, 0.24);
    for (let y = -40; y > yF; y -= 80) lamp(ln, 187.8, y, 'E');
    tag(ln, null, hubCard);
    dryingFloor(g, { x1: 28, y1: yF, x2: 186, y2: -25 }, dryCard);                                   // v45 (Saad): all the drying, on the old godown's strip too
    g.getObjectByName('dryingFloor').children.forEach(o => { if (o.userData.idle || (o.userData.place?.model === 'paddyheap' && Math.hypot(o.position.x - 97, o.position.z + yF + 15) < 3)) o.userData.idle = 'trolleyS trolleyC'; else if (o.userData.place?.model === 'worker') o.userData.idle = 'rakersU'; else if (o.userData.place?.model === 'sacks' && o.position.x === 164) o.userData.idle = 'baggedS baggedC'; });   // the trolleys with their heap, the men and the sacks they take; the ids of js/work/ultra.js
    dryExt(g, k); g.getObjectByName('ultraDryExt_' + k).getObjectByName('dryingFloor').children.forEach(o => { if (o.userData.idle) o.userData.idle = ''; else if (o.userData.place?.variant === 'raking') o.userData.idle = 'rakersSL rakersCL'; });                                                                                     // v61: the option
  });
  belt(hb);
}
function belt(hb) {
  const bl = new THREE.Group(); bl.name = 'ultraPaddyBelt'; hb.add(bl);
  // v45: tipping pit at the drying floor's north-west corner (grate + canopy) → short screw → the bucket elevator
  box(bl, 30, -38, 44, -28, 0.38, M.steelDark, 0, false);
  for (let x = 31, k = 0; x < 44; x += 1.5) box(bl, x - .1, -37.5, x + .1, -28.5, 0.42, M.steel, 0, false);
  [[30.5, -37.5], [43.5, -37.5], [30.5, -28.5], [43.5, -28.5]].forEach(([x, y]) => box(bl, x - .3, y - .3, x + .3, y + .3, 12, M.steel));
  box(bl, 29, -39, 45, -27, 0.35, M.roof, 12.1);
  box(bl, 26.8, -30.1, 30.4, -28.9, 0.8, M.steelDark, 0.3);
  elevator(bl, 26, -29.5, 30);
  strut(bl, [26, -27, 31], [44.3, -10, 26.2], 2.4, M.steelGreen);                                      // over the north lane's west end
  box(bl, 43.4, -10, 45.2, 84, 2.4, M.steelGreen, 25);                                                 // beside the boiler, on the spine's west edge
  [20, 52, 80].forEach(y => box(bl, 43.6, y - .4, 44.4, y + .4, 24.4, M.steelDark));
  strut(bl, [44.3, 83.5, 25.5], [40, 91.5, 6], 1.3, M.steelGreen);
  // dried paddy shovelled into the pit; what is bagged instead waits beside it
  place(bl, 'paddyheap', 36, -33.5, 0.38, { scale: [0.42, 0.5, 0.42] }); who(bl, 'worker', 'shovelling', 45.6, -34, 0.3, look(45.6, -34, 38, -33.5));
  place(bl, 'sacks', 52, -30, 0.3, { variant: 'jute pallet stack' }); decal(bl, 47, -38, 12, 8, 'paddy', 0.3, 0.3);
  tag(bl, null, BELT_CARD);
  label(bl, 'Belt to the saila intake', 44.3, 36, 30, '', 2);
}

// ---------- solar farm (≈690 kWp since v48) + free-range hens, south of the rice hub ----------
function solar(u) {
  const S = UL.solar, sf = new THREE.Group(); sf.name = 'ultraSolar'; sf.userData.dx = 'off'; u.add(sf);          // v61: off with the option
  slab(sf, rectPts(S), 0.12, M.gravel, -0.02);
  // v45: the roundabout takes a bite out of the north-east corner — rows 8–11 end short, the fence follows it 3 ft off its edge
  const T = UL.round, FR = 35, rowEnd = { 8: 190, 9: 190 };                                           // v48: roundabout 18.5 ft further east
  for (let i = 0; i < 11; i++) {
    const yc = -585 + i * 26.5, x2 = rowEnd[i] || 202;
    solarArray(sf, (12 + x2) / 2, yc, 6.9, x2 - 12, 15.6, 0.35, 0);
    for (let x = 14; x <= x2 - 1; x += 14) { box(sf, x - .2, yc - 6.6, x + .2, yc - 6.2, 4.4, M.steel); box(sf, x - .2, yc + 6.2, x + .2, yc + 6.6, 9.6, M.steel); }
  }
  const dA = Math.sqrt(FR * FR - (S.x2 - T.x) ** 2), a0 = Math.atan2(-dA, S.x2 - T.x), a1 = Math.atan2(dA, S.x2 - T.x), arcP = [];
  for (let k = 0; k <= 18; k++) { const a = a0 - (a0 + 2 * Math.PI - a1) * k / 18; arcP.push([T.x + FR * Math.cos(a), T.y + FR * Math.sin(a)]); }
  fenceRun(sf, [S.x1, S.y2], [S.x1, S.y1]); fenceRun(sf, [S.x1, S.y1], [S.x2, S.y1]); fenceRun(sf, [S.x2, S.y1], arcP[0]);
  for (let k = 0; k < arcP.length - 1; k++) fenceRun(sf, arcP[k], arcP[k + 1]);
  fenceRun(sf, arcP[arcP.length - 1], [S.x2, S.y2]);
  fenceRun(sf, [S.x2, S.y2], [104, S.y2]); fenceRun(sf, [90, S.y2], [S.x1, S.y2]);                       // gate x 90–104 onto the hub's south lane
  slab(sf, [[90, S.y2], [104, S.y2], [104, -290], [90, -290]], 0.2, M.gravel);
  box(sf, 166, -309, 186, -299, 10, M.brick); box(sf, 165.6, -309.4, 186.4, -298.6, 0.5, M.slab, 10);   // inverter room
  box(sf, 150, -308, 160, -300, 7, M.steelDark); for (let x = 151; x < 160; x += 1.5) box(sf, x - .2, -308.6, x + .2, -299.4, 6, M.steel);
  cyl(sf, 140, -303, 3, 6, M.tarpGreen, 0, 14);
  box(sf, 10, -309, 56, -298, 9, M.cladWhite); box(sf, 9.5, -309.5, 56.5, -297.5, 0.5, M.roof, 9); box(sf, 28, -309.2, 34, -308.9, 7, M.steelDark, 0.2);   // poultry house + egg room
  [[40, 1], [100, 3], [160, 5], [70, 7], [130, 9], [190, 2]].forEach(([x, i]) => {
    const y = -585 + i * 26.5 + 13.25;
    box(sf, x - 5, y - 3.6, x + 5, y + 3.6, 0.5, M.wood, 0); box(sf, x - 4.6, y - 3.2, x + 4.6, y + 3.2, 3, M.wood, 0.5);
    const r1 = box(sf, x - 5.3, y - 3.9, x + 5.3, y + 0.2, 0.3, M.roof, 4.2); r1.rotation.x = 0.5; const r2 = box(sf, x - 5.3, y - 0.2, x + 5.3, y + 3.9, 0.3, M.roof, 4.2); r2.rotation.x = -0.5;
    cyl(sf, x - 12, y, 0.8, 1.6, M.steelBlue, 0, 10); cyl(sf, x + 13, y + 1, 0.6, 1.2, M.trimRed, 0, 10);
  });
  hensAt(sf, [[40, 1], [100, 3], [160, 5], [70, 7], [130, 9]].map(([x, i]) => [x, -585 + i * 26.5 + 13.25]), 80, 93);
  who(sf, 'woman', 'standing', 80, -377, 0.1, look(80, -377, 70, -386)); who(sf, 'worker', 'carrying', 64, -303, 0.1, LE);       // feeding; eggs to the gate
  tag(sf, S, SOLAR_CARD);
  label(sf, 'Solar farm · ≈690 kWp + hens', 107, -450, 15, 'major', 1);
  label(sf, 'Poultry house · egg room', 33, -303, 12, '', 2);
}

// ---------- v53 (Saad): Ultra Extended Land — the land behind as Extended Land's (cut at the red line, y −394) ----------
// South of the hub's south lane: Extended Land's rice-side smart farm (hedge, 5 high tunnels, greenhouse, packhouse on the farm road,
// cow shed + farmer's house along the south wall), its farm road carried on to a 10 ft gate onto the main road; a fence round the
// roundabout's west side (the rice side stays walled off from the people's road); south of the houses street, a green belt.
function landBehindCut(c) {
  const fw = dxGroup(c, 'ultraFarmWHere', false, FARM_W_U_CARD);                                                // v61: off with the option
  smartFarmWest(fw, FARM_W_U_CARD);
  slab(fw, [[195, UL.cut + 0.6], [212.6, UL.cut + 0.6], [212.6, -214.4], [195, -214.4]], 0.18, M.grass, -0.05);   // up to the wall along the main road
  slab(fw, [[195, -275], [212.6, -275], [212.6, -265], [195, -265]], 0.28, M.concrete);                          // the farm road → the farm gate
  segBox(fw, [195, -217.6], [212.6, -217.6], 1.2, 3.2, M.hedge, 0.2);
  const T = UL.round, FR = 35, D = UL.div, dR = Math.sqrt(FR * FR - (D - T.x) ** 2);
  const a0 = Math.atan2(dR, D - T.x), a1 = Math.atan2(-dR, D - T.x) + 2 * Math.PI, arcP = [];
  for (let k = 0; k <= 16; k++) { const a = a0 + (a1 - a0) * k / 16; arcP.push([T.x + FR * Math.cos(a), T.y + FR * Math.sin(a)]); }
  for (let k = 0; k < arcP.length - 1; k++) fenceRun(c, arcP[k], arcP[k + 1]);
  fenceRun(c, arcP[arcP.length - 1], [D, UL.cut + 0.6]);
  slab(c, [[213.8, UL.cut + 0.6], [260, UL.cut + 0.6], [260, -363], [213.8, -363]], 0.2, M.grass);              // round the roundabout's south side
  greenBelt(c, { x1: 260, y1: UL.cut, x2: 440, y2: -363 }, GREEN_BELT_U_CARD);
}


// =====================================================================================================================
// v61 (Saad): option (sidebar ▸ Back of the rice side ▸ Drying floor) — "move the constructions below drying floor to the area of cricket
// ground (adjusted to size of cricket ground, farm in case of ultra, and solar in case of super ultra) and replace that construction with
// drying floor (which will get extended till the end)". The drying floor carries on to the back wall; the hub's loop goes round all of it
// (west + east lanes run on to a new south lane on the back wall; the old south lane stays as a cross lane, with the hub gate). The east
// lane steps ≈22 ft west past the roundabout. The smart farm (Ultra) / solar farm (Super Ultra) moves to the free land behind the flour
// mill, laid out again round the silos' corner.
// one 8 ft strip of paddy spread to dry, as on the big floor (back.js dryingFloor)
function spread(g, x, y1, y2) {
  const n = Math.round((y2 - y1) / 12), d = (y2 - y1) / n;
  for (let i = 0; i < n; i++) place(g, 'paddyheap', x, y1 + (i + 0.5) * d, 0.3, { variant: 'spread', heading: i % 2 ? LS : LN, seed: 1 + i % 2, scale: [0.68, 1, d / 11.8] });
}
function dryExt(g, k) {
  const E = UL.ext[k], [s1, s2] = E.south, yC = E.cross, sm = (s1 + s2) / 2;
  const x = dxGroup(g, 'ultraDryExt_' + k, true, DRY_EXT_CARD[k]);
  const ln = new THREE.Group(); ln.name = 'ultraDryExtLanes'; x.add(ln);
  const sup = k === 'super';
  // v62 (Saad): "in super ultra, we dont need greenery left of the wall" — paved, and the east lane goes back to the wall past the roundabout
  slab(ln, [[0.6, s1], [212.6, s1], [212.6, yC], [0.6, yC]], 0.18, sup ? M.concrete : M.grass, -0.05);     // Super: paved where nothing else is; Ultra: grass
  slabR(ln, { x1: 0.6, y1: s1, x2: sup ? 212.6 : 190, y2: s2 }, 0.24, M.concrete);                         // new south lane along the back wall
  slabR(ln, { x1: 0.6, y1: s2, x2: 24, y2: yC }, 0.24, M.concrete);                                        // west lane, carried on
  slab(ln, sup ? [[188.6, yC], [212.6, yC], [212.6, -318], [190, -340.6], [190, -376], [212.6, -398.6], [212.6, s2], [188.6, s2], [188.6, -420.6], [166, -398], [166, -318.6], [188.6, -296]]   // steps west round the roundabout, back to the wall after it
             : [[188.6, yC], [212.6, yC], [212.6, -318], [190, -340.6], [190, s2], [166, s2], [166, -318.6], [188.6, -296]], 0.24, M.concrete);   // east lane, stepping west round the roundabout
  slab(ln, [[24, s2], [28, s2], [28, yC], [24, yC]], 0.26, M.grass);
  const ar = [[190, -318, 'S'], [140, sm, 'W'], [60, sm, 'W'], [12, (s2 + yC) / 2, 'N']];
  if (sup) ar.push([178, -358, 'S'], [200.6, -430, 'S'], [200.6, -510, 'S'], [12, -470, 'N'], [12, -540, 'N']); else ar.push([178, (-340.6 + s2) / 2, 'S']);
  arrows(ln, ar);
  for (let y = -360; y > s2 + 10; y -= 80) lamp(ln, y > -400 ? 164.7 : 187.3, y, 'E');
  truck(ln, 110, sm, Math.PI / 2, true, { idle: 'riceU' }); truck(ln, sup ? 200.6 : 178, sup ? -455 : -352, Math.PI, false, { idle: 'riceU' });
  label(ln, 'Cross lane (the old south lane) · short loop', 100, yC + 12.5, 2, 'road', 2);
  label(ln, 'New south lane · round the whole floor', 95, sm, 2, 'road', 2);
  tag(ln, null, HUB_EXT_CARD[k]);
  dryingFloor(x, { x1: 28, y1: s2, x2: 163.4, y2: yC }, DRY_EXT_CARD[k], 'Drying floor · carried on to the back wall');
  slab(x, [[163.4, -318.6], [186, -296], [186, yC], [163.4, yC]], 0.3, M.concrete);                          // beside the east lane's straight run
  box(x, 185, -296, 186, yC, 0.35, M.steelDark, 0, false);
  if (yC - -296 > 30) for (let xx = 166.5; xx + 8 < 185; xx += 11) spread(x, xx + 4, -292, yC - 6);
  if (sup) {                                                                                                  // v62: the floor widens to x 186 where the lane is back at the wall
    slab(x, [[163.4, -398], [186, -420.6], [186, s2], [163.4, s2]], 0.3, M.concrete);
    box(x, 185, s2, 186, -420.6, 0.35, M.steelDark, 0, false);
    for (let xx = 166.5; xx + 8 < 185; xx += 11) spread(x, xx + 4, s2 + 6, -426);
  }
}
// Super Ultra: the solar farm + hens on the free land (≈350 kWp, was ≈690 behind the hub)
function solarOnFree(c) {
  const sf = dxGroup(c, 'ultraSolarOnFree', true, SOLAR_FREE_CARD);
  const L = [[242, -224], [434, -224], [434, -108], [350, -108], [350, -10], [242, -10]];
  slab(sf, L, 0.12, M.gravel, -0.02);
  const rows = [[-213, 246, 430], [-186.5, 246, 430], [-160, 246, 430], [-133.5, 246, 430], [-92, 246, 346], [-65.5, 246, 346], [-39, 246, 346]];
  rows.forEach(([yc, x1, x2]) => {
    solarArray(sf, (x1 + x2) / 2, yc, 6.9, x2 - x1, 15.6, 0.35, 0);
    for (let xx = x1 + 2; xx <= x2 - 1; xx += 14) { box(sf, xx - .2, yc - 6.6, xx + .2, yc - 6.2, 4.4, M.steel); box(sf, xx - .2, yc + 6.2, xx + .2, yc + 6.6, 9.6, M.steel); }
  });
  for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; if (i === L.length - 1) { fenceRun(sf, a, [242, -106]); fenceRun(sf, [242, -120], b); } else fenceRun(sf, a, b); }
  slab(sf, [[238.4, -120], [242, -120], [242, -106], [238.4, -106]], 0.2, M.gravel);                          // gate onto the main road
  box(sf, 246, -24, 292, -13, 9, M.cladWhite); box(sf, 245.5, -24.5, 292.5, -12.5, 0.5, M.roof, 9); box(sf, 266, -24.2, 272, -23.9, 7, M.steelDark, 0.2);   // poultry house + egg room
  box(sf, 300, -24, 320, -14, 10, M.brick); box(sf, 299.6, -24.4, 320.4, -13.6, 0.5, M.slab, 10);           // inverter room
  box(sf, 324, -23, 334, -15, 7, M.steelDark); for (let xx = 325; xx < 334; xx += 1.5) box(sf, xx - .2, -23.6, xx + .2, -14.4, 6, M.steel);
  cyl(sf, 341, -19, 3, 6, M.tarpGreen, 0, 14);
  [[280, -199.75], [360, -173.25], [410, -146.75], [300, -78.75]].forEach(([xx, y]) => {
    box(sf, xx - 5, y - 3.6, xx + 5, y + 3.6, 0.5, M.wood, 0); box(sf, xx - 4.6, y - 3.2, xx + 4.6, y + 3.2, 3, M.wood, 0.5);
    const r1 = box(sf, xx - 5.3, y - 3.9, xx + 5.3, y + 0.2, 0.3, M.roof, 4.2); r1.rotation.x = 0.5; const r2 = box(sf, xx - 5.3, y - 0.2, xx + 5.3, y + 3.9, 0.3, M.roof, 4.2); r2.rotation.x = -0.5;
  });
  hensAt(sf, [[280, -199.75], [360, -173.25], [410, -146.75], [300, -78.75]], 56, 94);
  who(sf, 'worker', 'carrying', 296, -28, 0.1, LS); who(sf, 'woman', 'standing', 351, -172.5, 0.1, look(351, -172.5, 360, -176));
  label(sf, 'Solar farm · ≈345 kWp + hens (moved here)', 338, -166, 15, 'major', 1);
  label(sf, 'Poultry house · egg room', 269, -18, 12, '', 2);
}
// Ultra: the rice-side smart farm on the free land, laid out again round the silos' corner (same buildings)
function farmOnFree(c) {
  const fm = dxGroup(c, 'ultraFarmOnFree', true, FARM_FREE_CARD);
  slab(fm, [[240, -226], [436, -226], [436, -108], [350, -108], [350, -6], [240, -6]], 0.18, M.grass, -0.05);
  slab(fm, [[238.4, -184], [434, -184], [434, -174], [238.4, -174]], 0.28, M.concrete);                    // farm road off the main road
  ['capsicum', 'cucumber', 'strawberry', 'chilli', 'capsicum'].forEach((crop, i) => highTunnel(fm, 258 + i * 34, -224, -188, crop));
  greenhouse(fm, { x1: 244, y1: -170, x2: 344, y2: -112 }, 4, 'tomato');
  slab(fm, [[352, -174], [406, -174], [406, -172], [352, -172]], 0.3, M.concrete);
  box(fm, 352, -172, 406, -142, 14, M.cladWhite); box(fm, 351.5, -172.5, 406.5, -141.5, 0.6, M.slab, 14);   // packhouse + cold room (vans load from the road)
  shutter(fm, 366, -172, 'S', 10, 10, true); box(fm, 386, -172.25, 392, -172, 8, M.steelDark, 0.3);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), BM().packSign); ps.position.copy(P(379, -172.8, 12)); fm.add(ps);
  solarArray(fm, 379, -157, 15.6, 48, 22, 0.15, 0);
  box(fm, 412, -170, 430, -150, 10, M.brick); box(fm, 411.6, -170.4, 430.4, -149.6, 0.5, M.slab, 10);      // control room
  box(fm, 412, -147, 419, -140, 5, M.steelBlue); [[421.5, -144], [424.2, -144], [426.9, -144]].forEach(([xx, y], k) => cyl(fm, xx, y, 1.1, 4, [M.whitePaint, M.tarpGreen, M.steelBlue][k], 0, 12));
  basin(fm, 420, -124, 11, 6, M.concrete, M.water, 0, 36);
  cyl(fm, 434, -152, 0.25, 18, M.steel, 0, 8); box(fm, 431, -152.2, 437, -151.8, 0.2, M.steel, 16);       // weather mast
  for (let k = 0; k < 3; k++) { box(fm, 318 + k * 7.5, -100, 325 + k * 7.5, -73, 2.5, M.wood, 0.2); box(fm, 318.4 + k * 7.5, -99.6, 323.6 + k * 7.5, -73.4, 0.4, M.bedSoil, 2.4); }
  const cw = new THREE.Group(); cw.position.set(-124, 0, -448); fm.add(cw); cowShed(cw);                    // 368–437 × −548..−506 → 244–313 × −100..−58
  const fh = new THREE.Group(); fh.position.set(-94, 0, -452); fm.add(fh); farmerHome(fh);                 // 390–437 × −502..−466 → 296–343 × −50..−14
  slab(fm, [[344.5, -174], [350, -174], [350, -14], [344.5, -14]], 0.24, M.gravel);                        // path from the road to the shed + house
  who(fm, 'man', 'walking', 300, -179, 0.28, LE, { walk: { a: [250, -179], b: [350, -179], speed: 4 } }); who(fm, 'worker', 'carrying', 366, -175.5, 0.28, look(366, -175.5, 372, -179), { idle: 'farm' });
  place(fm, 'rickshaw', 379, -179, 0.28, { variant: 'loaded', heading: LW });                               // vegetables to the market
  label(fm, 'Smart farm · moved to the free land', 300, -150, 28, 'major', 1);
  label(fm, 'High tunnels · 5', 326, -206, 16, '', 2);
  label(fm, 'Packhouse + cold room', 379, -157, 22, '', 2);
}

// ---------- flour side: flour road + gate + weighbridges, yard with 2 × 2 silos, intake pit, truck bays, north apron ----------
function flourSide(u) {
  const fs = new THREE.Group(); fs.name = 'ultraFlour'; u.add(fs);
  const RD = UL.flourRoad, [ga, gb] = UL.flourGate;
  const rd = new THREE.Group(); rd.name = 'ultraFlourRoad'; fs.add(rd);
  slab(rd, upTo(RD.x1, RD.x2, RD.y1), 0.25, M.road);
  dashY(rd, 422, RD.y1, 588);
  arrows(rd, [[431, 560, 'S'], [431, 420, 'S'], [431, 190, 'S'], [413, 190, 'N'], [413, 420, 'N'], [413, 560, 'N']]);
  scale(rd, UL.fScaleIn); scale(rd, UL.fScaleOut);
  // median island with the guard booth just inside the gate; booms on both lanes
  box(rd, 419.5, 596, 424.5, 632, 0.6, M.stone); box(rd, 420, 606, 424, 614, 8, M.house, 0.6); box(rd, 419.7, 605.7, 424.3, 614.3, 0.4, M.slab, 8.6);
  boom(rd, 424.8, 438.6, 628); boom(rd, 419.2, 404.6, 600);
  frontGate(rd, ga - 1.8, gb + 1.8, 17, UM().flour, 30);
  apron(rd, ga - 2, gb + 1, 10);
  // gate house by the scales: weighbridge cabin (window onto the out-scale) + wheat QC lab; probe over the in-scale
  const G = UL.gateHouse;
  box(rd, G.x1, G.y1, G.x2, G.y2, 11, M.lab, 0.22); box(rd, G.x1 - .4, G.y1 - .4, G.x2 + .4, G.y2 + .4, 0.6, M.trimRed, 11.2);
  box(rd, G.x2, 191, G.x2 + .2, 211, 4.5, M.glass, 3.5); box(rd, G.x1 - .2, 198, G.x1, 204, 7, M.wood, 0.22);
  box(rd, G.x1 - .25, 206, G.x1 - .05, 214, 4, M.glass, 3.5);                                           // lab window (west)
  cyl(rd, 422, 256, 0.6, 16, M.steelBlue, 0, 10); strut(rd, [422, 256, 15.4], [430.7, 234, 15.4], 0.6, M.steelBlue); strut(rd, [430.7, 234, 15], [430.7, 234, 13.4], 0.25, M.steel);
  truck(rd, 430.8, 220, LS, true, { z: 0.47, idle: 'wheatU' }); truck(rd, 413.2, 218, LN, true, { z: 0.47, idle: 'wheatU' });
  [360, 400, 440, 480].forEach((y, i) => truck(rd, 430.8, y, Math.PI, i % 2 === 0, { idle: 'wheatU' }));
  who(rd, 'worker', 'standing', 422, 224, 0.25, LE); who(rd, 'guard', 'standing', 422, 618, 0.6, LN);                               // weigh man between the scales, gate guard on the island
  decal(rd, 431, 640, 8, 28, 'tracks', 0, 0.25); decal(rd, 413, 620, 8, 28, 'tracks', 0, 0.25); decal(rd, 431, 268, 8, 26, 'tracks', 0, 0.25); decal(rd, 431, 386, 6, 9, 'oil', 0, 0.25); decal(rd, 424, 168, 8, 26, 'tracks', -1.2, 0.25);
  tag(rd, null, FLOUR_ROAD_CARD);
  label(rd, 'Flour gate · wheat in, flour out', 421, F(421) - 2, 23, 'major', 1);
  label(rd, 'Flour road · 36 ft · ≈8 trucks queue inside', 422, 470, 2, 'road', 2);
  label(rd, 'Weighbridges · in + out', 422, 236, 3, '', 2);
  label(rd, 'Gate house · weighbridge cabin + wheat QC lab', 391, 201, 16, '', 1);
  // apron along the mill's north doors + the yard (v54: shorter — entry lane with the wheat pit, 5 truck bays, truckers' rest)
  const yd = new THREE.Group(); yd.name = 'ultraFlourYard'; fs.add(yd);
  slabR(yd, UL.apron, 0.24, M.concrete); slabR(yd, UL.flourYard, 0.22, M.concrete);
  box(yd, 278, 134, 278.4, 210, 0.05, M.whitePaint, 0.22, false);
  [150.4, 181.6].forEach(y => box(yd, 316, y - .2, 403, y + .2, 0.05, M.whitePaint, 0.22, false));          // entry lane from the flour road
  arrows(yd, [[396, 166, 'W'], [325, 166, 'W'], [297, 160, 'S'], [297, 140, 'S'], [300, 121, 'E'], [370, 121, 'E']], 0.24);
  for (let i = 0; i <= 4; i++) { const y = UL.bays.y1 + i * 15; box(yd, 240.2, y - .25, 278, y + .25, 0.05, M.whitePaint, 0.22, false); }
  box(yd, 241, UL.bays.y1, 241.7, UL.bays.y2, 0.6, M.yellow, 0.22);
  [0, 2].forEach((i, k) => truck(yd, 259, UL.bays.y1 + 7.5 + i * 15, -Math.PI / 2, k % 2 === 0));
  truck(yd, 384, 166, Math.PI / 2, true, { idle: 'wheatU' }); truck(yd, 362, 116, -Math.PI / 2, false, { idle: 'wheatU' });
  who(yd, 'man', 'walking', 306, 179, 0.22, look(306, 179, 322, 188));                                     // a driver on his way to the tea
  who(yd, 'worker', 'carrying', 311.6, 104.6, 0.24, LE, { idle: 'flourU' }); place(yd, 'sacks', 303.5, 102.6, 0.24, { variant: 'flour pallet stack', idle: 'flourU' });      // flour bags to the truck at the docks
  decal(yd, 330, 103, 34, 9, 'dust', 0, 0.24); decal(yd, 262, 158, 7, 10, 'oil', LW, 0.22); decal(yd, 262, 188, 7, 10, 'oil', LW, 0.22); decal(yd, 344, 179, 13, 6, 'paddy', 0, 0.22); decal(yd, 300, 130, 8, 26, 'tracks', 0.3, 0.22);
  [[280, 133], [380, 133]].forEach(([x, y]) => lamp(yd, x, y, 'S'));
  slab(yd, [[254, 210.6], [264, 210.6], [264, 220], [254, 220]], 0.27, M.paver);                       // landing inside the gate to the head office walk
  // truckers' rest: open shed with charpais + a chai counter, washroom block
  const tr = new THREE.Group(); tr.name = 'ultraTruckersRest'; yd.add(tr);
  slab(tr, [[316, 185], [354, 185], [354, 219.4], [316, 219.4]], 0.3, M.slab);
  [[318, 187], [352, 187], [318, 206], [352, 206]].forEach(([x, y]) => box(tr, x - .3, y - .3, x + .3, y + .3, 10, M.steel, 0.3));
  box(tr, 316.5, 185.5, 353.5, 207, 0.4, M.roof, 10.3);
  [[324, 192], [331, 192], [346, 192], [324, 201], [346, 201]].forEach(([x, y], i) => bed(tr, x, y, 0.3, i));
  box(tr, 331, 198, 339, 202, 3.4, M.wood, 0.3);
  box(tr, 318, 208, 352, 219, 9, M.plaster, 0.3); box(tr, 317.6, 207.6, 352.4, 219.4, 0.5, M.slab, 9.3);
  [322, 326, 343.5, 348].forEach(x => box(tr, x - 1.3, 207.85, x + 1.3, 208, 6.6, M.wood, 0.3));            // washroom doors
  cyl(tr, 333, 200, 0.55, 0.8, M.stainless, 3.7, 10); cyl(tr, 335, 200.4, 0.35, 0.6, M.stainless, 3.7, 10); cyl(tr, 340.4, 200.4, 0.6, 2.2, M.trimRed, 0.3, 10);   // tea pots, gas bottle
  who(tr, 'man', 'sitting', 324.9, 191, 0.3, LE); who(tr, 'man', 'sitting', 330.1, 192.6, 0.3, LW); who(tr, 'man', 'talking', 337, 196.2, 0.3, LN); who(tr, 'worker', 'standing', 335.6, 204.4, 0.3, LS);   // two drivers over tea, one ordering, the tea man
  tag(tr, null, TRUCKERS_CARD);
  label(tr, 'Truckers’ rest · chai · washrooms', 335, 198, 13, '', 2);
  slab(yd, [[238, 99], [239.6, 99], [239.6, 148], [238, 148]], 0.25, M.concrete);
  tag(yd, { x1: 239.6, y1: 99, x2: 404, y2: 220 }, FLOUR_YARD_CARD);
  // v50 (Saad): 4 car bays for the flour mill in the apron's dead-end corner in front of the office annex, entered from the main road;
  // bollards on the yard sides keep cars and trucks apart
  const fp = new THREE.Group(); fp.name = 'ultraFlourParking'; fs.add(fp);
  slab(fp, [[239.6, 101], [278, 101], [278, 148], [239.6, 148]], 0.27, M.road);
  slab(fp, [[239.6, 99.1], [278, 99.1], [278, 101], [239.6, 101]], 0.36, M.slab);                           // walkway along the annex
  [241, 250, 259, 268, 277].forEach(x => box(fp, x - .15, 101, x + .15, 119, 0.05, M.whitePaint, 0.28, false));
  [245.5, 254.5, 263.5, 272.5].forEach(x => box(fp, x - 2.5, 102.6, x + 2.5, 103.4, 0.4, M.yellow, 0.28));
  [[0x1f2a44, 245.5], [0xd8d4cc, 263.5]].forEach(([col, x]) => car(fp, x, 111, LS, col));
  const bf = (x, y) => { cyl(fp, x, y, 0.45, 3, M.steelDark, 0.27, 10); cyl(fp, x, y, 0.47, 0.4, M.yellow, 2.5, 10); };
  for (let y = 102; y <= 147; y += 5) bf(279, y);                                                            // ↔ the apron (trucks)
  for (let x = 243; x <= 275; x += 6) bf(x, 148.6);                                                         // ↔ the first truck bay
  box(fp, 240, 133, 246, 133.3, 0.05, M.whitePaint, 0.28, false); box(fp, 240, 124, 246, 124.3, 0.05, M.whitePaint, 0.28, false);   // entry / exit marks
  tag(fp, { x1: 239.6, y1: 99, x2: 278, y2: 148 }, FLOUR_PARK_CARD);
  label(fp, 'Flour office parking · 4 (from the main road)', 259, 128, 4, 'road', 2);
  label(yd, 'Truck bays · 4 (waiting for the docks)', 259, 180, 15, '', 2);
  label(yd, 'Flour despatch docks (north doors)', 330, 104, 18, '', 1);
  label(yd, 'Gate to the head office walk', 259, 215, 9, '', 2);
  // v54 (Saad): wheat intake in the yard (pit on the entry lane, pre-cleaner, 98 ft elevator), a covered belt at 66–96 ft over the
  // mill to the silos behind it
  const wi = new THREE.Group(); wi.name = 'ultraWheatIntake'; fs.add(wi);
  boxR(wi, UL.pit, 0.3, M.steelDark, 0, false);
  for (let x = UL.pit.x1 + 1; x < UL.pit.x2; x += 1.5) box(wi, x - .1, UL.pit.y1 + .5, x + .1, UL.pit.y2 - .5, 0.32, M.steel, 0, false);
  [[336, 156], [356, 156], [336, 176], [356, 176]].forEach(([x, y]) => box(wi, x - .35, y - .35, x + .35, y + .35, 18, M.steel));
  box(wi, 335, 155, 357, 177, 0.4, M.roof, 18.2);
  elevator(wi, 360, 189, 98, { platform: 2.5 });
  box(wi, 364, 185, 374, 194, 7, M.machineBlue);                                                        // pre-cleaner
  strut(wi, [350, 174, 1.5], [359, 188, 3], 1.2, M.steelGreen);                                         // screw from the pit
  const A = [360, 189, 96], Bz = [395, -14, 66], at3 = (y) => { const t = (A[1] - y) / (A[1] - Bz[1]); return [A[0] + (Bz[0] - A[0]) * t, y, A[2] + (Bz[2] - A[2]) * t]; };
  strut(wi, A, Bz, 3, M.steelGreen);
  [[142, 0], [64, 66]].forEach(([y, z0]) => { const [x, , z] = at3(y); box(wi, x - 1, y - 1, x + 1, y + 1, z - z0 - 1.5, M.steelGreen, z0); box(wi, x - 2, y - 2, x + 2, y + 2, 0.6, M.steelDark, z0); });
  tag(wi, null, SILO_CARD);
  label(wi, 'Wheat intake · belt to the silos behind the mill', 346, 166, 22, '', 2);
}

// ---------- v54 (Saad): wheat silos 2 × 2 behind the flour mill (free land's north-east corner), bridge into the mill's south face ----------
function silosBehind(u) {
  const sg = new THREE.Group(); sg.name = 'ultraSilos'; u.add(sg);
  slab(sg, [[352, -106], [436, -106], [436, -18], [352, -18]], 0.3, M.concrete);
  slab(sg, [[386, -18], [404, -18], [404, -6], [386, -6]], 0.3, M.concrete);
  // the catalogue silo at 36 ft across and 56.6 ft to its cap, just under the gallery; doors, fans and ladders turned to the open corners of the pad
  UL.silos.forEach(([x, y], i) => { place(sg, 'silo', x, y, 0.3, { variant: 'flat bottom', scale: [1.09, 1.25, 1.09], heading: [0.45, -0.3, 2.02, LS + 0.27][i] }); box(sg, x - .6, y - .6, x + .6, y + .6, 1.2, M.steelDark, 56.2); });
  box(sg, 393.7, -104, 396.3, -14, 2.6, M.steelGreen, 57); railRect(sg, 393.7, -104, 396.3, -14, 59.6, M.railGreen, 'EW');
  [-42, -84].forEach(y => box(sg, 374, y - 1.3, 416, y + 1.3, 2.6, M.steelGreen, 57));
  elevator(sg, 395, -12, 68, { platform: 2.5 });
  strut(sg, [395, -10, 60], [395, 30, 56], 2.6, M.steelGreen);                                        // bridge over the bran store into the mill
  [[352, -18], [352, -106], [436, -106], [436, -18]].forEach((p, k, a) => { const q = a[(k + 1) % 4]; if (k === 0) { fenceRun(sg, p, [352, -56]); fenceRun(sg, [352, -68], q); } else fenceRun(sg, p, q); });
  who(sg, 'worker', 'standing', 384, -24, 0.3, LS); decal(sg, 396, -20, 11, 7, 'paddy', 0.2, 0.3);          // the silo man; wheat comes by the belt, so no truck here
  tag(sg, { x1: 352, y1: -106, x2: 436, y2: -18 }, SILO_CARD);
  label(sg, 'Wheat silos · 2 × 2 · ≈3,700–4,000 t (behind the mill)', 395, -63, 68, 'major', 1);
}

// ---------- head office + family apartment (Extended Land's building, same size), v54: south of the front drive, facing it ----------
// The entrances are on the front drive (Saad): a drop-off lay-by under the porte-cochère (in at its west mouth, out through the
// parking aisle) and the parking aisle itself; people from the flour yard use the walk's gate in the yard wall.
function headOffice(u) {
  const c = new THREE.Group(); c.name = 'ultraHq'; u.add(c);
  const Q = UL.hq;
  slabR(c, Q, 0.3, M.grass);
  // drop-off lane under the porte-cochère (x 312–338 × y 374–392), its mouth onto the front drive, the parking aisle
  slab(c, [[294, 374], [358, 374], [358, 393], [294, 393]], 0.34, M.stone);
  slab(c, [[294, 393], [308, 393], [308, 400], [294, 400]], 0.34, M.stone);
  slab(c, [[358, 240], [382, 240], [382, 400], [358, 400]], 0.34, M.asphalt);                           // parking aisle (24 ft), open to the drive
  arrows(c, [[301, 396, 'S'], [318, 383, 'E'], [345, 383, 'E'], [370, 390, 'N']], 0.36);
  // planted strip between the lay-by and the drive: monument sign, three flags, flowers
  slab(c, [[308, 393], [358, 393], [358, 399.6], [308, 399.6]], 0.4, M.grass);
  box(c, 310, 394.6, 356, 399.2, 0.3, M.bedSoil, 0.4, false);
  roses(c, [...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [323 + i * 3, 398.3, 0.5]), [350.5, 397, 0.7], [354, 396.4, 0.7], [313.8, 397.6, 0.5], [317.2, 397.6, 0.5]], 0.6);
  box(c, 322, 395.6, 348, 397.2, 7, M.stoneDark, 0.4);
  const ms = new THREE.Mesh(new THREE.PlaneGeometry(13, 6), M.hqSign); ms.position.copy(P(335, 397.4, 4)); ms.rotation.y = Math.PI; ms.userData.keep = true; c.add(ms);
  [[309.6, 396], [315.4, 396], [321.2, 396]].forEach(([x, y], i) => { cyl(c, x, y, 0.18, 26, M.fin, 0.4, 8); flag(c, x, y, 22.8, 3.2, [[0, 4.8, [M.tarpGreen, M.whitePaint, M.trimRed][i]]]); });
  [[294, 400.6], [308, 400.6], [358, 400.6], [382, 400.6]].forEach(([x, y]) => { box(c, x - 1.1, y - 1.1, x + 1.1, y + 1.1, 7, M.stoneDark); box(c, x - 1.4, y - 1.4, x + 1.4, y + 1.4, 0.5, M.darkMetal, 7); });
  car(c, 325, 383.5, LE, 0x111418, { z: 0.34, idle: 'visitorU' });
  // hedges: along the main road and along the drive west of the lay-by (gap at the walk)
  box(c, Q.x1, Q.y1 + 0.6, Q.x1 + 1.3, 399, 2.6, M.hedge, 0.3);
  [[Q.x1 + 1.3, 256], [262, 293]].forEach(([a, b]) => box(c, a, 397.8, b, 399.2, 2.6, M.hedge, 0.3));
  // v56 (Saad): a tree line + hedge along the yard wall screens the mill from the offices (open only at the walk's gate)
  [[Q.x1 + 1.5, 253.6], [264.4, 401]].forEach(([a, b]) => box(c, a, Q.y1 + 1.4, b, Q.y1 + 3.6, 3.2, M.hedge, 0.3));
  const tl = []; for (let x = Q.x1 + 6; x < 401; x += 13) if (x < 251 || x > 267) tl.push([x, Q.y1 + 7, 0.72, 1]);
  for (let x = Q.x1 + 12; x < 398; x += 26) if (x < 249 || x > 269) tl.push([x, Q.y1 + 14, 0.45, 0]);        // fewer and taller than before: a screen, not a row of twigs
  trees(c, tl, 57);
  // west lawn: walk from the flour yard's gate to the drive, reflecting pool along the building, pergola, benches; service yard
  slab(c, [[256, Q.y1], [262, Q.y1], [262, 400], [256, 400]], 0.36, M.slab);
  trough(c, 276, 250, 284, 356, 0.95, M.stoneDark, M.water, 0, 1); box(c, 284, 244, 286, 362, 0.6, M.wood);
  [[246, 300], [264, 300], [246, 322], [264, 322]].forEach(([x, y]) => box(c, x - .3, y - .3, x + .3, y + .3, 9, M.wood, 0.3));
  box(c, 244, 298, 266, 324, 0.5, M.wood, 9.3); for (let y = 299; y < 324; y += 2) box(c, 244, y - .15, 266, y + .15, 0.4, M.wood, 9.8);
  [[266, 340, LE], [266, 370, LE], [251, 370, LE]].forEach(q => bench(c, ...q));
  [[268, 280, 272, 294], [268, 328, 272, 336]].forEach(([a, b, cc, d]) => { box(c, a, b, cc, d, 0.3, M.bedSoil, 0.3, false); roses(c, [2, 5.4, 8.8, 12.2].filter(q => b + q < d).map(q => [270, b + q, 0.8]), 0.5); });
  slab(c, [[242, 240], [254, 240], [254, 262], [242, 262]], 0.34, M.concrete);                            // service yard (generator, chillers)
  box(c, 243, 241, 253, 249, 7, M.steelDark); box(c, 243, 251, 253, 256, 6, M.whitePaint); box(c, 243, 257, 253, 261.5, 6, M.whitePaint);
  trees(c, [[248, 280, 0.42, 0], [248, 388, 0.4, 0], [272, 390, 0.36, 0], [290, 246, 0.36, 0]], 29);
  // parking: 16 bays under a shed (VIP + EV nearest the door), the apartment's own door opens onto the aisle
  slab(c, [[382, 242], [402, 242], [402, 394], [382, 394]], 0.34, M.concrete);
  for (let i = 0; i <= 16; i++) { const y = 242 + i * 9.5; box(c, 382, y - .2, 402, y + .2, 0.05, M.whitePaint, 0.34, false); }
  for (let i = 11; i < 16; i++) { const y = 242 + i * 9.5; box(c, 400.8, y + 4.2, 401.8, y + 5.6, 4.5, M.machineGreen, 0.34); }
  const col = [0x111418, 0xffffff, 0x2b2f36, 0x9aa3a8, 0x1f2a44, 0xd8d4cc, 0x7a1f1f, 0x111418];
  [1, 2, 4, 7, 9, 12, 13, 15].forEach((i, k) => car(c, 392, 242 + i * 9.5 + 4.75, LE, col[k], { z: 0.34 }));
  const sh = new THREE.Group(); sh.name = 'ultraParkingShed'; c.add(sh);
  for (let y = 242; y <= 394; y += 19) { cyl(sh, 401.5, y, 0.35, 10, M.fin, 0.34, 10); strut(sh, [401.5, y, 9.9], [383, y, 9.2], 0.45, M.whitePaint); }
  box(sh, 380.5, 240, 402.2, 396, 0.35, darkSheet(), 10.4); box(sh, 380.2, 240, 380.8, 396, 1.1, M.whitePaint, 9.7); box(sh, 401.9, 240, 402.5, 396, 1.1, M.whitePaint, 9.7);   // Extended Land's shed: dark metal roof, white edges
  who(c, 'guard', 'standing', 309.5, 389, 0.34, LN); who(c, 'man', 'walking', 327, 377.6, 0.34, LS, { idle: 'visitorU' });                                 // doorman; a visitor just out of his car
  who(c, 'worker', 'shovelling', 265.6, 287, 0.3, LE); who(c, 'man', 'sitting', 266.87, 341, 0.3, LE);                                // gardener at the roses; a man resting by the pool
  who(c, 'woman', 'walking', 259, 350, 0.36, LN, { walk: { a: [259, 350], b: [259, 262], speed: 4 } }); who(c, 'man', 'walking', 379, 310, 0.34, LN);
  // the building: Extended Land's, unchanged, turned 90° so the glass lantern + porte-cochère face the front drive (y 240–366)
  const hw = new THREE.Group(); hw.name = 'ultraHqTurned'; hw.position.set(108, 0, -666); hw.rotation.y = -Math.PI / 2; c.add(hw);
  const bd = hqBuilding(hw); bd.userData.info = HQ_CARD;
  tag(c, { x1: Q.x1, y1: Q.y1, x2: Q.x2, y2: Q.y2 }, HQ_GROUNDS_CARD);
  label(c, 'Drop-off · porte-cochère', 326, 383, 17, '', 2);
  label(c, 'Parking shed · 16 bays', 392, 320, 13, '', 2);
}

// ---------- behind the flour mill: land kept free, staff flats (30 ft east), 5 houses + corner garden + guard post on the houses street ----------
function backEast(u) {
  const be = new THREE.Group(); be.name = 'ultraBackEast'; u.add(be);
  const fr = new THREE.Group(); fr.name = 'ultraFree'; fr.userData.dx = 'off'; be.add(fr);                          // v61: off with the option
  const FR = UL.free, cx = 296, cy = -150;                                                // v54: pitch moved west — the silos take the north-east corner
  slab(fr, rectPts(FR), 0.18, M.grass, -0.05);
  slab(fr, [[cx - 5, cy - 33], [cx + 5, cy - 33], [cx + 5, cy + 33], [cx - 5, cy + 33]], 0.22, M.straw, -0.02);
  [cy - 29, cy + 29].forEach(y => box(fr, cx - 6, y - .15, cx + 6, y + .15, 0.05, M.whitePaint, 0.2, false));
  [cy - 33, cy + 33].forEach(y => [-0.7, 0, 0.7].forEach(d => cyl(fr, cx + d, y, 0.08, 2.4, M.wood, 0.2, 6)));
  for (let k = 0; k < 56; k++) { const a = k / 56 * Math.PI * 2; box(fr, cx + 52 * Math.cos(a) - .5, cy + 52 * Math.sin(a) - .5, cx + 52 * Math.cos(a) + .5, cy + 52 * Math.sin(a) + .5, 0.25, M.whitePaint, 0.13, false); }
  const tl = []; for (let x = 248; x < 434; x += 26) { if (x < 340) tl.push([x, -14, 0.5, 0]); tl.push([Math.min(x + 9, 430), -218, 0.45, 0]); } tl.push([430, -150, 0.45, 0], [380, -130, 0.45, 0]);
  trees(fr, tl, 81);
  [[300, -20, LS], [300, -210, LN], [380, -210, LN]].forEach(q => bench(fr, ...q, 0.13));
  // evening cricket: batsman, bowler running in, keeper, umpire, one in the covers; a man watching
  who(fr, 'man', 'standing', cx + 1.4, cy + 27.5, 0.2, LS, { seed: 2 }); strut(fr, [cx + 0.5, cy + 26.6, 0.25], [cx + 0.9, cy + 27, 2.8], 0.32, M.wood);
  who(fr, 'man', 'walking', cx + 2.6, cy - 40, 0.15, LN, { seed: 1 }); who(fr, 'man', 'standing', cx, cy + 41, 0.15, LS, { seed: 3 }); who(fr, 'man', 'standing', cx - 1.8, cy - 35, 0.15, LN, { seed: 1 }); who(fr, 'man', 'standing', cx + 32, cy + 12, 0.15, look(32, 12, 0, 27), { seed: 2 });
  who(fr, 'man', 'sitting', 301, -20.87, 0.13, LS);
  freeZone(fr, { x1: FR.x1 + 2, y1: FR.y1 + 2, x2: 348, y2: FR.y2 - 2 }, 'Kept free · flour expansion, more drying or a sports ground');
  tag(fr, FR, FREE_CARD);
  // staff flats + courtyard (between the wall behind the free land and the houses' back wall)
  const fl = new THREE.Group(); fl.name = 'ultraFlatsCourt'; be.add(fl);
  slab(fl, [[238.4, -276.5], [439.4, -276.5], [439.4, -231], [238.4, -231]], 0.24, M.slab);
  wall(fl, [238.4, -230.5], [439.4, -230.5]);
  segBox(fl, [238.4, -231], [238.4, -250], 0.9, 6, M.brick); segBox(fl, [238.4, -262], [238.4, -276.5], 0.9, 6, M.brick);
  [-250, -262].forEach(y => box(fl, 237.6, y - 0.9, 239.2, y + 0.9, 8, M.brick));
  segBox(fl, [238.4, -276.8], [439.4, -276.8], 0.9, 7, M.brick); segBox(fl, [238.4, -276.8], [439.4, -276.8], 1.3, 0.5, M.plaster, 7);
  trees(fl, [[432, -240, 0.42, 0], [432, -268, 0.4, 0], [248, -270, 0.34, 0]], 53);
  flatsBlock(fl, 30, 'ultraFlats', 424, FLATS_CARD);
  // 5 houses + the guard post at the houses + farms gate; v48 (Saad): the house by the roundabout → corner garden, as in the other lands
  const hg = new THREE.Group(); hg.name = 'ultraHouses'; be.add(hg);
  for (let i = 1; i < 6; i++) { const x0 = 238 + i * 27.5; segBox(hg, [x0, -329], [x0, -277.1], 0.75, 6, M.brick); houseUnit(hg, x0, i); }
  guardPost(hg, 403);
  who(hg, 'woman', 'walking', 285, -331.3, 0.5, LE, { walk: { a: [272, -331.3], b: [296, -331.3], speed: 4 } }); who(hg, 'man', 'walking', 362, -331, 0.5, LW);
  tag(hg, { x1: 265.5, y1: -329, x2: 403, y2: -277 }, HOUSES_CARD);
  label(hg, 'Houses · 5 (on the houses street)', 334, -302, 36, 'major', 1);
  cornerGarden(be, 18);
}

// =====================================================================================================================
// cards
const LAND_CARD = {
  name: 'Super Ultra Extended Land · Option A (three gates)', status: 'review', size: '440 ft wide · ≈1,140–1,260 ft from the highway to the back wall', area: '≈526,500 sq ft ≈ 12.1 acres (≈97 kanal) in all · ≈342,000 sq ft ≈ 7.85 acres of it to buy', round: 43,
  notes: 'v54 (Saad): the front between the rice gate yard and the flour road is the highway block — empty or one of seven designs made for it (v55: pump, trade centre, karahi house and their combinations, each with a mosque; v57: redrawn from Saad’s Gemini layouts), chosen under Front zone ▸ Highway block (its build cost is on the design’s own card); the main gate, the 8 shops, the mosque and the drivers’ rest area went with it. Cars come in by a car gate beside the rice gate (or the flour gate) and use a 24 ft front drive along the block’s back to the main road, the head office (moved south, facing the drive) and the flour road. The silos stand behind the flour mill, filled by a belt from an intake pit in the flour yard, which now holds 4 truck bays (v56), a truckers’ rest and the gate house with the wheat QC lab. v53 (Saad): renamed Super Ultra Extended Land — “Ultra Extended Land” is now the same layout on Extended Land’s land behind. v43 (Saad): Option A of the 2D study, chosen, with the main gate moved east so the main road runs straight from the highway to the houses street, the silos set 2 × 2 so they stay clear of it, the head office the same size as in Extended Land and every road at least 24 ft. The land: today’s compound, the fields east of the main road up to the highway (the front piece, ≈74,400 sq ft) and all the land behind (as Super Extended Land, ≈267,500 sq ft). Fixed: the flour mill, the paddy store and the saila plant; everything else is laid out again. Three highway gates, split by product: rice (west), people (middle), flour (east). Rice: gate yard with waiting lanes and two weighbridges → the 24 ft rice spine past the paddy store, the paddy godown, the saila and the boiler → the rice hub behind the hall (the drying floor on a one-way loop); rice trucks load at the hall’s east and north docks. v45 (Saad): as in Extended and Super Extended Land, the paddy godown (one; v57: ≈2,100 t, with 24 ft truck lanes round it) stands where the drying yard was and all the drying is on the hub’s floor behind (≈37,900 sq ft, the old godown’s strip too), which keeps the front clean; and the roundabout (chowk) at the end of the main road by the houses street (v48: centred on the main road, as in the other lands), with the wall along the main road opened round it. v48: the house by the roundabout is a corner garden (5 houses). Flour: a 36 ft road down the east edge with two weighbridges → the yard with the 2 × 2 silos, intake pit and waiting bays → the north apron → out. People: the main road to the head office on the highway, the mosque, the rice office, the staff flats, 5 houses (v48) and the farms; no truck uses it and a 9 ft wall keeps the rice side apart. Also: 8 shops on the highway with their own forecourt, a solar farm (≈690 kWp since v48) with hens behind the rice hub, the smart farms south of the houses street (as Super Extended Land), and ≈43,000 sq ft behind the flour mill kept free.',
  finance: {
    rows: [
      ['Land to buy (FBR 2024 residential rate, Rs 634–846 per sq ft)', 'Rs 21.7–28.9 cr for ≈342,000 sq ft · the front piece is on the highway and may be valued higher (commercial); get local quotes'],
      ['Build cost (all of it, over several years)', '≈ Rs 51.3–77.8 cr (v57), plus the land and whatever stands in the highway block'],
      ['v61 option: drying floor to the back wall, solar farm (≈345 kWp) on the free land', '≈ Rs 50.9–78.1 cr in all (floor + lanes + wall Rs 2.1–3.6 cr, the solar farm Rs 2.4–3.2 cr less) · ≈82,000 sq ft of drying, half the solar (v62)'],
      ['— roads + truck yards ≈128,000 sq ft of new concrete @ Rs 300–550 (v54: + the front drive and car lane; v57: the godown’s apron squared off)', 'Rs 3.8–7 cr'],
      ['— walls ≈4,600 ft new @ Rs 6,000–9,000 per ft (boundary, the walls along the main road + the front drive, flour yard, head office, highway block)', 'Rs 2.75–4.15 cr'],
      ['— car gate + car lane beside the rice gate, front drive (v54; paving in roads)', 'Rs 0.12–0.25 cr'],
      ['— rice gate yard: gate, 2 weighbridges (one moved, one new), cabin island, waiting lanes, paddy purchase office', 'Rs 1.0–1.6 cr'],
      ['— flour gate + road: 2 new weighbridges, gate house + wheat QC lab, guard booth', 'Rs 1.2–2.0 cr'],
      ['— highway block (v54)', 'empty: nothing to build · otherwise the chosen option’s card'],
      ['— paddy godown ≈2,100 t where the drying yard was, with its belt to the paddy store (v45; v57: 104 × 163 ft, 24 ft truck lanes round it)', 'Rs 3.8–5.55 cr'],
      ['— drying floor 158 × 240 ft (all the drying, v45) + tipping pit + belt to the saila', 'Rs 1.3–2.4 cr'],
      ['— roundabout (chowk) at the end of the main road (v45)', 'Rs 0.12–0.25 cr'],
      ['— wheat silos 2 × 2 behind the mill + intake pit + ≈220 ft belt over the mill + bridge (v54)', 'Rs 5.3–8.6 cr'],
      ['— head office + family apartment (Extended Land’s building)', 'Rs 17–25 cr'],
      ['— head office grounds (drop-off lay-by, parking shed, lawns, tree line; v54–v56)', 'Rs 0.65–1.1 cr'],
      ['— truckers’ rest in the flour yard (v54)', 'Rs 0.08–0.15 cr'],
      ['— staff flats + courtyard', 'Rs 3.6–4.65 cr'],
      ['— 5 houses + corner garden + guard post (v48)', 'Rs 3.7–5.15 cr'],
      ['— solar farm ≈690 kWp + hens', 'Rs 4.95–6.5 cr'],
      ['— smart farms + farmer’s house + cow shed (as Super Extended Land)', 'Rs 1.85–3.2 cr'],
      ['— land kept free (grass, pitch, trees)', 'Rs 0.05–0.1 cr'],
      ['— office car parks: rice 4 bays + flour 4 bays (v50)', 'Rs 0.07–0.13 cr'],
      ['Compared with Ultra Extended Land (v53)', '≈ 2.2 acres more land behind (≈ Rs 6–8 cr at the residential rate) and ≈ Rs 6–8.5 cr more to build: the solar farm + hens, a drying floor ≈11,800 sq ft bigger, the smart farms south of the houses street instead of on the rice side'],
      ['Compared with Super Extended Land', '≈ 1.7 acres more land (the front piece) and ≈ Rs 4.8–8.2 cr more to build; a paddy godown ≈700 t smaller (v57: 24 ft truck lanes round it); 3 highway gates instead of 1 (+ the back gate), 4 weighbridges, no truck on the people’s road, shops on the highway, ≈60 kWp more solar, one house fewer'],
      ['Returns that can be counted', 'solar ≈ Rs 2.4–3.3 cr/yr if the mills use the power by day · smart farms ≈ Rs 0.25–0.55 cr/yr · eggs · storage lets you buy at harvest prices · the highway block’s option (see its card)'],
    ],
    note: NOTE + ' The rice mill hall and the rice office are the plan’s, only moved (10.6 ft and ≈38 ft east), so no extra cost is counted for them. Phase it: land + walls + the three gates first, then the drying floor + godown before a paddy season, the silos, the head office.',
  },
};
const WALLS_CARD = {
  name: 'Walls · Ultra + Super Ultra Extended Land', status: 'infra', size: '≈4,200 ft new 9 ft brick wall (Super Ultra) · ≈3,770 ft (Ultra) + a low wall with railing on the head office frontage', round: 53,
  notes: 'A 9 ft brick wall with pilasters right round the land (v53: Ultra Extended Land’s back wall is on the red line, y −394, as in Extended Land; Super Ultra’s 214 ft further south), with three gates on the highway (rice, main, flour) and the existing houses + farms gate on the east. v53, Ultra: the wall along the main road runs on south past the rice hub (gate at the hub’s south lane, 24 ft, about 140 ft north of the roundabout) and the smart farm (a 10 ft farm gate at its road) to the roundabout, where a fence round its west side closes the farm off. v54: no main gate — walls round the highway block (9 ft; on the highway only where nothing stands), a 9 ft wall between the godown’s apron and the front drive, and a low wall + railing between the rice gate’s waiting lane and the car lane. Inside, in Super Ultra, a 9 ft wall along the west side of the main road keeps rice trucks and people apart from the roundabout to the paddy godown (v51: none south of the roundabout, between the smart farm and the solar farm, which has its own fence; a 24 ft sliding gate into the rice hub’s south lane just north of the roundabout), open along the rice office’s front (v46; was a door) (v45: it opens round the roundabout at the south end of the main road, where the solar farm’s fence takes over); The flour yard is walled off from the main road (v46: open beside the mill’s north apron — v50: the flour office’s car park, bollards to the yard) and the head office (v46: one pedestrian gate to the head office’s walk; and a gate from the flour road into the head office forecourt); a 3 ft kerb wall runs along the flour road, open where trucks turn into the yard. The shops’ forecourt is open to the highway.',
  finance: { rows: [['Build cost', 'Rs 2.5–3.8 cr Super Ultra · Rs 2.25–3.4 cr Ultra (in the land cards)'], ['— ≈4,200 ft (Super Ultra) or ≈3,770 ft (Ultra) of 9 ft wall @ Rs 6,000–9,000 per ft', 'Rs 2.5–3.8 cr · Rs 2.25–3.4 cr'], ['— head office frontage: low stone wall + railing ≈165 ft', 'in the head office grounds']], note: NOTE } };
const CAR_GATE_CARD = {
  name: 'Car gate (beside the rice gate) · Ultra lands', status: 'new', size: '23 ft clear between the pillars (x 98.4–121.6) · car lane 24 ft', round: 54,
  notes: 'v54 (Saad): the rice gate extended east as a second gate for cars, not trucks — staff, visitors, the family, farmers’ cars. It replaces the main gate, which stood in what is now the highway block. A 24 ft two-way car lane runs from it down the rice gate yard’s east side (behind a low wall + railing, so cars never mix with the waiting trucks) to the front drive. Pillars, beam and name board like the rice gate’s, a boom just inside; the rice gate’s guard covers both. Cars can also come in by the flour gate and turn onto the front drive at its east end. Guess: the yard keeps one waiting lane next to the scale lane (≈3 trucks or ≈5 trolleys inside the walls, was ≈5 or ≈8).',
  finance: { rows: [['Build cost', 'Rs 0.12–0.25 cr'], ['— pillars, beam, name board, boom, apron', 'Rs 0.08–0.15 cr'], ['— low wall + railing along the waiting lane', 'Rs 0.04–0.1 cr'], ['— lane paving', 'in “roads + truck yards” on the land card']], note: NOTE } };
const FRONT_DRIVE_CARD = {
  name: 'Front drive (cars) · Ultra lands', status: 'infra', size: '24 ft × 305 ft (y 400–424, x 98–403) + 5 ft footpath on the block side', round: 54,
  notes: 'v54 (Saad): the cars’ road along the back of the highway block, from the car lane past the main road’s top end and the head office’s front to a gate onto the flour road. The head office’s entrances are on it: the drop-off lay-by under the porte-cochère and the parking aisle. Two-way, keep left. At its west end a 9 ft wall keeps the godown’s apron (rice side) apart; on its north side the highway block’s back wall.',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card (≈7,300 sq ft drive + ≈3,800 sq ft car lane)']], note: NOTE } };
const BLOCK_CARD = {
  name: 'Highway block · Ultra lands', status: 'review', size: '≈280 ft wide (x 122.6–402.4) · ≈290 ft of highway frontage · ≈130–210 ft deep', area: '≈47,600 sq ft ≈ 1.09 acres (≈8.75 kanal)', round: 57,
  notes: 'v54 (Saad): the front piece between the car gate and the flour road, walled off from the mill: its own frontage on the highway, a wall along the front drive behind it. v55 (Saad): seven designs made for this block, each filling all of it, chosen under Front zone ▸ Highway block — 1 petrol pump · 2 trade centre · 3 karahi house · 4 pump + trade centre · 5 pump + karahi house · 6 trade centre + karahi house · 7 all three — or nothing. v57 (Saad): the seven redrawn from his Gemini layouts (made on a screenshot of this block) and checked at real sizes: the buildings, mosque, canopies and car parks where Gemini put them, with 9 × 18 ft bays and full aisles, the dispensers under the canopies, the mosque square to the plot (mihrab on the west wall) with a gate or walk from the front drive, and the traffic coming in at the east opening and leaving at the west (or one two-way gate). Car bays: 1 pump 10 (v59: big canopy, exit at the far west) · 2 trade centre 47 · 3 karahi house 42 · 4 pump + trade centre 25 (+6 at the mart) · 5 pump + karahi 36 · 6 trade centre + karahi 19 (short) · 7 all three 27. Each design’s card has its cost and returns.',
  finance: { rows: [['Build cost', 'empty: nothing (its walls are in the land card) · otherwise on the design’s own card'], ['Land', 'part of the front piece (on the highway; may be valued higher, commercial)']], note: NOTE } };
const MAIN_ROAD_CARD = {
  name: 'Main road (people only) · Ultra lands', status: 'infra', size: '24 ft × ≈760 ft, straight (x 214–238) + the houses street 24 ft × 202 ft', round: 54,
  notes: 'v54 (Saad): no gate on the highway any more — it starts at the front drive (cars come in by the car gate or the flour gate). Straight from there to the houses street, where it ends in the roundabout (v51: a sliding gate into the rice hub just north of it — v53: in Ultra Extended Land ≈140 ft north, where the hub’s shorter loop has its south lane, with a 10 ft gate to the rice-side smart farm’s road between — so tractor-trolleys from the villages can come in by the houses + farms gate and the roundabout straight to the drying floor; the only stretch a rice vehicle uses) (v45, as in Extended Land) and the houses street goes east to the houses + farms gate (south of it: the smart farms in Super Ultra, a green belt in Ultra). No trucks: paddy, rice, wheat and flour each have their own gate and road. Along it: the head office’s west lawn, the rice office’s open front (v46), the flour office’s car park on the mill’s north apron (v46/v50), the flour mill’s office annex, the free land, the flats’ courtyard gate and the houses. Street lights every 80 ft, 5 ft footpaths on both sides of the houses street. The flour mill’s packing hall has two west doors onto this road: in Ultra they are for people and forklifts only (flour leaves by the north docks).',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card']], note: NOTE } };
const RICE_GATE_CARD = {
  name: 'Rice gate yard · paddy in, rice out', status: 'new', size: 'Gate 36 ft · yard ≈98 × 135 ft', round: 43,
  notes: 'The rice mill’s own gate on the highway (x 44.6–80.6). In: trucks and tractor-trolleys turn left inside the gate into the scale lane and a waiting lane (v54: ≈3 trucks or ≈5 trolleys inside the walls; was three lanes, ≈5 or ≈8 — the car lane took the east one), are called one at a time onto the in-scale, sampled by the probe, and turn onto the rice spine. Out: up the spine’s west half, over the out-scale, out of the gate. The weighbridge cabin stands on an island between the two scales with windows onto both; traffic lights and booms at both scales. West of the spine: the paddy purchase office (farmers’ counter, cash, washrooms) with a shade tree and charpais, and the gate guard’s booth (v54: the car gate next door is his too).',
  finance: { rows: [['Build cost', 'Rs 1.0–1.6 cr'], ['— gate, booms, lights, guard booth, apron', 'Rs 0.1–0.2 cr'], ['— 2 pit weighbridges (move the existing one + 1 new 80 t) + cabin island', 'Rs 0.5–0.75 cr'], ['— waiting lane + yard paving ≈7,500 sq ft', 'Rs 0.23–0.41 cr'], ['— paddy purchase office ≈1,150 sq ft', 'Rs 0.13–0.2 cr']], note: NOTE } };
const SPINE_CARD = {
  name: 'Rice spine (two-way, 24 ft)', status: 'infra', size: '24 ft × ≈570 ft (x 44.6–68.6), from the rice gate to the rice hub', round: 43,
  notes: 'The rice side’s one road, past every rice stop in order: the paddy store’s five doors (trucks unload from the northbound lane), the paddy godown (v45, where the drying yard was: trucks stand on its apron by the west doors), the saila plant, the hall’s intake and the boiler, then into the rice hub and its drying floor. Traffic keeps left: southbound on the east half, northbound on the west half. The belt galleries from the saila bins (27 ft) and the husk belt (17 ft) cross over it; the paddy belt from the drying floor runs along its west edge at 25 ft, and the godown’s belt crosses it at ≈18 ft into the paddy store.',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card']], note: NOTE } };
const RICE_LANES_CARD = {
  name: 'Rice despatch lanes (east lane + truck strip)', status: 'infra', size: 'East lane 24 ft · truck strip 30 ft · open yard ≈81 × 45 ft', round: 43,
  notes: 'Rice trucks come in empty at the rice gate, weigh in, go down the spine and east along the hub’s north lane, then north up the east lane beside the hall, side-loading at its four east docks, west along the truck strip past the four north docks (two added in v43), and up the spine to the out-scale. One-way all round, so nobody reverses. The open yard west of the rice office keeps the access to the saila plant.',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card']], note: NOTE } };
const HALL_CARD = {
  name: 'Rice mill hall (milling + finished goods) · Ultra Extended Land', status: 'relocated', size: '120 × 94 ft · eaves 30 ft (x 68.6–188.6)', area: '≈11,280 sq ft', round: 43,
  notes: 'The plan’s hall, unchanged inside, set 10.6 ft further east so the rice spine passes its west wall, and with two more north docks for finished goods. Trucks side-load at the four east docks from the east lane (24 ft) and at the four north docks from the truck strip. Paddy still comes in from the saila’s tempering bins by the belt gallery over the spine, and husk goes to the boiler by the overhead belt (17 ft over the spine).',
  finance: { rows: [['Build cost', 'as in the plan (moved, not added)'], ['— 2 more roller shutters + dock bumpers', 'Rs 0.03–0.05 cr']], note: NOTE } };
const HUB_CARD = {
  name: 'Rice hub lanes (one-way loop) · Super Ultra', status: 'infra', size: 'North lane 36 ft · east, south, west lanes 24 ft', round: 45,
  notes: 'Behind the hall. Trolleys and trucks of wet paddy come down the spine, east along the north lane and south down the east lane, tipping onto the drying floor from any side, then west along the south lane and north up the west lane, back to the spine. Clockwise, as traffic keeps left. v51: a sliding gate at the south lane’s east end opens onto the main road by the roundabout (tractor-trolleys from the villages by the houses + farms gate). v45: the godown that stood here has moved to the front (where the drying yard was), so the loop runs round the drying floor only; dried paddy goes up the belt to the saila, or is bagged and trucked up the spine to the godown.',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card']], note: NOTE } };
const GODOWN_CARD = {
  name: 'Paddy godown · ≈2,100 t (where the drying yard was) · Ultra + Super Ultra Extended Land', status: 'new', size: '104 × 163 ft · 24 ft eaves · clear span', area: '≈17,000 sq ft', round: 57,
  notes: 'v57 (Saad): “for the main godown … the bottom and left sides should have enough space for a truck to pass (so you may need to shorten the godown)”, then “actually all sides”. So it is 12 ft narrower and 33 ft shorter than before (was 116 × 196 ft, ≈2,800 t), and a truck can now drive right round it: a 24 ft lane on the north (along the wall to the front drive), the east (along the wall to the people’s road) and the south (beside the rice office), one-way clockwise — in off the spine or straight from the in-scale, east, south, west and back onto the spine. On the west, trucks stand at the doors on a ≈16 ft apron beside the 24 ft spine, which carries the passing traffic. With a lane 24 ft wide a truck can stand at an end door and another still pass. v45 (Saad): one godown, as in Extended and Super Extended Land, on the old drying yard so the front stays clean — all the drying is on the hub’s floor. Three doors on the west (were four), one at each end; none on the east. Bags in two lines each side of a central forklift aisle (17 ft). A bag-tipping hopper in the south-west corner feeds an enclosed belt over the spine at ≈18 ft into the paddy store’s intake, and on to the saila. Extended and Super Extended Land keep the 116 × 196 ft godown: the drying loop’s lanes (≈22–25 ft) and the main road already run round all four of its sides.',
  storage: { capacity: '≈ 1,950–2,150 t of bags', rows: [['Capacity', '≈ 1,950–2,150 t of bagged paddy (≈0.115–0.128 t per sq ft, as the other lands’ godown)'], ['Bags', '≈ 49,000–54,000 × 40 kg'], ['With the paddy store', '≈ 2,850–3,050 t of paddy on site'], ['Compared with before (v56)', '≈ 650–750 t less (was 116 × 196 ft, ≈2,600–2,900 t); room round it instead']] },
  finance: { rows: [['Build cost', 'Rs 3.8–5.55 cr (was Rs 5.05–7.4 cr)'], ['— PEB shed ≈17,000 sq ft @ Rs 2,000–2,900 incl. floor, doors, lights', 'Rs 3.4–4.9 cr'], ['— hopper + belt over the spine into the paddy store', 'Rs 0.1–0.2 cr'], ['— fire hydrants, fumigation sheets, pallets', 'Rs 0.3–0.45 cr']], note: NOTE } };
const GODOWN_LANES_CARD = {
  name: 'Truck lanes round the paddy godown · Ultra + Super Ultra', status: 'new', size: '24 ft on the north, east and south · ≈16 ft apron + the 24 ft spine on the west', area: '≈13,500 sq ft of lanes (the old yard’s concrete, squared off to the walls)', round: 57,
  notes: 'v57 (Saad): every side of the godown has room for a truck to pass. One-way, clockwise: trucks turn off the spine (or come straight on from the in-scale) into the north lane, run east along the godown’s north end, south down the east side between the godown and the wall to the people’s road, and west along the south end beside the rice office, back onto the spine. 24 ft wide, so a truck standing at an end door leaves ≈15 ft for another to pass. On the west the ≈16 ft apron is for trucks standing at the three doors; the spine beside it carries the passing traffic. The apron is now square and runs out to the walls (it had rounded corners and stopped ≈3 ft short), so the corners are as wide as the lanes.',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card (the old yard’s concrete; ≈1,250 sq ft more)']], note: NOTE } };
// v61 (Saad): the drying-floor option — "move the constructions below drying floor to the area of cricket ground … and replace that
// construction with drying floor (which will get extended till the end)"
const OPT61 = 'Sidebar ▸ Ultra options ▸ Drying floor ▸ “To the back wall”.';
const DRY_EXT_CARD = {
  super: { name: 'Drying floor carried on to the back wall · Super Ultra (option)', status: 'new', size: '135 × 293 ft (x 28–163, y −583..−290), 158 ft wide south of the roundabout', area: '≈44,050 sq ft more · ≈82,000 sq ft of drying in all', round: 62,
    notes: 'v61 (Saad): ' + OPT61 + ' Where the solar farm + hens stood, the drying floor carries on south to the back wall; the solar farm goes to the land kept free behind the flour mill (the cricket ground). The old south lane stays as a cross lane (with the hub gate onto the main road), so the floor is in two pieces: the first 158 × 240 ft one by the hall and this one, ≈23 ft narrower only beside the roundabout, where the east lane steps west round it; south of it the lane is back on the wall and the floor is the full 158 ft (v62). Concrete, drains on both long edges; trolleys tip from the west lane, the new south lane along the back wall, the cross lane and the east lane. Dried paddy is bagged and trucked up the spine, or tipped into the pit at the north-west corner of the first floor.',
    storage: { capacity: '≈ 130–215 t of wet paddy a day (both floors)', rows: [['Drying capacity', '≈ 130–215 t of wet paddy per sunny day (spread 3–5 cm deep), a little over twice as much as without the option'], ['This floor', '≈ 70–116 t a day']] },
    finance: { rows: [['Build cost', 'Rs 1.32–2.2 cr'], ['— ≈44,050 sq ft of floor concrete with drains @ Rs 300–500', 'Rs 1.32–2.2 cr'], ['Lanes round it', 'on the hub lanes card'], ['In place of', 'the solar farm here (it moves to the free land, at half the size)']], note: NOTE } },
  cut: { name: 'Drying floor carried on to the back wall · Ultra Extended Land (option)', status: 'new', size: '135 × 155 ft (x 28–163, y −369..−214) + a 23 ft strip by the east lane', area: '≈23,150 sq ft more · ≈49,200 sq ft of drying in all', round: 61,
    notes: 'v61 (Saad): ' + OPT61 + ' Where the rice-side smart farm stood, the drying floor carries on south to the back wall on the red line; the smart farm goes to the land kept free behind the flour mill (the cricket ground). The old south lane stays as a cross lane (with the hub gate onto the main road), so the floor is in two pieces: the first 158 × 165 ft one by the hall and this one, which runs out to x 186 by the east lane and steps in ≈23 ft where the east lane bends west round the roundabout. Concrete, drains on both long edges; trolleys tip from every side. The farm gate in the wall along the main road is walled up.',
    storage: { capacity: '≈ 78–130 t of wet paddy a day (both floors)', rows: [['Drying capacity', '≈ 78–130 t of wet paddy per sunny day (spread 3–5 cm deep), ≈1.9 × without the option'], ['This floor', '≈ 37–61 t a day']] },
    finance: { rows: [['Build cost', 'Rs 0.69–1.16 cr'], ['— ≈23,150 sq ft of floor concrete with drains @ Rs 300–500', 'Rs 0.69–1.16 cr'], ['Lanes round it', 'on the hub lanes card'], ['In place of', 'the smart farm here (it moves to the free land, the same buildings)']], note: NOTE } },
};
const HUB_EXT_CARD = {
  super: { name: 'Rice hub lanes round the longer floor · Super Ultra (option)', status: 'infra', size: '24 ft: new south lane on the back wall, west lane and east lane carried on', area: '≈21,050 sq ft more (lanes + paving)', round: 62,
    notes: 'v61 (Saad): ' + OPT61 + ' The one-way loop (clockwise, traffic keeps left) now goes round the whole floor: down the east lane, which steps ≈22 ft west past the roundabout (1–3 ft clear of the fence round it) and back to the wall after it, west along a new south lane on the back wall and north up the west lane to the spine. The old south lane stays as a cross lane, so a trolley can tip on the first floor and go round the short loop, and the hub gate onto the main road still opens at its east end. A 9 ft wall now runs along the main road south of the roundabout (where the solar farm’s fence was), with a fence round the roundabout’s west side. v62 (Saad): no grass left of the wall — what the lanes and the floor leave by the roundabout is paved.',
    finance: { rows: [['Build cost', 'Rs 0.77–1.38 cr'], ['— ≈21,050 sq ft of lanes + paving @ Rs 300–550', 'Rs 0.63–1.16 cr'], ['— ≈217 ft of wall @ Rs 6,000–9,000 + ≈145 ft of fence round the roundabout', 'Rs 0.14–0.22 cr']], note: NOTE } },
  cut: { name: 'Rice hub lanes round the longer floor · Ultra Extended Land (option)', status: 'infra', size: '24 ft: new south lane on the back wall, west lane and east lane carried on', area: '≈12,400 sq ft more', round: 61,
    notes: 'v61 (Saad): ' + OPT61 + ' The one-way loop (clockwise, traffic keeps left) now goes round the whole floor: down the east lane, which steps ≈22 ft west past the roundabout (≈1–3 ft clear of the fence round it), west along a new south lane on the back wall (the red line) and north up the west lane to the spine. The old south lane stays as a cross lane, so a trolley can tip on the first floor and go round the short loop, and the hub gate onto the main road still opens at its east end. The farm gate is walled up.',
    finance: { rows: [['Build cost', 'Rs 0.38–0.69 cr'], ['— ≈12,400 sq ft of lanes @ Rs 300–550', 'Rs 0.37–0.68 cr'], ['— the farm gate walled up', 'Rs 0.01 cr']], note: NOTE } },
};
const SOLAR_FREE_CARD = {
  name: 'Solar farm + free-range hens on the free land · Super Ultra (option)', status: 'new', size: '192 × 214 ft less the silos’ corner · 4 rows of 184 ft + 3 of 100 ft', area: '≈32,900 sq ft inside the fence', round: 61,
  notes: 'v61 (Saad): ' + OPT61 + ' The solar farm moves from behind the rice hub to the land kept free behind the flour mill (the cricket ground goes), fitted to it: four south-facing rows across the whole width, three shorter ones west of the silos’ corner. Two panels high and raised, so hens range underneath, as before. ≈1,036 ft of rows ≈ 530 × 650 W ≈ 345 kWp — half of the ≈690 kWp it was. Poultry house + egg room, inverter room and transformer along the north fence; a gate onto the main road (no truck needs it). It is on the people’s side now, so the panel-washing tanker and the egg van use the main road, not the rice hub.',
  finance: { rows: [['Build cost', 'Rs 2.52–3.31 cr (was Rs 4.95–6.5 cr behind the hub)'], ['— ≈345 kWp turnkey @ Rs 70–90 per W (raised mounting)', 'Rs 2.42–3.11 cr'], ['— poultry: coops, house + egg room, birds (fewer)', 'Rs 0.1–0.2 cr'], ['Output', '≈ 465–500 MWh a year (was ≈ 935–1,005)'], ['Saving if used in the mills', '≈ Rs 1.15–1.6 cr a year (was ≈ Rs 2.3–3.2 cr)']], note: NOTE } };
const FARM_FREE_CARD = {
  name: 'Smart farm on the free land · Ultra Extended Land (option)', status: 'new', size: '196 × 220 ft less the silos’ corner (86 × 102 ft)', area: '≈34,300 sq ft (≈0.79 acre; was ≈37,500 behind the hub)', round: 61,
  notes: 'v61 (Saad): ' + OPT61 + ' The rice-side smart farm moves from behind the rice hub to the land kept free behind the flour mill (the cricket ground goes), laid out again round the silos’ corner with the same buildings. A 10 ft farm road runs east off the main road: 5 high tunnels south of it (36 ft long, were 40); north of it the smart greenhouse (4 spans, 100 × 58 ft, was 100 × 71), the packhouse + cold room on the road (panels on its roof), the control room with the RO + fertigation skid, the reservoir and a weather mast; past them, by the flour mill, compost beds, the cow + buffalo shed and the farmer’s house, reached by a path up from the road. Now it is on the people’s side, its vans use the main road with no gate in a wall, and the rice side keeps no farm at all.',
  finance: { rows: [['Build cost', 'as before (Rs 1.0–1.82 cr for the farm itself; the shed + house on their own cards)'], ['— the farm gate and the fence round the roundabout', 'not needed for the farm (the fence stays, the gate is walled up)'], ['Returns', '≈ Rs 0.14–0.33 cr a year (a slightly smaller greenhouse)']], note: NOTE } };
const DRY_CARD = {
  name: 'Drying floor · all the drying (rice hub) · Super Ultra', status: 'new', size: '158 × 240 ft', area: '≈37,900 sq ft', round: 45,
  notes: 'v45 (Saad): all the drying, as in Extended and Super Extended Land — the floor takes the strip of the v43 godown (moved to the front, where the drying yard was). Concrete, drains on both long edges, inside the hub’s one-way loop, so trolleys tip from every side. Dried paddy goes into the tipping pit at the north-west corner and up the belt straight to the saila, or is bagged and trucked up the spine to the godown. ≈37,900 sq ft against ≈41,700 before (yard + floor).',
  storage: { capacity: '≈ 60–100 t of wet paddy a day', rows: [['Drying capacity', '≈ 60–100 t of wet paddy per sunny day (spread 3–5 cm deep)'], ['Before v45', '≈ 41,700 sq ft of drying (yard + floor)']] },
  finance: { rows: [['Build cost', 'Rs 1.14–2.09 cr'], ['— ≈37,900 sq ft heavy concrete @ Rs 300–550, drains', 'Rs 1.14–2.09 cr']], note: NOTE } };
const BELT_CARD = {
  name: 'Paddy belt to the saila intake (Ultra)', status: 'new', size: '≈125 ft enclosed belt at 25 ft', round: 45,
  notes: 'v45: from a tipping pit at the drying floor’s north-west corner (grate, canopy), a short screw to the 30 ft bucket elevator, then an enclosed gallery at 25 ft over the north lane and along the spine’s west edge (beside the boiler) to the saila’s intake elevator. Trucks pass underneath. Dried paddy goes straight from the floor to the saila; what is stored goes to the godown at the front.',
  finance: { rows: [['Build cost', 'Rs 0.18–0.36 cr'], ['— belt, elevator, gallery', 'Rs 0.15–0.3 cr'], ['— tipping pit + grate + canopy', 'Rs 0.03–0.06 cr']], note: NOTE } };
const SOLAR_CARD = {
  name: 'Solar farm + free-range hens · Super Ultra Extended Land', status: 'new', size: '206 × 308 ft · 11 rows of up to ≈190 ft', area: '≈63,400 sq ft (1.46 acres)', round: 45,
  notes: 'Behind the rice hub, on the rice side of the wall. 11 south-facing rows, two panels high, raised so hens can range underneath. v45: the roundabout at the end of the main road takes a bite out of the north-east corner — the fence follows it 3 ft off its edge; v48: with the roundabout centred on the main road, only two rows end short (≈1,060 × 650 W ≈ 690 kWp; was ≈700). Gate onto the hub’s south lane; inverter room, transformer and the panel-washing tank at the north end; poultry house + egg room in the north-west corner.',
  finance: { rows: [['Build cost', 'Rs 4.95–6.5 cr'], ['— ≈690 kWp turnkey @ Rs 70–90 per W (raised mounting)', 'Rs 4.8–6.2 cr'], ['— poultry: coops, house + egg room, birds', 'Rs 0.15–0.3 cr'], ['Output', '≈ 935–1,005 MWh a year'], ['Saving if used in the mills', '≈ Rs 2.3–3.2 cr a year']], note: NOTE } };
const ROUND_CARD = {
  name: 'Roundabout (chowk) · end of the main road · Ultra Extended Land', status: 'new', size: '64 ft across (32 ft outer radius) · island 20 ft', area: '≈3,200 sq ft of paving', round: 45,
  notes: 'v45 (Saad): at the end of the main road, by the houses street. v48 (Saad): centred on this main road (18.5 ft east of v45), so it sits on the road as it does in the other lands: the main road comes straight into its north side and the houses street leaves to the east; in Super Ultra greenhouse A is 3 spans so it clears it; the house by it is a corner garden. Anything that drove down the main road turns round it (clockwise, keep left) instead of turning in the houses street. The 9 ft wall along the main road opens round it; on that side its edge is a fence 3 ft off — the solar farm’s in Super Ultra, the rice-side smart farm’s in Ultra (v53), whose back wall runs 4 ft past its south edge. Same build as Extended Land’s: cobbled mountable apron, planted island with a small fountain and a ring of flowers, two street lights.',
  finance: { rows: [['Build cost', 'Rs 0.12–0.25 cr'], ['— paving ≈3,200 sq ft @ Rs 300–550', 'Rs 0.1–0.18 cr'], ['— kerbs, island, fountain + pump, flowers, 2 lights', 'Rs 0.02–0.06 cr']], note: NOTE } };
const FLOUR_ROAD_CARD = {
  name: 'Flour gate + flour road + weighbridges', status: 'new', size: 'Gate 30 ft · road 36 ft × ≈545 ft (x 404–440)', round: 43,
  notes: 'The flour mill’s own gate at the east end of the frontage and a 36 ft road down the east edge to the mill’s north apron. Wheat trucks and empty flour trucks come in on the east half, weigh on the in-scale (v54: ≈390 ft inside the gate, so ≈9 trucks queue inside the walls, never on the highway), the probe samples the wheat, and they turn into the yard. Out on the west half over the out-scale. Gate house by the scales (v54: in the yard’s corner, window onto the out-scale): weighbridge cabin + wheat QC lab. v54: cars may use the road too — at its south end, past the yard, a gate opens onto the front drive. A guard booth on a median island just inside the gate.',
  finance: { rows: [['Build cost', 'Rs 1.2–2.0 cr'], ['— 2 new 80 t pit weighbridges', 'Rs 0.7–0.9 cr'], ['— gate house (cabin + QC lab) ≈840 sq ft + probe', 'Rs 0.25–0.45 cr'], ['— gate, booms, booth, island', 'Rs 0.1–0.2 cr'], ['— road paving', 'in “roads + truck yards” on the land card']], note: NOTE } };
const FLOUR_YARD_CARD = {
  name: 'Flour yard + north apron (despatch docks)', status: 'new', size: 'Yard 164 × 86 ft · apron 164 × 35 ft', area: '≈19,800 sq ft', round: 56,
  notes: 'v54 (Saad): only what has to stand in front of the flour mill — parking, trucks, the weighbridges. v56 (Saad): one truck bay fewer (4) and the gate house moved south, so the head office gets 16 ft more for its tree line. One-way: in from the flour road along the entry lane (wheat trucks tip into the intake pit on it), west to the aisle, 4 waiting bays, south to the north apron, where trucks side-load at the wheat godown’s two north doors, then north up the flour road over the out-scale and out. Truckers’ rest (shed with charpais, chai, washrooms) north of the entry lane; the gate house — weighbridge cabin + wheat QC lab, where the probe’s samples are tested (moisture, protein, gluten, foreign matter) before a truck may tip — in the yard’s north-east corner, its window onto the out-scale. The flour office’s car park in the apron’s west corner, from the main road; a pedestrian gate in the north wall to the head office’s walk. The silos are behind the mill; a belt from the pit’s elevator crosses over the mill to them.',
  finance: { rows: [['Build cost', 'Rs 0.65–1.2 cr'], ['— ≈19,800 sq ft heavy concrete @ Rs 300–550', 'Rs 0.6–1.1 cr'], ['— conveyor from packing to the north docks', 'Rs 0.05–0.1 cr']], note: NOTE } };
const TRUCKERS_CARD = {
  name: 'Truckers’ rest · flour yard', status: 'new', size: '38 × 34 ft', area: '≈1,300 sq ft (shed ≈800)', round: 56,
  notes: 'v54 (Saad): for the drivers waiting for the docks or the scales (the drivers’ rest area by the mosque went with the highway block): an open shed with charpais and fans, a chai counter, and a washroom block along the yard’s north wall.',
  finance: { rows: [['Build cost', 'Rs 0.08–0.15 cr'], ['— shed, charpais, counter', 'Rs 0.03–0.06 cr'], ['— washrooms', 'Rs 0.05–0.09 cr']], note: NOTE } };
const SILO_CARD = {
  name: 'Wheat silos · 2 × 2 behind the flour mill (Ultra lands)', status: 'new', size: '4 × 36 ft dia × 46 ft, in two rows of two · pad 84 × 88 ft', area: '≈7,400 sq ft (fenced pad)', round: 54,
  notes: 'v54 (Saad): moved from the flour yard to behind the flour mill, in the free land’s north-east corner, on only the room they need. Wheat still comes in by the flour gate and is weighed and sampled there: trucks tip into the intake pit on the yard’s entry lane; a screw, a pre-cleaner and a 98 ft bucket elevator lift it into a covered belt that climbs over the mill (66–96 ft, two trestles: one in the yard, one on the mill’s roof) to the silos’ top gallery at 57 ft. Out of the silos, an elevator and a short bridge over the bran store feed the mill’s cleaning floor from the south. Guess: the long belt (no wheat truck crosses the people’s road); the other way would be a back gate for wheat on the village street east of the free land. Maintenance by the main road through the free land; a fence with a gate round the pad.',
  storage: { capacity: '≈ 3,700–4,000 t of wheat', rows: [['Capacity', '≈ 3,700–4,000 t, ≈ 930–1,000 t per silo'], ['Days of grinding', '≈ 1–2 months at 60–100 t a day']] },
  finance: { rows: [['Build cost', 'Rs 5.3–8.6 cr'], ['— 4 silos with foundations', 'Rs 4.1–6.8 cr'], ['— intake pit, pre-cleaner, 2 elevators, top gallery, bridge into the mill', 'Rs 0.9–1.2 cr'], ['— ≈220 ft covered belt over the mill + 2 trestles', 'Rs 0.3–0.6 cr']], note: NOTE } };
const HQ_CARD = {
  name: 'Head office + family apartment · Ultra Extended Land', status: 'new', size: '126 × 66 ft · G+2 · 14 ft floors (same as Extended Land)', area: '≈24,200 sq ft built (office ≈8,300 · apartment ≈15,900)', round: 43,
  notes: 'Extended Land’s building, the same size and rooms (Saad), turned so the glass lantern and the porte-cochère face north (v54: onto the front drive, south of the highway block; until v53 onto the highway): offices on the ground floor, the family’s two-floor apartment above with its own door onto the parking aisle, roof terrace. The building’s long glass side looks west over the reflecting pool and the lawn to the main road.',
  finance: { rows: [['Build cost', 'Rs 17–25 cr'], ['— office (ground) ≈8,300 sq ft @ Rs 6,000–9,000', 'Rs 5.0–7.5 cr'], ['— apartment (1st + 2nd) ≈15,900 sq ft @ Rs 7,000–10,000', 'Rs 11.1–15.9 cr'], ['— lift, BMS, generator, chillers', 'Rs 0.9–1.6 cr']], note: NOTE } };
const HQ_GROUNDS_CARD = {
  name: 'Head office grounds (south of the front drive)', status: 'new', size: '162 × 179 ft (x 240–402 × y 221–400)', area: '≈29,000 sq ft', round: 56,
  notes: 'v54 (Saad): moved south out of the highway block, between the front drive and the flour yard. v56 (Saad): 16 ft more taken from the flour yard so a tree line runs along the yard wall — a hedge and a row of tall, narrow trees with spreading trees behind — hiding the mill from the offices, open only at the walk’s gate. Entrances on the front drive: a drop-off lay-by under the porte-cochère (in at its west mouth, out through the parking aisle) behind a planted strip with the monument sign and three flags, and the parking aisle itself; 16 bays under a shed along the flour road wall (EV chargers nearest the apartment’s door). West lawn with the reflecting pool, the walk from the flour yard’s gate to the drive, pergola and benches; service yard (generator, chillers) in its south-west corner.',
  finance: { rows: [['Build cost', 'Rs 0.65–1.1 cr (grounds only)'], ['— lay-by, aisle + bays ≈7,500 sq ft paving', 'Rs 0.15–0.27 cr'], ['— parking shed over 16 bays', 'Rs 0.2–0.36 cr'], ['— lawns, pool, pergola, sign, flags, lights', 'Rs 0.25–0.42 cr'], ['— tree line + hedge (≈160 ft, v56)', 'Rs 0.04–0.06 cr']], note: NOTE } };
const FREE_CARD = {
  name: 'Land kept free behind the flour mill', status: 'free', size: '196 × 220 ft less the silos’ corner', area: '≈35,600 sq ft (≈0.8 acre)', round: 54,
  notes: 'Between the flour mill and the wall in front of the staff flats, open to the main road. Kept free for the flour mill to grow (a second mill line), more drying, or a sports ground for the staff; until then grass, shade trees and a cricket pitch (v54: moved west — the silos stand in the north-east corner).',
  finance: { rows: [['Build cost', 'Rs 0.05–0.1 cr'], ['— grass, pitch, trees, benches', 'Rs 0.05–0.1 cr']], note: NOTE } };
const FLATS_CARD = {
  name: 'Staff flats · Ultra Extended Land', status: 'new', size: '≈25.5 × 108.5 ft incl. stair core · G + 2', area: '≈8,300 sq ft built', round: 43,
  notes: 'The same building and rooms as in Extended Land, between the wall in front of the free land and the houses’ back wall, 30 ft east of the main road (its courtyard gate opens onto the main road). Play area at the east end.',
  finance: { rows: [['Build cost', 'Rs 3.6–4.65 cr'], ['— the building', 'Rs 3.5–4.5 cr'], ['— courtyard, play area', 'Rs 0.1–0.15 cr']], note: NOTE } };
const RICE_PARK_CARD = {
  name: 'Rice office parking · 4 bays', status: 'new', size: '4 bays of 9 × 18 ft + 2 ft walkway', area: '≈800 sq ft', round: 50,
  notes: 'v50 (Saad): car parking for the rice mill, attached to the rice mill office on its west side, at the east end of the open yard (the part kept free for the saila now runs x 72–124). Staff and visitors drive in by the rice gate and down the spine, nose in against the office, and walk in by a side door with a small canopy; the office’s east front is open to the main road for people on foot (v46). Wheel stops, painted bays, asphalt over the yard’s concrete.',
  finance: { rows: [['Build cost', 'Rs 0.03–0.06 cr'], ['— asphalt, markings, wheel stops, side door + canopy', 'Rs 0.03–0.06 cr']], note: NOTE } };
const FLOUR_PARK_CARD = {
  name: 'Flour office parking · 4 bays', status: 'new', size: '4 bays of 9 × 18 ft + aisle (38 × 47 ft corner)', area: '≈1,800 sq ft', round: 50,
  notes: 'v50 (Saad): car parking for the flour mill in the dead-end west corner of the north apron, right in front of the mill’s office annex (trucks turn east onto the apron further along, at the aisle). Cars come off the main road through the v46 opening (now the car park’s entrance) and nose in towards the annex; bollards along the apron side and the first truck bay keep cars and trucks apart, so no car enters the flour yard and no truck reaches the main road.',
  finance: { rows: [['Build cost', 'Rs 0.04–0.07 cr'], ['— asphalt, markings, wheel stops, bollards', 'Rs 0.04–0.07 cr']], note: NOTE } };
const HOUSES_CARD = {
  name: 'Houses on the houses street (5)', status: 'new', size: '5 plots of 27.5 × 52 ft', area: '≈1,720 sq ft covered each (G+1)', round: 48,
  notes: 'The same double-storey houses as Extended Land, in a row facing south onto the houses street up to the guard post at the houses + farms gate. v48 (Saad): the one by the main road and the roundabout is taken out, as in the other lands — its plot is a corner garden — so five. Footpaths on both sides of the street.',
  finance: { rows: [['Build cost', 'Rs 3.7–5.15 cr'], ['— 5 houses @ Rs 0.7–0.98 cr', 'Rs 3.55–4.9 cr'], ['— guard post', 'Rs 0.14–0.23 cr'], ['— corner garden', 'Rs 0.01–0.03 cr']], note: NOTE } };
const RICE_OFFICE_CARD = {
  name: 'Rice mill operations office · Ultra Extended Land',
  notes: 'v43: the plan’s office (same rooms, 54 × 41 ft, 2 storeys) set ≈38 ft east and 14 ft north, between the truck strip and the drying yard (v45: the paddy godown), with its east door onto a small forecourt; v46 (Saad): the wall is open along the office’s front, so it faces the main road (bollards at both ends of the forecourt keep trucks on the rice side), and staff and visitors reach it from the people’s side while the despatch and weighbridge clerks look out over the rice yard. Ground: rice QC lab, store-keeper + spares, despatch + weighbridge clerks, reception, washrooms; first: meeting / training, staff canteen, production + shift, mill manager, prayer, records.',
  finance: { rows: [['Build cost', 'Rs 2.2–2.9 cr (as in the plan, moved)'], ['— 4,430 sq ft over 2 floors @ Rs 5,000–6,500', 'Rs 2.2–2.9 cr'], ['Fit-out (desks, IT, CCTV)', 'Rs 0.1–0.2 cr extra']], note: NOTE },
};

// v53 (Saad): Ultra Extended Land — the three-gate layout on Extended Land's land behind (cut at the red line)
const LAND_CARD_C = {
  name: 'Ultra Extended Land · Option A on Extended Land’s land behind', status: 'review', size: '440 ft wide · ≈920–1,045 ft from the highway to the back wall (on the red line)', area: '≈432,400 sq ft ≈ 9.9 acres (≈79 kanal) in all · ≈247,800 sq ft ≈ 5.7 acres of it to buy', round: 53,
  notes: 'v54 (Saad): the front between the rice gate yard and the flour road is the highway block — empty or one of seven designs made for it (v55: pump, trade centre, karahi house and their combinations, each with a mosque; v57: redrawn from Saad’s Gemini layouts), chosen under Front zone ▸ Highway block (its build cost is on the design’s own card); the main gate, the 8 shops, the mosque and the drivers’ rest area went with it. Cars come in by a car gate beside the rice gate (or the flour gate) and use a 24 ft front drive along the block’s back to the main road, the head office (moved south, facing the drive) and the flour road. The silos stand behind the flour mill, filled by a belt from an intake pit in the flour yard, which now holds 4 truck bays (v56), a truckers’ rest and the gate house with the wheat QC lab. v53 (Saad): the flow of the three-gate layout (Option A, until v52 “Ultra Extended Land”, now Super Ultra) on the land behind that Extended Land buys — cut at the red line (y −394). So it is to Extended Land what Super Ultra is to Super Extended Land: the same land behind plus the front piece up to the highway (≈74,400 sq ft). The same three highway gates — rice (west), people (middle), flour (east) — rice gate yard, spine, paddy godown where the drying yard was, flour road, yard and 2 × 2 silos, head office, mosque, shops, rice office, flats, 5 houses + corner garden and the roundabout, exactly as in Super Ultra. Behind, as in Extended Land: the rice hub’s loop ends at a south lane on Extended Land’s truck lane (y −214..−190), so the drying floor is 158 × 165 ft (≈26,100 sq ft); the hub gate onto the main road is at that lane. South of it, behind a hedge, Extended Land’s smart farm on the rice side (5 high tunnels, the greenhouse, the packhouse + cold room on a farm road with its own 10 ft gate onto the main road, control room, reservoir, cow shed and the farmer’s house); a fence round the roundabout’s west side keeps it off the people’s road. South of the houses street, a green belt. No solar farm.',
  finance: {
    rows: [
      ['Land to buy (FBR 2024 residential rate, Rs 634–846 per sq ft)', 'Rs 15.7–21 cr for ≈247,800 sq ft · the front piece is on the highway and may be valued higher (commercial); get local quotes'],
      ['Build cost (all of it, over several years)', '≈ Rs 45.2–69.4 cr (v57), plus the land and whatever stands in the highway block'],
      ['v61 option: drying floor to the back wall, smart farm on the free land', '≈ Rs 46.2–71.2 cr in all (floor + lanes Rs 1.05–1.85 cr, less the free land’s grass) · ≈49,200 sq ft of drying'],
      ['— roads + truck yards ≈124,000 sq ft of new concrete @ Rs 300–550 (v54: + the front drive and car lane; v57: the godown’s apron squared off)', 'Rs 3.7–6.8 cr'],
      ['— walls ≈4,170 ft new @ Rs 6,000–9,000 per ft (boundary on the red line, the walls along the main road + the front drive, flour yard, head office, highway block)', 'Rs 2.5–3.75 cr'],
      ['— car gate, rice gate yard, flour gate + road (v54)', 'Rs 2.32–3.85 cr (as Super Ultra)'],
      ['— highway block (v54)', 'empty: nothing to build · otherwise the chosen option’s card'],
      ['— paddy godown ≈2,100 t where the drying yard was (v57: 104 × 163 ft, 24 ft truck lanes round it)', 'Rs 3.8–5.55 cr'],
      ['— drying floor 158 × 165 ft (all the drying) + tipping pit + belt to the saila', 'Rs 0.95–1.8 cr'],
      ['— roundabout (chowk)', 'Rs 0.12–0.25 cr'],
      ['— wheat silos 2 × 2 behind the mill + intake pit + belt over the mill + bridge (v54)', 'Rs 5.3–8.6 cr'],
      ['— head office + family apartment, and its grounds (v54–v56)', 'Rs 17.65–26.1 cr'],
      ['— truckers’ rest in the flour yard (v54)', 'Rs 0.08–0.15 cr'],
      ['— staff flats + courtyard', 'Rs 3.6–4.65 cr'],
      ['— 5 houses + corner garden + guard post', 'Rs 3.7–5.15 cr'],
      ['— smart farm on the rice side (as Extended Land) + farmer’s house + cow shed', 'Rs 1.35–2.45 cr'],
      ['— green belt south of the houses street', 'Rs 0.03–0.06 cr'],
      ['— land kept free, office car parks', 'Rs 0.12–0.23 cr'],
      ['Compared with Super Ultra Extended Land', '≈ 2.2 acres less land to buy (≈ Rs 6–8 cr less at the residential rate) and ≈ Rs 6–8.5 cr less to build: no solar farm (≈ Rs 2.3–3.2 cr a year of power it would have saved), a drying floor ≈11,800 sq ft smaller, the smart farm on the rice side instead of south of the houses street; the same three gates, flow and buildings'],
      ['Compared with Extended Land', '≈ 1.7 acres more land (the front piece on the highway); a paddy godown ≈700 t smaller (≈2,100 t against ≈2,800 t; v57: 24 ft truck lanes round it): a rice gate, a car gate and a flour gate instead of one gate (+ the back gate), 4 weighbridges, no truck on the people’s road, the highway block (v54); ≈4,400 sq ft less drying floor (the hub’s loop runs round it)'],
      ['Returns that can be counted', 'smart farm ≈ Rs 0.15–0.35 cr/yr · storage lets you buy at harvest prices · the highway block’s option (see its card)'],
    ],
    note: NOTE + ' Guess where Saad did not say: the hub gate at the shorter loop’s south lane, the farm gate and the fence round the roundabout. Phase it: land + walls + the three gates first, then the drying floor + godown before a paddy season, the silos, the head office.',
  },
};
const HUB_CARD_C = {
  name: 'Rice hub lanes (one-way loop) · Ultra Extended Land', status: 'infra', size: 'North lane 36 ft · east, south, west lanes 24 ft (south lane y −214..−190)', round: 53,
  notes: 'v53 (Saad): the same loop as Super Ultra, ended where Extended Land’s land behind has its truck lane (y −214..−190), so the drying floor inside it is 165 ft long. Trolleys and trucks of wet paddy come down the spine, east along the north lane and south down the east lane, tipping onto the drying floor from any side, then west along the south lane and north up the west lane, back to the spine (clockwise, traffic keeps left). A 24 ft sliding gate at the south lane’s east end opens onto the main road, ≈140 ft north of the roundabout: tractor-trolleys from the villages come in by the houses + farms gate, the houses street, round the roundabout and up the main road to it. South of the lane, behind a hedge with a gate, the smart farm on the rice side.',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card']], note: NOTE } };
const DRY_CARD_C = {
  name: 'Drying floor · all the drying (rice hub) · Ultra Extended Land', status: 'new', size: '158 × 165 ft', area: '≈26,100 sq ft', round: 53,
  notes: 'v53 (Saad): Super Ultra’s floor, shortened to Extended Land’s land behind (165 ft long, as Extended Land’s floor; 27 ft narrower than it because the hub’s loop runs round it on all four sides, so trolleys tip from every side). Concrete, drains on both long edges. Dried paddy goes into the tipping pit at the north-west corner and up the belt straight to the saila, or is bagged and trucked up the spine to the godown at the front. ≈26,100 sq ft against ≈30,500 in Extended Land and ≈37,900 in Super Ultra.',
  storage: { capacity: '≈ 40–70 t of wet paddy a day', rows: [['Drying capacity', '≈ 40–70 t of wet paddy per sunny day (spread 3–5 cm deep)'], ['Extended Land / Super Ultra', '≈ 30,500 / ≈ 37,900 sq ft']] },
  finance: { rows: [['Build cost', 'Rs 0.78–1.44 cr'], ['— ≈26,100 sq ft heavy concrete @ Rs 300–550, drains', 'Rs 0.78–1.44 cr']], note: NOTE } };
const FARM_W_U_CARD = {
  name: 'Smart farm on the rice side · Ultra Extended Land', status: 'new', size: '≈212 × 179 ft (behind a hedge south of the rice hub’s south lane)', area: '≈37,500 sq ft (≈0.86 acre)', round: 53,
  notes: 'v53 (Saad): Extended Land’s smart farm, in the same place, between the rice hub’s south lane (behind a hedge, gate onto the lane) and the back wall on the red line. North of a 10 ft farm road: 5 high tunnels. South of it: the smart greenhouse (4 spans, fan + pad, tomatoes), the packhouse + cold room on the road (panels on its roof), the control room with the RO + fertigation skid, a reservoir and a weather mast; along the back wall, compost beds, the cow + buffalo shed and the farmer’s house. Guess: the farm road runs on east to a 10 ft sliding gate in the wall along the main road, so the farm’s vans use the people’s road (no rice truck does), and a fence round the roundabout’s west side closes the farm off from it (Extended Land has the farm open to its roundabout; here the rice side stays walled off). The strip by the wall is grass.',
  finance: { rows: [['Build cost', 'Rs 1.05–1.9 cr'], ['— as Extended Land’s farm (greenhouse, tunnels, packhouse, control room, reservoir, farm road)', 'Rs 1.0–1.82 cr'], ['— farm gate, fence round the roundabout', 'Rs 0.05–0.08 cr'], ['Farmer’s house + cow shed', 'on their own cards (Rs 0.3–0.55 cr)'], ['Returns', '≈ Rs 0.15–0.35 cr a year']], note: NOTE } };
const GREEN_BELT_U_CARD = {
  name: 'Green belt (south of the houses street) · Ultra Extended Land', status: 'option', size: '≈174 × 30 ft', area: '≈5,200 sq ft', round: 53,
  notes: 'v53: as in Extended Land, the land stops at the red line, so south of the houses street there is only a ≈30 ft strip before the back wall. A green belt: grass, a row of trees along the wall, a walking path and benches facing the houses. It could instead take ≈13 visitors’ cars for the houses (nose-in off the street).',
  finance: { rows: [['Build cost', 'Rs 0.03–0.06 cr'], ['— grass, trees, path, 3 benches', 'Rs 0.03–0.06 cr']], note: NOTE } };

