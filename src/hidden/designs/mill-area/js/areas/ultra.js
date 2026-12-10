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
import * as THREE from 'three';
import { M, P, box, boxR, slab, slabR, segBox, cyl, label, tag, trees, truck, car, person, tractor, strut, plants, solarArray, rng,
  shutter, railRect, elevator, mergeByMaterial, freeZone, footpath, FOOTPATH_CARD, panel, rectPts, worldBox, roundRectPts } from '../lib.js';
import { BM, wall, lamp, fenceRun, flatsBlock, houseUnit, guardPost, roundabout, dryingFloor, cornerGarden, slidingGate, smartFarmWest, greenBelt } from './back.js';
import { hqBuilding, mosque, restArea, paddyGodownFront } from './extended.js';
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
  yard: { x1: 70, y1: 185, x2: 212, y2: 394 },                // v43 drying yard (was x 59–195); v45: the paddy godown's apron
  godownF: { x1: 88, y1: 192, x2: 204, y2: 388 },             // v45 (Saad): the paddy godown ≈2,800 t where the drying yard was
  hubN: { x1: 0.6, y1: -24, x2: 212.6, y2: 12 },
  hubW: { x1: 0.6, y1: -290, x2: 24, y2: -24 },
  hubS: { x1: 0.6, y1: -290, x2: 212.6, y2: -265 },
  dryFloor: { x1: 28, y1: -265, x2: 186, y2: -25 },           // v45: all the drying (the v43 godown x 28–128 moved to the front)
  div: 213.2,                                                 // 9 ft wall between the rice side and the people's road
  road: { x1: 214, x2: 238, y1: -358 },                       // main road (people), straight from the highway to the houses street
  linkC: { x1: 238, y1: -358, x2: 440, y2: -334 },            // houses street → houses + farms gate (as Super Extended)
  riceGate: [44.6, 80.6], mainGate: [214, 238], flourGate: [406, 436],
  scaleOut: { x1: 45.1, y1: 425, x2: 55.6, y2: 485 },        // rice out-scale (northbound, west half of the spine)
  scaleIn: { x1: 73, y1: 420, x2: 83.5, y2: 480 },            // rice in-scale (scale lane x 71–86 after the waiting lanes)
  mosqueDX: 18,
  flourRoad: { x1: 404, x2: 439.4, y1: 99 },
  apron: { x1: 239.6, y1: 99, x2: 404, y2: 134 },
  flourYard: { x1: 239.6, y1: 134, x2: 404, y2: 290 },
  silos: [[334, 160], [376, 160], [334, 202], [376, 202]],
  pit: { x1: 338, y1: 224, x2: 354, y2: 240 },
  bays: { x1: 239.6, y1: 150, x2: 278, y2: 270 },
  gateHouse: { x1: 380, y1: 250, x2: 402, y2: 288 },
  fScaleIn: { x1: 425.5, y1: 240, x2: 436, y2: 300 },         // flour road: in-scale on the east (southbound) half
  fScaleOut: { x1: 408, y1: 240, x2: 418.5, y2: 300 },        // out-scale on the west (northbound) half
  hq: { x1: 240.4, y1: 290.6, x2: 402.4 },
  free: { x1: 240, y1: -226, x2: 436, y2: -6 },
  solar: { x1: 4, y1: -604, x2: 210, y2: -296 },
  round: { x: 226, y: -358, R: 32, island: 10, apron: 14 },   // v45 (Saad): the roundabout; v48: centred on this main road, as it sits on the main road in the other lands (the wall opens round it)
  // v53 (Saad): Ultra Extended Land — the land behind as Extended Land's (cut at the red line); the hub keeps its loop, shorter
  cut: -394,
  hubYS: { super: [-290, -265], cut: [-214, -190] },          // the hub's south lane: Super Ultra / Ultra (as Extended Land's truck lane)
  farmGate: [-275, -265],                                     // Ultra: the rice-side smart farm's road → a gate onto the main road
};
// a child group that shows in one of the two Ultra lands only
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
    shop: (() => { const t = M.shutter.map.clone(); t.repeat.set(2.6, 6); t.needsUpdate = true; const m = M.shutter.clone(); m.map = t; return m; })(),
  };
  return _um;
}

// ---------- small helpers ----------
let _ag = null;
const AG = () => _ag || (_ag = (() => { const g = new THREE.ShapeGeometry(new THREE.Shape([[-1.2, -4], [1.2, -4], [1.2, 0], [3, 0], [0, 4.5], [-3, 0], [-1.2, 0]].map(([a, b]) => new THREE.Vector2(a, b)))); g.rotateX(-Math.PI / 2); return g; })());
function arrows(g, list, z = 0.3) { list.forEach(([x, y, d]) => { const a = new THREE.Mesh(AG(), M.whitePaint); a.position.copy(P(x, y, z)); a.rotation.y = { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 }[d]; g.add(a); }); }
const dashY = (g, x, y1, y2, z = 0.25) => { for (let y = y2 - 8; y > y1 + 4; y -= 14.5) box(g, x - .25, y - 4, x + .25, y + 4, 0.06, M.whitePaint, z, false); };
const dashX = (g, y, x1, x2, z = 0.25) => { for (let x = x1 + 8; x < x2 - 4; x += 14.5) box(g, x - 4, y - .25, x + 4, y + .25, 0.06, M.whitePaint, z, false); };
// pit-type weighbridge platform (long side along y), yellow guide kerbs, deck joints
function scale(g, r) {
  boxR(g, r, 0.42, M.steel, 0, false);
  box(g, r.x1 - 0.6, r.y1, r.x1, r.y2, 0.8, M.yellow); box(g, r.x2, r.y1, r.x2 + 0.6, r.y2, 0.8, M.yellow);
  for (let y = r.y1 + 10; y < r.y2; y += 10) box(g, r.x1 + .2, y - .15, r.x2 - .2, y + .15, 0.47, M.steelDark, 0, false);
}
// boom barrier across a lane along x (pole at x0, arm towards x1), shown down
function boom(g, x0, x1, y) {
  box(g, x0 - .7, y - .7, x0 + .7, y + .7, 4, M.yellow, 0.25);
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 3)), s = (x1 - x0) / n;
  for (let i = 0; i < n; i++) box(g, Math.min(x0 + i * s, x0 + (i + 1) * s), y - .25, Math.max(x0 + i * s, x0 + (i + 1) * s), y + .25, 0.4, i % 2 ? M.whitePaint : M.trimRed, 3.6);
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
  shops(u);
  mosqueBlock(u);
  riceCore(u);
  riceHub(u);
  solar(only(u, 'ultraSuperBehind', 'super'));
  landBehindCut(only(u, 'ultraCutBehind', 'cut'));
  flourSide(u);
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
  fw(0, 41); fw(84.2, 110);                                                              // either side of the rice gate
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
  wall(w, [D, -190], [D, 140]); wall(w, [D, 185], [D, 405]);
  pil(w, UL.round.y + dR);
  const [s1, s2] = UL.hubYS.super, [c1, c2] = UL.hubYS.cut, [f1, f2] = UL.farmGate;
  wall(wS, [D, UL.round.y + dR], [D, s1]); wall(wS, [D, s2], [D, -190]); [s1, s2].forEach(y => pil(wS, y));
  gateAt(wS, [s1, s2], 'Hub gate (from the roundabout)');
  slab(wS, [[210.6, -607.4], [220, -607.4], [220, -392], [210.6, -392]], 0.2, M.grass);                    // the strip where the wall stood
  wall(wC, [D, UL.round.y + dR], [D, f1]); wall(wC, [D, f2], [D, c1]); [f1, f2, c1, c2].forEach(y => pil(wC, y));
  gateAt(wC, [c1, c2], 'Hub gate (from the main road)');
  gateAt(wC, [f1, f2], 'Farm gate');
  [[405, 425], [443, F(D) - 2.4]].forEach(([a, b]) => { segBox(w, [D, a], [D, b], 1.1, 3.5, M.brick); segBox(w, [D, a], [D, b], 1.4, 0.4, M.plaster, 3.5); panel(w, [D, a], [D, b], 3.9, 2.6, M.railBlue); });
  [140, 185, 405, 425, 443].forEach(y => box(w, D - 1, y - 1, D + 1, y + 1, y < 200 ? 10 : 5, M.brick));
  wall(w, [110, 500], [110, F(110) - 0.6]);                                              // shops' forecourt ↔ rice gate yard
  // v46 (Saad): the flour yard's wall on the main road starts at the first truck bay (y 148), so the mill's north apron is open to the
  // main road (bollards: people, bikes and hand trolleys through, no trucks); one gate from the yard to the head office's walk (x 255–263);
  // a gate + drive from the flour road into the head office forecourt (y 534–558), like the campus gate on the main road
  wall(w, [239.6, 148], [239.6, 290]);                                                   // flour yard ↔ main road
  wall(w, [239.6, 290], [254.6, 290]); wall(w, [263.4, 290], [403, 290]);                // head office ↔ flour yard, gate at the walk
  wall(w, [403, 290], [403, 533.4]); wall(w, [403, 558.6], [403, F(403) - 2.4]);         // head office ↔ flour road, gate at the east drive
  [[239.6, 148], [254.6, 290], [263.4, 290]].forEach(([x, y]) => { box(w, x - 1, y - 1, x + 1, y + 1, 10, M.brick); box(w, x - 1.3, y - 1.3, x + 1.3, y + 1.3, 0.5, M.plaster, 10); });
  const bol = (x, y) => { cyl(w, x, y, 0.45, 3, M.steelDark, 0, 10); cyl(w, x, y, 0.47, 0.4, M.yellow, 2.2, 10); };
  for (let y = 101; y < 117; y += 6) bol(239.4, y);                                      // apron ↔ main road (v50: y ≈119–147 is the flour office car park's entrance)
  [205.6, 209.2, 212.6].forEach(x => { bol(x, 141); bol(x, 184); });                     // rice office forecourt ↔ truck strip / godown apron
  box(w, 255.2, 290.4, 255.6, 294.4, 6.5, M.steelGreen, 0.2); box(w, 262.4, 290.4, 262.8, 294.4, 6.5, M.steelGreen, 0.2);   // pedestrian gate, both leaves open
  segBox(w, [403.6, 134], [403.6, 222], 0.9, 3, M.brick); segBox(w, [403.6, 246], [403.6, 250], 0.9, 3, M.brick);   // kerb wall, yard ↔ flour road
  tag(w, null, WALLS_CARD);
}

// ---------- the main road (people only), straight from the main gate to the houses street + the main gate itself ----------
function mainRoad(u) {
  const r = new THREE.Group(); r.name = 'ultraMainRoad'; u.add(r);
  const R = UL.road, C = UL.linkC;
  slab(r, upTo(R.x1, R.x2, R.y1), 0.25, M.road);
  dashY(r, 226, -322, F(226) - 4);
  slabR(r, C, 0.25, M.road); dashX(r, -346, 261, C.x2);
  footpath(r, { x1: 250, y1: -334, x2: 438.5, y2: -329 }, ['S'], FOOTPATH_CARD);              // v48: both start where the roundabout ends
  footpath(r, { x1: 260, y1: -363, x2: 436.6, y2: -358 }, ['N'], FOOTPATH_CARD);
  roundabout(r, ROUND_CARD, UL.round);                                                                           // v45 (Saad): as in Extended Land
  for (let y = 540; y > -350; y -= 80) if (y < 95 || y > 300) lamp(r, 238.7, y, 'W');
  [300, 400].forEach(x => lamp(r, x, -333.4, 'S'));
  // main gate: 19 ft pillars, arch beam with the name board, open steel leaves, boom + guard room just inside, speed breaker
  const gg = new THREE.Group(); gg.name = 'ultraMainGate'; r.add(gg);
  const xa = R.x1 - 1.8, xb = R.x2 + 1.8, A = [xa, F(xa)], B = [xb, F(xb)];
  [A, B].forEach(([x, y]) => { box(gg, x - 1.8, y - 1.8, x + 1.8, y + 1.8, 19, M.brick); box(gg, x - 2.2, y - 2.2, x + 2.2, y + 2.2, 1, M.plaster, 19); cyl(gg, x, y, 0.7, 1.6, M.whitePaint, 20, 10); });
  segBox(gg, A, B, 1.4, 3.6, M.plaster, 15.4);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 3), M.gateSign);
  sign.position.copy(P((xa + xb) / 2 + N[0] * 0.75, (A[1] + B[1]) / 2 + N[1] * 0.75, 17.2)); sign.rotation.y = FACE; sign.userData.keep = true; gg.add(sign);
  const leaf = (x, y, a) => { const l = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 0.4), M.steelGreen); l.geometry.translate(6, 4, 0); l.position.copy(P(x, y, 0.5)); l.rotation.y = a; l.castShadow = true; l.userData.keep = true; gg.add(l); };
  leaf(A[0] + 1.8, A[1], ANG - 1.35); leaf(B[0] - 1.8, B[1], ANG + Math.PI + 1.35);
  boom(gg, R.x2 - 0.8, R.x1 + 1, 574);
  for (let i = 0; i < 6; i++) box(gg, R.x1 + 0.5 + i * 4, 562, R.x1 + 2.5 + i * 4, 564, 0.15, i % 2 ? M.whitePaint : M.steelDark, 0.25);
  box(gg, 242.5, 572, 252, 582, 9, M.house); box(gg, 242.1, 571.6, 252.4, 582.4, 0.6, M.slab, 9); box(gg, 242.3, 574, 242.5, 580, 4, M.glass, 3.5);
  cyl(gg, 240.2, 588, 0.3, 22, M.steel, 0, 8); box(gg, 238.6, 587.5, 241.6, 588.5, 0.8, M.steelDark, 22);
  apron(r, R.x1 - 3.6, R.x2 + 3.6, 8);
  car(r, 220, 470, Math.PI, 0xffffff); car(r, 232, 200, 0, 0x2b2f36); car(r, 220, -100, Math.PI, 0x7a1f1f);
  person(r, 236, 430, 0.25, M.kurta2);
  tag(gg, null, MAIN_GATE_CARD);
  label(gg, 'Main gate (people)', 226, F(226) - 2, 25, 'major', 1);
  tag(r, null, MAIN_ROAD_CARD);
  label(r, 'Main road · people only · 24 ft, straight', 226, 330, 1, 'road', 2);
  label(r, 'Houses street', 330, -346, 1, 'road', 2);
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
  slab(g, upTo(S.x2, 109.4, 395), 0.24, M.concrete);
  slab(g, upTo(0.6, S.x1, 410.5), 0.24, M.concrete);
  [86, 97.7].forEach(x => box(g, x - .2, 486, x + .2, F(x) - 3, 0.05, M.whitePaint, 0.24, false));
  box(g, 70.8, 418, 71.2, 486, 0.05, M.whitePaint, 0.24, false);
  arrows(g, [[78.3, 530, 'S'], [91.8, 520, 'S'], [103.3, 515, 'S'], [78.3, 500, 'S'], [74, 409, 'W']], 0.25);
  // cabin island between the out-scale (west) and the in-scale (east): weighbridge operator + paddy sampler, windows both sides
  box(g, 57, 430, 71, 480, 0.6, M.stone);
  box(g, 59, 440, 69, 470, 10, M.cabin, 0.6); box(g, 58.4, 439.4, 69.6, 470.6, 0.5, M.trimRed, 10.6);
  box(g, 58.8, 446, 59, 464, 4, M.glass, 4); box(g, 69, 446, 69.2, 464, 4, M.glass, 4); box(g, 63, 469.9, 66, 470.1, 7, M.wood, 0.6);
  scale(g, UL.scaleOut); scale(g, UL.scaleIn);
  cyl(g, 87.5, 466, 0.6, 16, M.steelBlue, 0, 10); strut(g, [87.5, 466, 15.4], [78.3, 456, 15.4], 0.6, M.steelBlue); strut(g, [78.3, 456, 15], [78.3, 456, 6], 0.25, M.steel);   // paddy probe
  [[71.5, 418, 0], [57, 487, 1]].forEach(([x, y]) => { cyl(g, x, y, 0.25, 9, M.steel, 0.25, 8); box(g, x - .6, y - .3, x + .6, y + .3, 2.4, M.steelDark, 9.2); });  // traffic lights
  boom(g, 71.5, 85.5, 419); boom(g, 56.2, 45.4, 487);
  // paddy purchase office on the west (farmers' counter, cash, washrooms), with a shade tree + charpais
  box(g, 6, 440, 38, 476, 11, M.plaster, 0.24); box(g, 5.6, 439.6, 38.4, 476.4, 0.6, M.slab, 11.2);
  box(g, 38.4, 446, 38.6, 470, 4.5, M.glass, 3.5); box(g, 38.2, 455, 40.5, 461, 0.4, M.slab, 8.5);
  box(g, 10, 476.4, 34, 482, 0.4, M.slab, 9); [10.5, 22, 33.5].forEach(x => cyl(g, x, 481.5, 0.3, 9, M.steel, 0.24, 8));
  trees(g, [[20, 500, 0.6, 0], [8, 425, 0.45, 0]], 61);
  [[14, 492], [24, 492]].forEach(([x, y]) => { box(g, x - 1.5, y - 3, x + 1.5, y + 3, 0.3, M.wood, 1.4); box(g, x - 1.3, y - 2.8, x + 1.3, y + 2.8, 0.12, M.straw, 1.7); });
  box(g, 30, 512, 38, 520, 8, M.house, 0.24); box(g, 29.6, 511.6, 38.4, 520.4, 0.5, M.slab, 8.24); box(g, 38.4, 514, 38.6, 518, 3.5, M.glass, 3);   // gate guard
  // gate on the highway + apron
  frontGate(g, ga - 1.8, gb + 1.8, 17, UM().rice, 32);
  apron(g, ga - 2, gb + 2, 10);
  // traffic
  truck(g, 78.3, 450, Math.PI, true); truck(g, 91.8, 515, Math.PI, true); tractor(g, 103.3, 505, Math.PI, true, 0); truck(g, 62.6, 505, Math.PI, true);
  truck(g, 50.4, 455, 0, false); tractor(g, 78.3, 520, Math.PI, true, 0);
  person(g, 40, 458, 0.24, M.kurta2); person(g, 18, 488, 0.24, M.kurta3); person(g, 72.5, 452, 0.6);
  tag(g, { x1: 0, y1: 410, x2: 110, y2: F(110) }, RICE_GATE_CARD);
  label(g, 'Rice gate · paddy in, rice out', 62.6, F(62.6) - 2, 23, 'major', 1);
  label(g, 'Waiting lanes', 92, 515, 14, '', 2);
  label(g, 'Weighbridges · in + out', 64, 455, 16, '', 1);
  label(g, 'Paddy purchase office', 22, 458, 15, '', 2);
  const sp = new THREE.Group(); sp.name = 'riceSpine'; g.add(sp);
  tag(sp, null, SPINE_CARD);
  label(sp, 'Rice spine · 24 ft · two-way', 56.6, 140, 1, 'road', 2);
}

// ---------- shops on the highway: 8 shops, G+1, with their own forecourt open to the road ----------
function shops(u) {
  const s = new THREE.Group(); s.name = 'ultraShops'; u.add(s);
  const T0 = 112, NS = 8, W = 11, D = 24, SET = 30, H1 = 12, H2 = 10;
  slab(s, [[110.6, 500], [212.6, 500], [212.6, F(212.6) - 0.3], [110.6, F(110.6) - 0.3]], 0.24, M.concrete);
  for (let i = 0; i < NS; i++) {
    const t = T0 + (i + 0.5) * W, c = at(t, -SET - D / 2);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, H1, D), [M.house, M.house, M.slab, M.slab, M.house, UM().shop]);
    b1.position.copy(P(c[0], c[1], H1 / 2)); b1.rotation.y = ANG; b1.castShadow = true; b1.receiveShadow = true; b1.userData.keep = true; s.add(b1);
    const b2 = new THREE.Mesh(worldBox(W - 0.3, H2, D), [M.house, M.house, M.slab, M.slab, M.house, M.flats]);
    b2.position.copy(P(c[0], c[1], H1 + H2 / 2)); b2.rotation.y = ANG; b2.castShadow = true; b2.receiveShadow = true; b2.userData.keep = true; s.add(b2);
    const cc = at(t, -SET + 2), cn = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, 4), i % 2 ? M.canopyBand : M.trimRed);
    cn.position.copy(P(cc[0], cc[1], 10)); cn.rotation.y = ANG; cn.userData.keep = true; s.add(cn);
  }
  const pa = new THREE.Mesh(new THREE.BoxGeometry(NS * W + 0.6, 3, D + 0.6), M.plaster); const pc = at(T0 + NS * W / 2, -SET - D / 2);
  pa.position.copy(P(pc[0], pc[1], H1 + H2 + 1.5)); pa.rotation.y = ANG; pa.userData.keep = true; s.add(pa);
  const bl = at(T0, -SET - D - 0.4), br = at(T0 + NS * W, -SET - D - 0.4);
  segBox(s, [110.6, 505.3], bl, 1.1, 8, M.brick); segBox(s, br, [212.6, br[1] - 1.5], 1.1, 8, M.brick);     // close the forecourt off behind
  for (let i = 0; i <= NS; i++) { const a = at(T0 + i * W, -2), b = at(T0 + i * W, -SET + 2); segBox(s, a, b, 0.3, 0.05, M.whitePaint, 0.24); }
  [[1, 0x7a1f1f], [2, 0xffffff], [4, 0x2b2f36], [6, 0x9aa3a8]].forEach(([i, col]) => car(s, ...at(T0 + (i + 0.5) * W, -15), ANG + Math.PI, col));
  person(s, ...at(T0 + 3.4 * W, -27), 0.24); person(s, ...at(T0 + 5.2 * W, -26), 0.24, M.kurta3); person(s, ...at(T0 + 7.3 * W, -10), 0.24, M.kurta2);
  apron(s, 112, 208, 0);
  tag(s, null, SHOPS_CARD);
  label(s, 'Shops · 8 (G+1) on the highway', ...at(T0 + NS * W / 2, -SET - D / 2), 27, 'major', 1);
}

// ---------- mosque + drivers' rest area (Extended Land's, 18 ft further east), between the gate yard and the main road ----------
function mosqueBlock(u) {
  const m = new THREE.Group(); m.name = 'ultraMosque'; u.add(m);
  slab(m, [[109.6, 395], [212.6, 395], [212.6, 500], [109.6, 500]], 0.36, M.slab, 0.2);
  [[109.6, 395, 212.6, 396.2], [109.6, 396.2, 110.8, 420], [109.6, 440, 110.8, 500]].forEach(([a, b, c, d]) => box(m, a, b, c, d, 2.2, M.hedge, 0.5));
  const w = new THREE.Group(); w.position.x = UL.mosqueDX; m.add(w);
  mosque(w); restArea(w);
  w.traverse(o => { if (o.name === 'mosque') o.userData.info = MOSQUE_CARD; if (o.name === 'restArea') o.userData.info = REST_CARD; });   // v43: their Ultra cards
  footpath(m, { x1: 208, y1: 405, x2: 212.6, y2: 470 }, ['E']);
  trees(m, [[118, 478, 0.5, 0], [150, 484, 0.45, 0], [190, 476, 0.5, 0], [200, 400, 0.4, 0]], 47);
  person(m, 210, 434, 0.56, M.kurta3);
  label(m, 'Mosque gate from the main road', 211, 434, 9, '', 2);
}

// ---------- rice core: paddy godown on the old drying yard (v45), truck strip, east lane, rice mill hall (10.6 ft east), rice office ----------
function riceCore(u) {
  const c = new THREE.Group(); c.name = 'ultraRiceCore'; u.add(c);
  paddyGodownFront(c, { GD: UL.godownF, apron: roundRectPts(UL.yard, YARD_R), eastDoors: [], card: GODOWN_CARD, trucks: [[79, 300, Math.PI]] });   // v45 (Saad)
  const L = new THREE.Group(); L.name = 'ultraRiceLanes'; c.add(L);
  slabR(L, UL.strip, 0.26, M.concrete);
  slabR(L, { x1: UL.laneE.x1, y1: 12, x2: UL.laneE.x2, y2: 110 }, 0.26, M.concrete);
  slabR(L, { x1: 68.6, y1: 140, x2: 150, y2: 185 }, 0.24, M.concrete);
  slab(L, [[204, 140], [214, 140], [214, 185], [204, 185]], 0.3, M.paver);                             // office forecourt, open to the main road (v46)
  box(L, 68.6, 110.4, 212.6, 110.9, 0.05, M.yellow, 0.26, false);
  arrows(L, [[200.6, 40, 'N'], [200.6, 90, 'N'], [184, 125, 'W'], [126, 125, 'W'], [84, 125, 'W']]);
  freeZone(L, { x1: 72, y1: 143, x2: 124, y2: 182 }, 'Open yard · saila access');                 // v50: east end → the rice office's car park
  truck(L, 193.6, 60, 0, true); truck(L, 152, 115, Math.PI / 2, true); truck(L, 110, 128, Math.PI / 2, false);
  tag(L, null, RICE_LANES_CARD);
  label(L, 'East docks lane · one-way north', 200.6, 66, 3, 'road', 2);
  label(L, 'Truck strip · north docks · one-way west', 140, 132, 3, 'road', 2);
  const h = millHall(c, UL.hallDX, HALL_CARD);
  [138, 168].forEach(x => shutter(h, x, 110, 'N', 12, 14, true, true));                                // 2 more north docks (finished goods)
  const ow = new THREE.Group(); ow.position.set(38, 0, -14); c.add(ow); offices.buildOps(ow);          // rice office → x 150–204 × y 140–181
  ow.traverse(o => { if (o.name === 'offices') o.userData.info = { ...o.userData.info, ...RICE_OFFICE_CARD }; });
  person(c, 208, 152, 0.3, M.kurta2);
  // v50 (Saad): 4 car bays for the rice mill, against the office's west wall at the east end of the open yard; side door from the walkway
  const pk = new THREE.Group(); pk.name = 'ultraRiceParking'; c.add(pk);
  slab(pk, [[128, 143], [148, 143], [148, 182], [128, 182]], 0.27, M.road);
  slab(pk, [[148, 141], [150, 141], [150, 182], [148, 182]], 0.36, M.slab);
  [144.5, 153.5, 162.5, 171.5, 180.5].forEach(y => box(pk, 130, y - .15, 148, y + .15, 0.05, M.whitePaint, 0.28, false));
  [149, 158, 167, 176].forEach(y => box(pk, 145.6, y - 2.5, 146.4, y + 2.5, 0.4, M.yellow, 0.28));
  [[0x7a1f1f, 149], [0xffffff, 167], [0x2b2f36, 176]].forEach(([col, y]) => car(pk, 138, y, Math.PI / 2, col));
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
  truck(hb, 120, -8, -Math.PI / 2, true);
  [['super', HUB_CARD, DRY_CARD], ['cut', HUB_CARD_C, DRY_CARD_C]].forEach(([k, hubCard, dryCard]) => {
    const [yS, yF] = UL.hubYS[k], ym = (yS + yF) / 2, g = only(hb, 'ultraHub_' + k, k);
    const ln = new THREE.Group(); ln.name = 'ultraHubLanes'; g.add(ln);
    arrows(ln, [[100, -10, 'E'], [160, -10, 'E'], [30, 4, 'E']]);
    [UL.hubN, { x1: UL.hubW.x1, y1: yS, x2: UL.hubW.x2, y2: -24 }, { x1: 0.6, y1: yS, x2: 212.6, y2: yF }, { x1: UL.laneE.x1, y1: yS, x2: UL.laneE.x2, y2: -24 }].forEach(r => slabR(ln, r, 0.24, M.concrete));
    slab(ln, [[186, yF], [188.6, yF], [188.6, -25], [186, -25]], 0.26, M.grass);
    slab(ln, [[24, yF], [28, yF], [28, -25], [24, -25]], 0.26, M.grass);
    arrows(ln, [[200.6, -60, 'S'], [200.6, -150, 'S'], [200.6, yF + 25, 'S'], [150, ym, 'W'], [60, ym, 'W'], [12, yF + 25, 'N'], [12, -120, 'N'], [12, -50, 'N']]);
    truck(ln, 200.6, -110, Math.PI, true); truck(ln, 12, k === 'super' ? -170 : -150, 0, false);
    for (let y = -40; y > yS; y -= 80) lamp(ln, 187.8, y, 'E');
    tag(ln, null, hubCard);
    dryingFloor(g, { x1: 28, y1: yF, x2: 186, y2: -25 }, dryCard);                                   // v45 (Saad): all the drying, on the old godown's strip too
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
  tag(bl, null, BELT_CARD);
  label(bl, 'Belt to the saila intake', 44.3, 36, 30, '', 2);
}

// ---------- solar farm (≈690 kWp since v48) + free-range hens, south of the rice hub ----------
function solar(u) {
  const S = UL.solar, sf = new THREE.Group(); sf.name = 'ultraSolar'; u.add(sf);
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
  const hens = [], rh = rng(93);
  for (let i = 0; i < 420; i++) { const x = 8 + rh() * 198, y = -600 + rh() * 285; if (y > -312 || Math.hypot(x - T.x, y - T.y) < FR + 1) continue; hens.push([x, y, 0.7, 0.55, 0.6, 0.8, rh() < 0.6 ? '#f2efe6' : (rh() < .5 ? '#a0522d' : '#c8742f')]); }
  plants(sf, hens, 'ball');
  [[40, 1], [100, 3], [160, 5], [70, 7], [130, 9], [190, 2]].forEach(([x, i]) => {
    const y = -585 + i * 26.5 + 13.25;
    box(sf, x - 5, y - 3.6, x + 5, y + 3.6, 0.5, M.wood, 0); box(sf, x - 4.6, y - 3.2, x + 4.6, y + 3.2, 3, M.wood, 0.5);
    const r1 = box(sf, x - 5.3, y - 3.9, x + 5.3, y + 0.2, 0.3, M.roof, 4.2); r1.rotation.x = 0.5; const r2 = box(sf, x - 5.3, y - 0.2, x + 5.3, y + 3.9, 0.3, M.roof, 4.2); r2.rotation.x = -0.5;
    cyl(sf, x - 12, y, 0.8, 1.6, M.steelBlue, 0, 10); cyl(sf, x + 13, y + 1, 0.6, 1.2, M.trimRed, 0, 10);
  });
  person(sf, 100, -302, 0.1); person(sf, 72, -470, 0.1, M.kurta3);
  tag(sf, S, SOLAR_CARD);
  label(sf, 'Solar farm · ≈690 kWp + hens', 107, -450, 15, 'major', 1);
  label(sf, 'Poultry house · egg room', 33, -303, 12, '', 2);
}

// ---------- v53 (Saad): Ultra Extended Land — the land behind as Extended Land's (cut at the red line, y −394) ----------
// South of the hub's south lane: Extended Land's rice-side smart farm (hedge, 5 high tunnels, greenhouse, packhouse on the farm road,
// cow shed + farmer's house along the south wall), its farm road carried on to a 10 ft gate onto the main road; a fence round the
// roundabout's west side (the rice side stays walled off from the people's road); south of the houses street, a green belt.
function landBehindCut(c) {
  smartFarmWest(c, FARM_W_U_CARD);
  slab(c, [[195, UL.cut + 0.6], [212.6, UL.cut + 0.6], [212.6, -214.4], [195, -214.4]], 0.18, M.grass, -0.05);   // up to the wall along the main road
  slab(c, [[195, -275], [212.6, -275], [212.6, -265], [195, -265]], 0.28, M.concrete);                          // the farm road → the farm gate
  segBox(c, [195, -217.6], [212.6, -217.6], 1.2, 3.2, M.hedge, 0.2);
  const T = UL.round, FR = 35, D = UL.div, dR = Math.sqrt(FR * FR - (D - T.x) ** 2);
  const a0 = Math.atan2(dR, D - T.x), a1 = Math.atan2(-dR, D - T.x) + 2 * Math.PI, arcP = [];
  for (let k = 0; k <= 16; k++) { const a = a0 + (a1 - a0) * k / 16; arcP.push([T.x + FR * Math.cos(a), T.y + FR * Math.sin(a)]); }
  for (let k = 0; k < arcP.length - 1; k++) fenceRun(c, arcP[k], arcP[k + 1]);
  fenceRun(c, arcP[arcP.length - 1], [D, UL.cut + 0.6]);
  slab(c, [[213.8, UL.cut + 0.6], [260, UL.cut + 0.6], [260, -363], [213.8, -363]], 0.2, M.grass);              // round the roundabout's south side
  greenBelt(c, { x1: 260, y1: UL.cut, x2: 440, y2: -363 }, GREEN_BELT_U_CARD);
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
  box(rd, G.x2, 256, G.x2 + .2, 282, 4.5, M.glass, 3.5); box(rd, 386, G.y2, 392, G.y2 + .2, 7, M.wood, 0.22);
  cyl(rd, 422, 306, 0.6, 16, M.steelBlue, 0, 10); strut(rd, [422, 306, 15.4], [430.7, 284, 15.4], 0.6, M.steelBlue); strut(rd, [430.7, 284, 15], [430.7, 284, 6], 0.25, M.steel);
  truck(rd, 430.8, 270, Math.PI, true); truck(rd, 413.2, 268, 0, true);
  [360, 400, 440, 480].forEach((y, i) => truck(rd, 430.8, y, Math.PI, i % 2 === 0));
  person(rd, 404.6, 262, 0.25, M.kurta2);
  tag(rd, null, FLOUR_ROAD_CARD);
  label(rd, 'Flour gate · wheat in, flour out', 421, F(421) - 2, 23, 'major', 1);
  label(rd, 'Flour road · 36 ft · ≈8 trucks queue inside', 422, 470, 2, 'road', 2);
  label(rd, 'Weighbridges · gate house + wheat QC lab', 405, 270, 16, '', 1);
  // apron along the mill's north doors + the yard
  const yd = new THREE.Group(); yd.name = 'ultraFlourYard'; fs.add(yd);
  slabR(yd, UL.apron, 0.24, M.concrete); slabR(yd, UL.flourYard, 0.22, M.concrete);
  box(yd, 278, 134, 278.4, 272, 0.05, M.whitePaint, 0.22, false); box(yd, 316, 134, 316.4, 222, 0.05, M.whitePaint, 0.22, false);
  arrows(yd, [[395, 234, 'W'], [300, 236, 'W'], [297, 205, 'S'], [297, 160, 'S'], [300, 121, 'E'], [370, 121, 'E']], 0.24);
  for (let i = 0; i <= 8; i++) { const y = UL.bays.y1 + i * 15; box(yd, 240.2, y - .25, 278, y + .25, 0.05, M.whitePaint, 0.22, false); }
  box(yd, 241, UL.bays.y1, 241.7, UL.bays.y2, 0.6, M.yellow, 0.22);
  [0, 1, 3, 5, 6].forEach((i, k) => truck(yd, 259, UL.bays.y1 + 7.5 + i * 15, -Math.PI / 2, k % 2 === 0));
  truck(yd, 297, 180, Math.PI, true); truck(yd, 362, 116, -Math.PI / 2, false);
  person(yd, 290, 140, 0.22); person(yd, 320, 104, 0.22, M.kurta3);
  [[280, 133], [380, 133]].forEach(([x, y]) => lamp(yd, x, y, 'S'));
  slab(yd, [[254, 279], [264, 279], [264, 289.4], [254, 289.4]], 0.27, M.paver);                         // v46: landing inside the gate to the head office walk
  box(yd, 264, 281, 380, 281.5, 0.05, M.yellow, 0.23, false); box(yd, 264, 286.5, 380, 287, 0.05, M.yellow, 0.23, false);   // painted walkway to the gate house
  for (let x = 268; x < 378; x += 8) box(yd, x, 283.2, x + 3, 284.8, 0.05, M.whitePaint, 0.23, false);
  slab(yd, [[238, 99], [239.6, 99], [239.6, 148], [238, 148]], 0.25, M.concrete);
  tag(yd, { x1: 239.6, y1: 99, x2: 404, y2: 290 }, FLOUR_YARD_CARD);
  // v50 (Saad): 4 car bays for the flour mill in the apron's dead-end corner in front of the office annex, entered from the main road;
  // bollards on the yard sides keep cars and trucks apart
  const fp = new THREE.Group(); fp.name = 'ultraFlourParking'; fs.add(fp);
  slab(fp, [[239.6, 101], [278, 101], [278, 148], [239.6, 148]], 0.27, M.road);
  slab(fp, [[239.6, 99.1], [278, 99.1], [278, 101], [239.6, 101]], 0.36, M.slab);                           // walkway along the annex
  [241, 250, 259, 268, 277].forEach(x => box(fp, x - .15, 101, x + .15, 119, 0.05, M.whitePaint, 0.28, false));
  [245.5, 254.5, 263.5, 272.5].forEach(x => box(fp, x - 2.5, 102.6, x + 2.5, 103.4, 0.4, M.yellow, 0.28));
  [[0x1f2a44, 245.5], [0xd8d4cc, 263.5]].forEach(([col, x]) => car(fp, x, 111, 0, col));
  const bf = (x, y) => { cyl(fp, x, y, 0.45, 3, M.steelDark, 0.27, 10); cyl(fp, x, y, 0.47, 0.4, M.yellow, 2.5, 10); };
  for (let y = 102; y <= 147; y += 5) bf(279, y);                                                            // ↔ the apron (trucks)
  for (let x = 243; x <= 275; x += 6) bf(x, 148.6);                                                         // ↔ the first truck bay
  box(fp, 240, 133, 246, 133.3, 0.05, M.whitePaint, 0.28, false); box(fp, 240, 124, 246, 124.3, 0.05, M.whitePaint, 0.28, false);   // entry / exit marks
  tag(fp, { x1: 239.6, y1: 99, x2: 278, y2: 148 }, FLOUR_PARK_CARD);
  label(fp, 'Flour office parking · 4 (from the main road)', 259, 128, 4, 'road', 2);
  label(yd, 'Truck bays · 8 (waiting for the docks)', 259, 210, 15, '', 2);
  label(yd, 'Flour despatch docks (north doors)', 330, 104, 18, '', 1);
  label(yd, 'Gate to the head office walk', 259, 284, 9, '', 2);
  // silos 2 × 2 + galleries + elevator + intake pit + bridge conveyor into the mill
  const sg = new THREE.Group(); sg.name = 'ultraSilos'; fs.add(sg);
  const R = 18, H = 46;
  UL.silos.forEach(([x, y]) => {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 1, 1.5, 48), M.slab); f.position.copy(P(x, y, 0.75)); f.receiveShadow = true; sg.add(f);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true), BM().silo); c.position.copy(P(x, y, 1.5 + H / 2)); c.castShadow = true; c.receiveShadow = true; sg.add(c);
    [10, 20, 30, 40].forEach(z => { const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.15, R + 0.15, 0.5, 48, 1, true), M.steel); ring.position.copy(P(x, y, 1.5 + z)); sg.add(ring); });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 0.5, 8, 48), M.stainless); roof.position.copy(P(x, y, 1.5 + H + 4)); roof.castShadow = true; sg.add(roof);
    const lx = x < 355 ? x - R - 0.6 : x + R + 0.6;                                                    // ladder on the outer side
    box(sg, lx - .3, y - .3, lx + .3, y + .3, H + 6, M.steelDark);
    for (let z = 4; z < H; z += 3) box(sg, lx - .3, y - .8, lx + .3, y + .8, 0.15, M.steelDark, z);
    box(sg, x - .6, y - .6, x + .6, y + .6, 2.5, M.steelDark, 1.5 + H + 7.5);
  });
  box(sg, 353.7, 142, 356.3, 252, 2.6, M.steelGreen, 57); railRect(sg, 353.7, 142, 356.3, 252, 59.6, M.railGreen, 'EW');
  [160, 202].forEach(y => box(sg, 334, y - 1.3, 376, y + 1.3, 2.6, M.steelGreen, 57));
  elevator(sg, 346, 251, 66, { platform: 2.5 });
  strut(sg, [346, 251, 67], [355, 250, 59.6], 1.4, M.steelGreen);
  box(sg, 350, 254, 358, 262, 7, M.machineBlue);                                                         // pre-cleaner
  boxR(sg, UL.pit, 0.3, M.steelDark, 0, false);
  for (let x = UL.pit.x1 + 1; x < UL.pit.x2; x += 1.5) box(sg, x - .1, UL.pit.y1 + .5, x + .1, UL.pit.y2 - .5, 0.32, M.steel, 0, false);
  [[334, 222.4], [358, 222.4], [334, 245.6], [358, 245.6]].forEach(([x, y]) => box(sg, x - .35, y - .35, x + .35, y + .35, 18, M.steel));
  const cr = box(sg, 332, 221, 360, 247, 0.4, M.roof, 18.2); cr.rotation.z = 0.03;
  truck(sg, 346, 232, Math.PI / 2, true);
  strut(sg, [355, 142, 58.3], [372, 99.5, 57], 3, M.steelGreen);                                         // bridge conveyor over the apron into the mill
  box(sg, 357.4, 134.6, 358.6, 135.8, 57.4, M.steelGreen);
  tag(sg, { x1: 316, y1: 142, x2: 394, y2: 262 }, SILO_CARD);
  label(sg, 'Wheat silos · 2 × 2 · ≈3,700–4,000 t', 355, 181, 68, 'major', 1);
  label(sg, 'Intake pit', 346, 232, 21, '', 2);
}

// ---------- head office + family apartment (Extended Land's building, same size) turned to face the highway ----------
function headOffice(u) {
  const c = new THREE.Group(); c.name = 'ultraHq'; u.add(c);
  const Q = UL.hq;
  slab(c, [[Q.x1, Q.y1], [Q.x2, Q.y1], [Q.x2, F(Q.x2) - 1.2], [Q.x1, F(Q.x1) - 1.2]], 0.3, M.grass);
  // forecourt: drop-off under the porte-cochère, loop round the island (fountain + flags), drive from the campus gate (24 ft)
  const IS = [[307, 522], [335, 522], [335, 558], [307, 558]];
  slab(c, [[294, 494], [348, 494], [348, 572], [294, 572]], 0.34, M.stone, 0, [IS.slice().reverse()]);
  slab(c, IS, 0.4, M.grass);
  slab(c, [[Q.x1, 534], [294, 534], [294, 558], [Q.x1, 558]], 0.34, M.stone);
  slab(c, [[348, 534], [Q.x2, 534], [Q.x2, 558], [348, 558]], 0.34, M.stone);                          // v46 (Saad): drive from the flour road's gate
  slab(c, [[348, 494], [382, 494], [382, 522], [348, 522]], 0.34, M.asphalt);
  slab(c, [[358, 300], [Q.x2, 300], [Q.x2, 494], [358, 494]], 0.34, M.asphalt);                          // parking aisle (24 ft) + bays
  slab(c, [[286, 352], [358, 352], [358, 367], [286, 367]], 0.34, M.concrete);                          // service yard (generator, chillers)
  cyl(c, 321, 540, 6.5, 0.5, M.stoneDark, 0.3, 32); cyl(c, 321, 540, 5.7, 0.15, M.water, 0.75, 32); cyl(c, 321, 540, 1.1, 4.2, M.stone, 0.3, 16); cyl(c, 321, 540, 2, 0.3, M.stone, 4.5, 16);
  [[331, 532], [331, 528], [331, 524]].forEach(([x, y], i) => { cyl(c, x, y, 0.18, 26, M.fin, 0.4, 8); box(c, x - .05, y - 5.2, x + .05, y - .2, 3.2, [M.tarpGreen, M.whitePaint, M.trimRed][i], 21.5); });
  [[311, 526], [311, 554], [331, 554]].forEach(([x, y]) => box(c, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 1.4, M.hedge, 0.4));
  car(c, 328, 508, Math.PI / 2, 0x111418);
  // campus gate from the main road + sign wall; hedge along the main road
  [[241, 534.6], [241, 557.4]].forEach(([x, y]) => { box(c, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 9, M.stoneDark); box(c, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0.6, M.darkMetal, 9); });
  box(c, 240.6, 561, 242, 583, 5.5, M.stoneDark, 0.3);
  const gs = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), M.hqSign); gs.position.copy(P(240.5, 572, 3.2)); gs.rotation.y = -Math.PI / 2; gs.userData.keep = true; c.add(gs);
  // v46: the same gate on the east, from the flour road (pillars on the wall line, sign on the wall's road face)
  [[403, 534.6], [403, 557.4]].forEach(([x, y]) => { box(c, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 9, M.stoneDark); box(c, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0.6, M.darkMetal, 9); });
  const gE = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), M.hqSign); gE.position.copy(P(403.7, 572, 3.6)); gE.rotation.y = Math.PI / 2; gE.userData.keep = true; c.add(gE);
  car(c, 375, 546, Math.PI / 2, 0x9aa3a8);
  [[290.6, 533.4], [558.6, 561], [583, F(241) - 3]].forEach(([a, b]) => box(c, Q.x1, a, Q.x1 + 1.3, b, 2.6, M.hedge, 0.3));
  // frontage: low stone wall + railing on the highway, the HQ monument sign on the front lawn
  const A = [241.6, F(241.6) - 0.6], B = [402.4, F(402.4) - 0.6];
  segBox(c, A, B, 1.1, 3, M.stone); segBox(c, A, B, 1.4, 0.4, M.stoneDark, 3); panel(c, A, B, 3.4, 3, M.railBlue);
  for (let k = 0; k <= 16; k++) { const x = A[0] + (B[0] - A[0]) * k / 16, y = A[1] + (B[1] - A[1]) * k / 16; box(c, x - .6, y - .6, x + .6, y + .6, 6.6, M.stoneDark); }
  const mc = [321, F(321) - 16], mon = new THREE.Mesh(new THREE.BoxGeometry(30, 7, 1.6), M.stoneDark); mon.position.copy(P(mc[0], mc[1], 3.5)); mon.rotation.y = ANG; mon.castShadow = true; mon.userData.keep = true; c.add(mon);
  const ms = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.5), M.hqSign); ms.position.copy(P(mc[0] + N[0] * 0.9, mc[1] + N[1] * 0.9, 3.6)); ms.rotation.y = FACE; ms.userData.keep = true; c.add(ms);
  // west lawn: reflecting pool along the building, walk, pergola, benches; south lawn; trees
  box(c, 276, 378, 284, 484, 0.5, M.stoneDark); box(c, 277, 379, 283, 483, 0.55, M.water); box(c, 284, 372, 286, 490, 0.6, M.wood);
  slab(c, [[256, 290.6], [262, 290.6], [262, 534], [256, 534]], 0.36, M.slab);                         // v46: walk runs to the gate in the flour-yard wall slab(c, [[262, 428], [276, 428], [276, 434], [262, 434]], 0.36, M.slab);
  [[246, 318], [264, 318], [246, 340], [264, 340]].forEach(([x, y]) => box(c, x - .3, y - .3, x + .3, y + .3, 9, M.wood, 0.3));
  box(c, 244, 316, 266, 342, 0.5, M.wood, 9.3); for (let y = 317; y < 342; y += 2) box(c, 244, y - .15, 266, y + .15, 0.4, M.wood, 9.8);
  [[266, 380], [266, 470], [251, 470]].forEach(([x, y]) => { box(c, x - .6, y - 2.5, x + .6, y + 2.5, 0.3, M.wood, 1.5); box(c, x - .6, y - 2.5, x - .4, y + 2.5, 1.3, M.wood, 1.8); });
  [[268, 304, 272, 318], [268, 336, 272, 350]].forEach(([a, b, cc, d]) => box(c, a, b, cc, d, 0.9, M.flowers, 0.3, false));
  trees(c, [[250, 584, 0.5, 0], [270, 596, 0.45, 0], [372, 612, 0.5, 0], [392, 590, 0.45, 0], [250, 300, 0.45, 0], [300, 300, 0.42, 0], [340, 300, 0.42, 0], [250, 400, 0.4, 0], [250, 500, 0.4, 0], [286, 520, 0.38, 0]], 29);
  // service yard
  box(c, 288, 356.5, 301, 365.5, 7, M.steelDark); box(c, 304, 356.5, 312, 365.5, 6, M.whitePaint); box(c, 315, 356.5, 323, 365.5, 6, M.whitePaint);
  // parking: 20 bays under a shed (VIP + EV nearest the door), the apartment's own door opens onto the aisle
  for (let i = 0; i <= 20; i++) { const y = 302 + i * 9.5; box(c, 382, y - .2, 402, y + .2, 0.05, M.whitePaint, 0.34, false); }
  for (let i = 15; i < 20; i++) { const y = 302 + i * 9.5; box(c, 400.8, y + 4.2, 401.8, y + 5.6, 4.5, M.machineGreen, 0.34); }
  const col = [0x111418, 0xffffff, 0x2b2f36, 0x9aa3a8, 0x1f2a44, 0xd8d4cc, 0x7a1f1f, 0x111418, 0xffffff];
  [1, 2, 4, 7, 9, 12, 15, 16, 18].forEach((i, k) => car(c, 392, 302 + i * 9.5 + 4.75, -Math.PI / 2, col[k]));
  const sh = new THREE.Group(); sh.name = 'ultraParkingShed'; c.add(sh);
  for (let y = 302; y <= 492; y += 19) { cyl(sh, 401.5, y, 0.35, 10, M.fin, 0.34, 10); strut(sh, [401.5, y, 9.9], [383, y, 9.2], 0.45, M.whitePaint); }
  box(sh, 380.5, 300, 402.2, 494, 0.35, M.steelDark, 10.4);
  person(c, 300, 520, 0.34, M.kurta2); person(c, 262, 380, 0.36, M.kurta3); person(c, 360, 470, 0.34);
  // the building: Extended Land's, unchanged, turned 90° so the glass lantern + porte-cochère face the highway
  const hw = new THREE.Group(); hw.name = 'ultraHqTurned'; hw.position.set(108, 0, -794); hw.rotation.y = -Math.PI / 2; c.add(hw);
  const bd = hqBuilding(hw); bd.userData.info = HQ_CARD;
  tag(c, { x1: Q.x1, y1: Q.y1, x2: Q.x2, y2: F(321) }, HQ_GROUNDS_CARD);
  label(c, 'Drop-off · fountain · flags', 321, 540, 8, '', 2);
  label(c, 'Parking shed · 20 bays', 392, 400, 13, '', 2);
  label(c, 'Campus gate', 241, 546, 10, '', 2);
  label(c, 'Gate from the flour road', 400, 546, 10, '', 2);
}

// ---------- behind the flour mill: land kept free, staff flats (30 ft east), 5 houses + corner garden + guard post on the houses street ----------
function backEast(u) {
  const be = new THREE.Group(); be.name = 'ultraBackEast'; u.add(be);
  const fr = new THREE.Group(); fr.name = 'ultraFree'; be.add(fr);
  const FR = UL.free, cx = 338, cy = -116;
  slab(fr, rectPts(FR), 0.18, M.grass, -0.05);
  slab(fr, [[cx - 5, cy - 33], [cx + 5, cy - 33], [cx + 5, cy + 33], [cx - 5, cy + 33]], 0.22, M.straw, -0.02);
  [cy - 29, cy + 29].forEach(y => box(fr, cx - 6, y - .15, cx + 6, y + .15, 0.05, M.whitePaint, 0.2, false));
  [cy - 33, cy + 33].forEach(y => [-0.7, 0, 0.7].forEach(d => cyl(fr, cx + d, y, 0.08, 2.4, M.wood, 0.2, 6)));
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; box(fr, cx + 84 * Math.cos(a) - .5, cy + 84 * Math.sin(a) - .5, cx + 84 * Math.cos(a) + .5, cy + 84 * Math.sin(a) + .5, 0.25, M.whitePaint, 0.13, false); }
  const tl = []; for (let x = 248; x < 434; x += 26) { tl.push([x, -14, 0.5, 0]); tl.push([x + 9, -219, 0.45, 0]); } tl.push([430, -80, 0.45, 0], [430, -150, 0.45, 0]);
  trees(fr, tl, 81);
  [[300, -20], [360, -20], [300, -212], [380, -212]].forEach(([x, y]) => { box(fr, x - 3, y - .6, x + 3, y + .6, 0.3, M.wood, 1.4); box(fr, x - 3, y + .4, x + 3, y + .6, 1.4, M.wood, 1.7); });
  person(fr, cx, cy + 20, 0.2, M.kurta2); person(fr, cx + 2, cy - 30, 0.2); person(fr, cx + 30, cy + 40, 0.2, M.kurta3);
  freeZone(fr, { x1: FR.x1 + 2, y1: FR.y1 + 2, x2: FR.x2 - 2, y2: FR.y2 - 2 }, 'Kept free · flour expansion, more drying or a sports ground');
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
  person(hg, 290, -331.5, 0.5, M.kurta2); person(hg, 362, -331, 0.5);
  tag(hg, { x1: 265.5, y1: -329, x2: 403, y2: -277 }, HOUSES_CARD);
  label(hg, 'Houses · 5 (on the houses street)', 334, -302, 36, 'major', 1);
  cornerGarden(be, 18);
}

// =====================================================================================================================
// cards
const LAND_CARD = {
  name: 'Super Ultra Extended Land · Option A (three gates)', status: 'review', size: '440 ft wide · ≈1,140–1,260 ft from the highway to the back wall', area: '≈526,500 sq ft ≈ 12.1 acres (≈97 kanal) in all · ≈342,000 sq ft ≈ 7.85 acres of it to buy', round: 43,
  notes: 'v53 (Saad): renamed Super Ultra Extended Land — “Ultra Extended Land” is now the same layout on Extended Land’s land behind. v43 (Saad): Option A of the 2D study, chosen, with the main gate moved east so the main road runs straight from the highway to the houses street, the silos set 2 × 2 so they stay clear of it, the head office the same size as in Extended Land and every road at least 24 ft. The land: today’s compound, the fields east of the main road up to the highway (the front piece, ≈74,400 sq ft) and all the land behind (as Super Extended Land, ≈267,500 sq ft). Fixed: the flour mill, the paddy store and the saila plant; everything else is laid out again. Three highway gates, split by product: rice (west), people (middle), flour (east). Rice: gate yard with waiting lanes and two weighbridges → the 24 ft rice spine past the paddy store, the paddy godown, the saila and the boiler → the rice hub behind the hall (the drying floor on a one-way loop); rice trucks load at the hall’s east and north docks. v45 (Saad): as in Extended and Super Extended Land, the paddy godown (one, ≈2,800 t) stands where the drying yard was and all the drying is on the hub’s floor behind (≈37,900 sq ft, the old godown’s strip too), which keeps the front clean; and the roundabout (chowk) at the end of the main road by the houses street (v48: centred on the main road, as in the other lands), with the wall along the main road opened round it. v48: the house by the roundabout is a corner garden (5 houses). Flour: a 36 ft road down the east edge with two weighbridges → the yard with the 2 × 2 silos, intake pit and waiting bays → the north apron → out. People: the main road to the head office on the highway, the mosque, the rice office, the staff flats, 5 houses (v48) and the farms; no truck uses it and a 9 ft wall keeps the rice side apart. Also: 8 shops on the highway with their own forecourt, a solar farm (≈690 kWp since v48) with hens behind the rice hub, the smart farms south of the houses street (as Super Extended Land), and ≈43,000 sq ft behind the flour mill kept free.',
  finance: {
    rows: [
      ['Land to buy (FBR 2024 residential rate, Rs 634–846 per sq ft)', 'Rs 21.7–28.9 cr for ≈342,000 sq ft · the front piece is on the highway and may be valued higher (commercial); get local quotes'],
      ['Build cost (all of it, over several years)', '≈ Rs 55–83 cr, plus the land'],
      ['— roads + truck yards ≈120,000 sq ft of new concrete @ Rs 300–550', 'Rs 3.6–6.6 cr'],
      ['— walls ≈4,200 ft new @ Rs 6,000–9,000 per ft (boundary, the wall along the main road, flour yard + head office)', 'Rs 2.5–3.8 cr'],
      ['— main gate moved east', 'Rs 0.15–0.3 cr'],
      ['— rice gate yard: gate, 2 weighbridges (one moved, one new), cabin island, waiting lanes, paddy purchase office', 'Rs 1.0–1.6 cr'],
      ['— flour gate + road: 2 new weighbridges, gate house + wheat QC lab, guard booth', 'Rs 1.2–2.0 cr'],
      ['— 8 shops (G+1) + forecourt', 'Rs 2.2–3.2 cr'],
      ['— mosque + drivers’ rest area', 'Rs 0.8–1.4 cr'],
      ['— paddy godown ≈2,800 t where the drying yard was, with its belt to the paddy store (v45)', 'Rs 5.05–7.4 cr'],
      ['— drying floor 158 × 240 ft (all the drying, v45) + tipping pit + belt to the saila', 'Rs 1.3–2.4 cr'],
      ['— roundabout (chowk) at the end of the main road (v45)', 'Rs 0.12–0.25 cr'],
      ['— wheat silos 2 × 2 + intake + galleries + bridge conveyor', 'Rs 5–8 cr'],
      ['— head office + family apartment (Extended Land’s building)', 'Rs 17–25 cr'],
      ['— head office grounds (forecourt, parking shed, lawns, highway frontage)', 'Rs 0.8–1.4 cr'],
      ['— staff flats + courtyard', 'Rs 3.6–4.65 cr'],
      ['— 5 houses + corner garden + guard post (v48)', 'Rs 3.7–5.15 cr'],
      ['— solar farm ≈690 kWp + hens', 'Rs 4.95–6.5 cr'],
      ['— smart farms + farmer’s house + cow shed (as Super Extended Land)', 'Rs 1.85–3.2 cr'],
      ['— land kept free (grass, pitch, trees)', 'Rs 0.05–0.1 cr'],
      ['— office car parks: rice 4 bays + flour 4 bays (v50)', 'Rs 0.07–0.13 cr'],
      ['Compared with Ultra Extended Land (v53)', '≈ 2.2 acres more land behind (≈ Rs 6–8 cr at the residential rate) and ≈ Rs 6–8.5 cr more to build: the solar farm + hens, a drying floor ≈11,800 sq ft bigger, the smart farms south of the houses street instead of on the rice side'],
      ['Compared with Super Extended Land', '≈ 1.7 acres more land (the front piece) and ≈ Rs 6–10 cr more to build; 3 highway gates instead of 1 (+ the back gate), 4 weighbridges, no truck on the people’s road, shops on the highway, ≈60 kWp more solar, one house fewer'],
      ['Returns that can be counted', 'solar ≈ Rs 2.4–3.3 cr/yr if the mills use the power by day · shops ≈ Rs 0.25–0.45 cr/yr rent · smart farms ≈ Rs 0.25–0.55 cr/yr · eggs · storage lets you buy at harvest prices'],
    ],
    note: NOTE + ' The rice mill hall and the rice office are the plan’s, only moved (10.6 ft and ≈38 ft east), so no extra cost is counted for them. Phase it: land + walls + the three gates first, then the drying floor + godown before a paddy season, the silos, the head office.',
  },
};
const WALLS_CARD = {
  name: 'Walls · Ultra + Super Ultra Extended Land', status: 'infra', size: '≈4,200 ft new 9 ft brick wall (Super Ultra) · ≈3,770 ft (Ultra) + a low wall with railing on the head office frontage', round: 53,
  notes: 'A 9 ft brick wall with pilasters right round the land (v53: Ultra Extended Land’s back wall is on the red line, y −394, as in Extended Land; Super Ultra’s 214 ft further south), with three gates on the highway (rice, main, flour) and the existing houses + farms gate on the east. v53, Ultra: the wall along the main road runs on south past the rice hub (gate at the hub’s south lane, 24 ft, about 140 ft north of the roundabout) and the smart farm (a 10 ft farm gate at its road) to the roundabout, where a fence round its west side closes the farm off. Inside, in Super Ultra, a 9 ft wall along the west side of the main road keeps rice trucks and people apart from the roundabout to the paddy godown (v51: none south of the roundabout, between the smart farm and the solar farm, which has its own fence; a 24 ft sliding gate into the rice hub’s south lane just north of the roundabout), open along the rice office’s front (v46; was a door) (v45: it opens round the roundabout at the south end of the main road, where the solar farm’s fence takes over); past the mosque and the shops it drops to a low wall with a railing, with the mosque’s gateway open to the main road. The flour yard is walled off from the main road (v46: open beside the mill’s north apron — v50: the flour office’s car park, bollards to the yard) and the head office (v46: one pedestrian gate to the head office’s walk; and a gate from the flour road into the head office forecourt); a 3 ft kerb wall runs along the flour road, open where trucks turn into the yard. The shops’ forecourt is open to the highway.',
  finance: { rows: [['Build cost', 'Rs 2.5–3.8 cr Super Ultra · Rs 2.25–3.4 cr Ultra (in the land cards)'], ['— ≈4,200 ft (Super Ultra) or ≈3,770 ft (Ultra) of 9 ft wall @ Rs 6,000–9,000 per ft', 'Rs 2.5–3.8 cr · Rs 2.25–3.4 cr'], ['— head office frontage: low stone wall + railing ≈165 ft', 'in the head office grounds']], note: NOTE } };
const MAIN_GATE_CARD = {
  name: 'Main gate (people) · moved east', status: 'new', size: '24 ft clear between the pillars (x 214–238)', round: 43,
  notes: 'v43 (Saad): moved from x 195–220 to x 214–238, so the main road runs dead straight from the highway to the houses street. Only people use it: staff, visitors, the head office, the family, the mosque, the rice office, the flats and houses, the farms. Same gate as before: 19 ft pillars, arch beam with the name board, open steel leaves, a boom barrier and a guard room just inside (on the head office lawn, window onto the road), a CCTV/light pole and a painted speed breaker.',
  finance: { rows: [['Build cost', 'Rs 0.15–0.3 cr'], ['— pillars, beam, name board, leaves, boom, guard room, apron to the road', 'Rs 0.15–0.3 cr']], note: NOTE } };
const MAIN_ROAD_CARD = {
  name: 'Main road (people only) · Ultra Extended Land', status: 'infra', size: '24 ft × ≈950 ft, straight (x 214–238) + the houses street 24 ft × 202 ft', round: 43,
  notes: 'Straight from the main gate to the houses street, where it ends in the roundabout (v51: a sliding gate into the rice hub just north of it — v53: in Ultra Extended Land ≈140 ft north, where the hub’s shorter loop has its south lane, with a 10 ft gate to the rice-side smart farm’s road between — so tractor-trolleys from the villages can come in by the houses + farms gate and the roundabout straight to the drying floor; the only stretch a rice vehicle uses) (v45, as in Extended Land) and the houses street goes east to the houses + farms gate (south of it: the smart farms in Super Ultra, a green belt in Ultra). No trucks: paddy, rice, wheat and flour each have their own gate and road. Along it: the campus gate of the head office, the mosque’s gateway, the rice office’s open front (v46), the flour office’s car park on the mill’s north apron (v46/v50), the flour mill’s office annex, the free land, the flats’ courtyard gate and the houses. Street lights every 80 ft, 5 ft footpaths on both sides of the houses street. The flour mill’s packing hall has two west doors onto this road: in Ultra they are for people and forklifts only (flour leaves by the north docks).',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card']], note: NOTE } };
const RICE_GATE_CARD = {
  name: 'Rice gate yard · paddy in, rice out', status: 'new', size: 'Gate 36 ft · yard ≈110 × 135 ft', round: 43,
  notes: 'The rice mill’s own gate on the highway (x 44.6–80.6). In: trucks and tractor-trolleys turn left inside the gate into three waiting lanes (≈5 trucks or ≈8 trolleys inside the walls), are called one at a time onto the in-scale, sampled by the probe, and turn onto the rice spine. Out: up the spine’s west half, over the out-scale, out of the gate. The weighbridge cabin stands on an island between the two scales with windows onto both; traffic lights and booms at both scales. West of the spine: the paddy purchase office (farmers’ counter, cash, washrooms) with a shade tree and charpais, and the gate guard’s booth. Drivers walk across to the rest area and the mosque.',
  finance: { rows: [['Build cost', 'Rs 1.0–1.6 cr'], ['— gate, booms, lights, guard booth, apron', 'Rs 0.1–0.2 cr'], ['— 2 pit weighbridges (move the existing one + 1 new 80 t) + cabin island', 'Rs 0.5–0.75 cr'], ['— waiting lanes + yard paving ≈9,000 sq ft', 'Rs 0.27–0.5 cr'], ['— paddy purchase office ≈1,150 sq ft', 'Rs 0.13–0.2 cr']], note: NOTE } };
const SPINE_CARD = {
  name: 'Rice spine (two-way, 24 ft)', status: 'infra', size: '24 ft × ≈570 ft (x 44.6–68.6), from the rice gate to the rice hub', round: 43,
  notes: 'The rice side’s one road, past every rice stop in order: the paddy store’s five doors (trucks unload from the northbound lane), the paddy godown (v45, where the drying yard was: trucks stand on its apron by the west doors), the saila plant, the hall’s intake and the boiler, then into the rice hub and its drying floor. Traffic keeps left: southbound on the east half, northbound on the west half. The belt galleries from the saila bins (27 ft) and the husk belt (17 ft) cross over it; the paddy belt from the drying floor runs along its west edge at 25 ft, and the godown’s belt crosses it at ≈18 ft into the paddy store.',
  finance: { rows: [['Build cost', 'in “roads + truck yards” on the land card']], note: NOTE } };
const SHOPS_CARD = {
  name: 'Shops on the highway · 8 (G+1)', status: 'new', size: '8 shops ≈ 11 × 24 ft, ≈88 ft of frontage · forecourt ≈30 ft deep', area: '≈4,200 sq ft built (2 floors)', round: 43,
  notes: 'Between the rice gate and the main gate (v43: ≈100 ft of frontage, more than the ≈85 ft in the 2D sketch, because the main gate moved east). Ground-floor shops with roller shutters and canopies (tyres, lubricants, a dhaba / karahi, your own rice + flour counter), first-floor stores or offices. Their own forecourt for parking, open to the highway, so customers never come inside the compound; the wall behind them closes them off from the mosque and the gate yard.',
  finance: { rows: [['Build cost', 'Rs 2.2–3.2 cr'], ['— shops ≈4,200 sq ft @ Rs 5,000–7,000', 'Rs 2.1–2.95 cr'], ['— forecourt ≈4,000 sq ft paving', 'Rs 0.12–0.22 cr'], ['Rent (estimate)', '≈ Rs 25,000–45,000 a month each → ≈ Rs 0.25–0.45 cr a year']], note: NOTE } };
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
  name: 'Paddy godown · ≈2,800 t (where the drying yard was) · Ultra Extended Land', status: 'new', size: '116 × 196 ft · 24 ft eaves · clear span', area: '≈22,700 sq ft', round: 45,
  notes: 'v45 (Saad): one godown, as in Extended and Super Extended Land, on the old drying yard so the front stays clean — the v43 godown in the rice hub (≈2,900 t) is gone and all the drying is on the hub’s floor. Same building as the other two lands, set 20 ft further east (x 88–204) because the rice spine runs along its west side: four doors on the west, where trucks stand on the old yard’s concrete beside the spine, and one at each end; none on the east (the wall and the people’s road). Bags in two lines each side of a central forklift aisle. A bag-tipping hopper in the south-west corner feeds an enclosed belt over the spine at ≈18 ft into the paddy store’s intake, and on to the saila.',
  storage: { capacity: '≈ 2,600–2,900 t of bags', rows: [['Capacity', '≈ 2,600–2,900 t of bagged paddy'], ['Bags', '≈ 65,000–72,000 × 40 kg'], ['With the paddy store', '≈ 3,500–3,800 t of paddy on site']] },
  finance: { rows: [['Build cost', 'Rs 5.05–7.4 cr'], ['— PEB shed ≈22,700 sq ft @ Rs 2,000–2,900 incl. floor, doors, lights', 'Rs 4.55–6.6 cr'], ['— hopper + belt over the spine into the paddy store', 'Rs 0.1–0.2 cr'], ['— fire hydrants, fumigation sheets, pallets', 'Rs 0.4–0.6 cr']], note: NOTE } };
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
  notes: 'The flour mill’s own gate at the east end of the frontage and a 36 ft road down the east edge to the mill’s north apron. Wheat trucks and empty flour trucks come in on the east half, weigh on the in-scale (≈340 ft inside the gate, so ≈8 trucks queue inside the walls, never on the highway), the probe samples the wheat, and they turn into the yard. Out on the west half over the out-scale. Gate house by the scales: weighbridge cabin + wheat QC lab. A guard booth on a median island just inside the gate.',
  finance: { rows: [['Build cost', 'Rs 1.2–2.0 cr'], ['— 2 new 80 t pit weighbridges', 'Rs 0.7–0.9 cr'], ['— gate house (cabin + QC lab) ≈840 sq ft + probe', 'Rs 0.25–0.45 cr'], ['— gate, booms, booth, island', 'Rs 0.1–0.2 cr'], ['— road paving', 'in “roads + truck yards” on the land card']], note: NOTE } };
const FLOUR_YARD_CARD = {
  name: 'Flour yard + north apron (despatch docks)', status: 'new', size: 'Yard 164 × 156 ft · apron 164 × 35 ft', area: '≈31,300 sq ft', round: 43,
  notes: 'One-way: in from the flour road along the intake lane (wheat tips into the pit), south down the aisle past 8 waiting bays, east along the north apron, where trucks side-load at the wheat godown’s two north doors, then north up the flour road and out. v46 (Saad): the apron is open to the main road from the mill’s corner to the first truck bay; v50: that corner is the flour office’s car park (4 bays, entered from the main road, bollards to the apron and the truck bays), and a pedestrian gate in the north wall joins the head office’s walk, with a painted walkway to the gate house. Wheat now comes in bulk to the silos, so the wheat godown becomes the flour despatch godown (bags conveyed from the packing hall). The bridge conveyor from the silos crosses over the apron into the mill’s cleaning floor.',
  finance: { rows: [['Build cost', 'Rs 1.0–1.7 cr'], ['— ≈31,300 sq ft heavy concrete @ Rs 300–550', 'Rs 0.94–1.7 cr'], ['— conveyor from packing to the north docks', 'Rs 0.05–0.1 cr']], note: NOTE } };
const SILO_CARD = {
  name: 'Wheat silos · 2 × 2 (Ultra Extended Land)', status: 'new', size: '4 × 36 ft dia × 46 ft, in two rows of two', area: '≈1,020 sq ft footprint each', round: 43,
  notes: 'v43 (Saad: “3 silos, smaller silos or parallel silos to keep the line straight”): the same four silos as Super Extended Land, set 2 × 2 in the east half of the flour yard so the main road stays straight. Covered intake pit north of them (trucks tip from the intake lane), a 66 ft bucket elevator + pre-cleaner, a top gallery at 57 ft between the two rows with arms over each silo, and a bridge conveyor from the gallery over the apron into the mill’s cleaning floor.',
  storage: { capacity: '≈ 3,700–4,000 t of wheat', rows: [['Capacity', '≈ 3,700–4,000 t, ≈ 930–1,000 t per silo'], ['Days of grinding', '≈ 1–2 months at 60–100 t a day']] },
  finance: { rows: [['Build cost', 'Rs 5–8 cr'], ['— 4 silos with foundations', 'Rs 4.1–6.8 cr'], ['— intake pit, pre-cleaner, elevator, galleries, bridge conveyor', 'Rs 0.9–1.2 cr']], note: NOTE } };
const HQ_CARD = {
  name: 'Head office + family apartment · Ultra Extended Land', status: 'new', size: '126 × 66 ft · G+2 · 14 ft floors (same as Extended Land)', area: '≈24,200 sq ft built (office ≈8,300 · apartment ≈15,900)', round: 43,
  notes: 'Extended Land’s building, the same size and rooms (Saad), turned so the glass lantern and the porte-cochère face the highway: offices on the ground floor, the family’s two-floor apartment above with its own door onto the parking aisle, roof terrace. The building’s long glass side looks west over the reflecting pool and the lawn to the main road.',
  finance: { rows: [['Build cost', 'Rs 17–25 cr'], ['— office (ground) ≈8,300 sq ft @ Rs 6,000–9,000', 'Rs 5.0–7.5 cr'], ['— apartment (1st + 2nd) ≈15,900 sq ft @ Rs 7,000–10,000', 'Rs 11.1–15.9 cr'], ['— lift, BMS, generator, chillers', 'Rs 0.9–1.6 cr']], note: NOTE } };
const HQ_GROUNDS_CARD = {
  name: 'Head office grounds on the highway', status: 'new', size: '162 ft of highway frontage (x 240–402) · ≈300 ft deep', area: '≈51,000 sq ft', round: 43,
  notes: 'The front piece between the main road and the flour road. Campus gate from the main road (24 ft drive) and, v46 (Saad), the same gate + drive from the flour road on the east (for anyone coming in by the flour gate), both to a drop-off loop round an island with a fountain and three flagpoles, under the porte-cochère. 20 parking bays under a shed along the east side (VIP + EV chargers nearest the door), the apartment’s own door on the aisle. Reflecting pool, walk, pergola and benches on the west lawn; service yard (generator, chillers) behind the building. On the highway: a low stone wall with a railing and a stone name sign on the front lawn, so the head office is seen from the road. Walls to the flour yard (south) and the flour road (east); v46: a pedestrian gate from the west walk into the flour yard (the only way between the head office and the flour yard), and the east gate onto the flour road.',
  finance: { rows: [['Build cost', 'Rs 0.8–1.4 cr (grounds only)'], ['— forecourt, 2 drives, aisle + bays ≈19,300 sq ft paving', 'Rs 0.38–0.65 cr'], ['— parking shed over 20 bays', 'Rs 0.25–0.45 cr'], ['— lawns, pool, pergola, trees, lights, frontage wall + railing, sign', 'Rs 0.2–0.35 cr']], note: NOTE } };
const FREE_CARD = {
  name: 'Land kept free behind the flour mill', status: 'free', size: '196 × 220 ft', area: '≈43,000 sq ft (≈1 acre)', round: 43,
  notes: 'Between the flour mill and the wall in front of the staff flats, open to the main road. Kept free for the flour mill to grow (more silos, a second mill line), more drying, or a sports ground for the staff; until then grass, shade trees and a cricket pitch.',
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
const MOSQUE_CARD = {
  name: 'Mosque · Ultra Extended Land', status: 'new', size: '24 × 34 ft hall + verandah + courtyard', area: '≈1,000 sq ft covered · courtyard ≈380 sq ft', round: 43,
  notes: 'Extended Land’s mosque, 18 ft further east, between the rice gate yard and the main road. Its gateway opens through the low wall onto the main road, so staff and visitors come in from the people’s side; drivers waiting at the rice gate walk across from the rest area next door. Prayer hall with the mihrab on the west (qibla) wall, a green dome and four small corner domes, arched verandah, marble courtyard, minaret by the main road, wuzu under a canopy and washrooms.',
  finance: { rows: [['Build cost', 'Rs 0.6–1.0 cr'], ['— hall + verandah + dome ≈1,000 sq ft @ Rs 4,500–7,000', 'Rs 0.45–0.7 cr'], ['— minaret', 'Rs 0.06–0.12 cr'], ['— wuzu, washrooms, courtyard, gateway', 'Rs 0.08–0.18 cr']], note: NOTE } };
const REST_CARD = {
  name: 'Drivers’ rest area · Ultra Extended Land', status: 'new', size: '36 × 50 ft', area: '≈1,800 sq ft (shed ≈930)', round: 43,
  notes: 'Next to the mosque, a few steps from the rice gate’s waiting lanes: an open-sided shed with charpais, benches and fans, a chai stall and a cold-water cooler, for truck and trolley drivers waiting to weigh or unload. The paved yard behind the shops (≈100 × 30 ft) is extra room for them.',
  finance: { rows: [['Build cost', 'Rs 0.2–0.4 cr'], ['— shed, chai stall, cooler, charpais, benches', 'Rs 0.13–0.23 cr'], ['— paving of the mosque + rest area yard ≈10,800 sq ft', 'Rs 0.07–0.17 cr']], note: NOTE } };
const RICE_OFFICE_CARD = {
  name: 'Rice mill operations office · Ultra Extended Land',
  notes: 'v43: the plan’s office (same rooms, 54 × 41 ft, 2 storeys) set ≈38 ft east and 14 ft north, between the truck strip and the drying yard (v45: the paddy godown), with its east door onto a small forecourt; v46 (Saad): the wall is open along the office’s front, so it faces the main road (bollards at both ends of the forecourt keep trucks on the rice side), and staff and visitors reach it from the people’s side while the despatch and weighbridge clerks look out over the rice yard. Ground: rice QC lab, store-keeper + spares, despatch + weighbridge clerks, reception, washrooms; first: meeting / training, staff canteen, production + shift, mill manager, prayer, records.',
  finance: { rows: [['Build cost', 'Rs 2.2–2.9 cr (as in the plan, moved)'], ['— 4,430 sq ft over 2 floors @ Rs 5,000–6,500', 'Rs 2.2–2.9 cr'], ['Fit-out (desks, IT, CCTV)', 'Rs 0.1–0.2 cr extra']], note: NOTE },
};

// v53 (Saad): Ultra Extended Land — the three-gate layout on Extended Land's land behind (cut at the red line)
const LAND_CARD_C = {
  name: 'Ultra Extended Land · Option A on Extended Land’s land behind', status: 'review', size: '440 ft wide · ≈920–1,045 ft from the highway to the back wall (on the red line)', area: '≈432,400 sq ft ≈ 9.9 acres (≈79 kanal) in all · ≈247,800 sq ft ≈ 5.7 acres of it to buy', round: 53,
  notes: 'v53 (Saad): the flow of the three-gate layout (Option A, until v52 “Ultra Extended Land”, now Super Ultra) on the land behind that Extended Land buys — cut at the red line (y −394). So it is to Extended Land what Super Ultra is to Super Extended Land: the same land behind plus the front piece up to the highway (≈74,400 sq ft). The same three highway gates — rice (west), people (middle), flour (east) — rice gate yard, spine, paddy godown where the drying yard was, flour road, yard and 2 × 2 silos, head office, mosque, shops, rice office, flats, 5 houses + corner garden and the roundabout, exactly as in Super Ultra. Behind, as in Extended Land: the rice hub’s loop ends at a south lane on Extended Land’s truck lane (y −214..−190), so the drying floor is 158 × 165 ft (≈26,100 sq ft); the hub gate onto the main road is at that lane. South of it, behind a hedge, Extended Land’s smart farm on the rice side (5 high tunnels, the greenhouse, the packhouse + cold room on a farm road with its own 10 ft gate onto the main road, control room, reservoir, cow shed and the farmer’s house); a fence round the roundabout’s west side keeps it off the people’s road. South of the houses street, a green belt. No solar farm.',
  finance: {
    rows: [
      ['Land to buy (FBR 2024 residential rate, Rs 634–846 per sq ft)', 'Rs 15.7–21 cr for ≈247,800 sq ft · the front piece is on the highway and may be valued higher (commercial); get local quotes'],
      ['Build cost (all of it, over several years)', '≈ Rs 49–75 cr, plus the land'],
      ['— roads + truck yards ≈116,000 sq ft of new concrete @ Rs 300–550', 'Rs 3.5–6.4 cr'],
      ['— walls ≈3,770 ft new @ Rs 6,000–9,000 per ft (boundary on the red line, the wall along the main road, flour yard + head office)', 'Rs 2.25–3.4 cr'],
      ['— main gate, rice gate yard, flour gate + road, shops, mosque + rest area', 'Rs 5.35–8.5 cr (as Super Ultra)'],
      ['— paddy godown ≈2,800 t where the drying yard was', 'Rs 5.05–7.4 cr'],
      ['— drying floor 158 × 165 ft (all the drying) + tipping pit + belt to the saila', 'Rs 0.95–1.8 cr'],
      ['— roundabout (chowk)', 'Rs 0.12–0.25 cr'],
      ['— wheat silos 2 × 2 + intake + galleries + bridge conveyor', 'Rs 5–8 cr'],
      ['— head office + family apartment, and its grounds', 'Rs 17.8–26.4 cr'],
      ['— staff flats + courtyard', 'Rs 3.6–4.65 cr'],
      ['— 5 houses + corner garden + guard post', 'Rs 3.7–5.15 cr'],
      ['— smart farm on the rice side (as Extended Land) + farmer’s house + cow shed', 'Rs 1.35–2.45 cr'],
      ['— green belt south of the houses street', 'Rs 0.03–0.06 cr'],
      ['— land kept free, office car parks', 'Rs 0.12–0.23 cr'],
      ['Compared with Super Ultra Extended Land', '≈ 2.2 acres less land to buy (≈ Rs 6–8 cr less at the residential rate) and ≈ Rs 6–8.5 cr less to build: no solar farm (≈ Rs 2.3–3.2 cr a year of power it would have saved), a drying floor ≈11,800 sq ft smaller, the smart farm on the rice side instead of south of the houses street; the same three gates, flow and buildings'],
      ['Compared with Extended Land', '≈ 1.7 acres more land (the front piece on the highway): three highway gates instead of one (+ the back gate), 4 weighbridges, no truck on the people’s road, shops on the highway, the head office on the highway; ≈4,400 sq ft less drying floor (the hub’s loop runs round it)'],
      ['Returns that can be counted', 'shops ≈ Rs 0.25–0.45 cr/yr rent · smart farm ≈ Rs 0.15–0.35 cr/yr · storage lets you buy at harvest prices'],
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

