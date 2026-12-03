// v28 — the land behind the mill (proposed purchase): the fields south of the compound's south wall, the same width as the
// compound (x 0–440) and ≈608 ft deep, measured on Saad's Google Maps screenshot (50 m scale bar, solar shed checks out at 138 ft).
// The mill's main road runs on to the far end; two existing village streets end at the east edge and become a back gate and a
// residents' / farms' gate. Five blocks: back gate + weighbridge 2 · rice side (paddy godown, drying floor, belt to the saila) ·
// flour side (wheat silos, truck bays, wall, then 8 houses on the second street) · solar farm · smart farms.
// Everything new carries userData.back (menu toggle "Land behind"); today's trees on the land carry userData.backOff (context.js).
import * as THREE from 'three';
import { M, T, P, box, slab, slabR, segBox, cyl, label, tag, trees, truck, car, person, tractor, strut, plants, solarArray,
  waterTank, rng, gableShed, shutter, railRect, elevator, hopper, mergeByMaterial } from '../lib.js';

export const BACK = {
  land: { x1: 0, y1: -608, x2: 440, y2: 0 },
  road: { x1: 195, y1: -608, x2: 220, y2: 0 },               // main road carried on (24 ft + 0.5 ft green each side)
  linkA: { x1: 220, y1: -68, x2: 440, y2: -44 },              // to the existing street that ends at the east edge (centre y ≈ −56)
  linkC: { x1: 220, y1: -358, x2: 440, y2: -334 },            // to the second existing street (centre y ≈ −346)
  gateStrip: { x1: 220, y1: -44, x2: 440, y2: 0 },            // block 1
  rice: { x1: 0, y1: -290, x2: 195, y2: 0 },                  // block 2
  godown: { x1: 8, y1: -265, x2: 108, y2: -25 },
  dryFloor: { x1: 114, y1: -265, x2: 193, y2: -25 },
  flourYard: { x1: 220, y1: -276, x2: 440, y2: -68 },         // block 3
  bays: { x1: 226, y1: -274, x2: 436, y2: -234 },
  houses: { x1: 220, y1: -334, x2: 440, y2: -277 },
  solar: { x1: 0, y1: -608, x2: 195, y2: -290 },              // block 4
  farms: { x1: 220, y1: -608, x2: 440, y2: -358 },            // block 5 (was the staff colony in the 4 Dec sketch)
};
const ROUND = 28;
const NOTE = 'Planning estimate at Dec 2026 prices (±40 % until quotations). Land not included (see the card for the whole land).';

let _bm = null;
function BM() {
  if (_bm) return _bm;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const sign = (l1, l2, bg, fg, w = 1024, h = 160) => std({ map: tex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 56px sans-serif'; x.fillText(l1, w / 2, l2 ? h * 0.36 : h / 2); if (l2) { x.font = 'bold 36px sans-serif'; x.fillText(l2, w / 2, h * 0.77); } }) });
  const silo = T.silo.clone(); silo.repeat.set(38, 4.6); silo.needsUpdate = true;
  _bm = {
    backSign: sign('MASHALLAH RICE MILL  ·  AL-SADIQ FLOUR MILLS', 'BACK GATE  ·  TROLLEYS  ·  WHEAT  ·  STAFF', '#1f4f7a', '#ffffff'),
    farmSign: sign('STAFF HOUSES  ·  SMART FARMS', '', '#2f6b45', '#ffffff', 1024, 110),
    packSign: sign('SMART FARMS  ·  PACKHOUSE', '', '#2f6b45', '#ffffff', 1024, 110),
    silo: std({ color: 0xd9dcdf, map: silo, metalness: 0.55, roughness: 0.35 }),
    fence: new THREE.MeshStandardMaterial({ color: 0x8f989e, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 }),
    pad: std({ color: 0xb48a4f, roughness: 0.95 }),
    fan: std({ color: 0x24282c, metalness: 0.4 }),
    mulch: std({ color: 0x222426, roughness: 0.8 }),
    coco: std({ color: 0xe9e6dc, roughness: 0.8 }),
    screen: std({ color: 0x0b2a1c, emissive: 0x2bd47a, emissiveIntensity: 0.5 }),
    film: new THREE.MeshStandardMaterial({ color: 0xf4f6f4, transparent: true, opacity: 0.42, roughness: 0.35, side: THREE.DoubleSide, depthWrite: false }),
    lamp: std({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 0.7 }),
  };
  return _bm;
}

// 9 ft brick wall with plaster coping and pilasters every ~20 ft (same as the compound wall)
function wall(parent, a, b, h = 9) {
  segBox(parent, a, b, 1.1, h, M.brick); segBox(parent, a, b, 1.5, 0.6, M.plaster, h);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.floor(L / 20));
  for (let i = 1; i < k; i++) { const t = i / k, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; box(parent, x - 0.9, y - 0.9, x + 0.9, y + 0.9, h + 0.8, M.brick); }
}
function lamp(parent, x, y, face = 'E', h = 22) {
  cyl(parent, x, y, 0.3, h, M.steel, 0, 8);
  const d = { E: [1, 0], W: [-1, 0], N: [0, 1], S: [0, -1] }[face];
  box(parent, Math.min(x, x + d[0] * 4) - .25, Math.min(y, y + d[1] * 4) - .25, Math.max(x, x + d[0] * 4) + .25, Math.max(y, y + d[1] * 4) + .25, 0.4, M.steelDark, h - 0.4);
  box(parent, x + d[0] * 4 - 0.8, y + d[1] * 4 - 0.5, x + d[0] * 4 + 0.8, y + d[1] * 4 + 0.5, 0.35, BM().lamp, h - 0.8);
}
function road(parent, r, alongY) {
  slabR(parent, r, 0.25, M.road);
  if (alongY) { slabR(parent, { ...r, x2: r.x1 + 0.5 }, 0.3, M.grass); slabR(parent, { ...r, x1: r.x2 - 0.5 }, 0.3, M.grass); }
  const n = Math.floor((alongY ? r.y2 - r.y1 : r.x2 - r.x1) / 14.5), cx = (r.x1 + r.x2) / 2, cy = (r.y1 + r.y2) / 2;
  for (let i = 0; i < n; i++) {
    if (alongY) { const y = r.y2 - 8 - i * 14.5; box(parent, cx - .25, y - 4, cx + .25, y + 4, 0.06, M.whitePaint, 0.25, false); }
    else { const x = r.x1 + 8 + i * 14.5; box(parent, x - 4, cy - .25, x + 4, cy + .25, 0.06, M.whitePaint, 0.25, false); }
  }
}

export function build(scene) {
  const g = new THREE.Group(); g.name = 'backLand'; scene.add(g);
  const on = new THREE.Group(); on.name = 'backLandNew'; on.userData.back = true; g.add(on);
  const ctx = new THREE.Group(); ctx.name = 'backContext'; g.add(ctx);              // existing streets + houses east of the land (there today)
  existingSurroundings(ctx);

  // ground + whole-land card
  const ground = new THREE.Group(); on.add(ground);
  slabR(ground, BACK.land, 0.1, M.soil, -0.1);
  tag(ground, BACK.land, LAND_CARD);

  // perimeter wall with the two gates on the existing streets; opening in the compound's south wall
  const walls = new THREE.Group(); walls.name = 'backWalls'; on.add(walls);
  wall(walls, [0, -0.6], [0, -608]); wall(walls, [0, -608], [440, -608]);
  wall(walls, [440, -608], [440, -358]); wall(walls, [440, -334], [440, -68]); wall(walls, [440, -44], [440, -0.6]);
  southOpening(walls);
  roadsAndLinks(on);
  backGate(on);
  riceBlock(on);
  flourBlock(on);
  housesRow(on);
  solarFarm(on);
  smartFarms(on);
  mergeByMaterial(on);
  return g;
}

// ---------- existing village streets east of the land (rough, ≈12 ft) and a few houses (there today) ----------
function existingSurroundings(ctx) {
  const st = [[440, -62, 652, -50], [646, -720, 658, 30], [455, -264, 646, -252], [440, -352, 646, -340], [412, -720, 424, -612]];
  st.forEach(([a, b, c, d]) => slab(ctx, [[a, b], [c, b], [c, d], [a, d]], 0.15, M.gravel, -0.05));
  label(ctx, 'Existing street → village + Jokalian Rd', 560, -56, 1, 'road', 2);
  label(ctx, 'Existing street', 545, -346, 1, 'road', 2);
  const H = [[560, -530, 598, -495, 11], [604, -528, 640, -488, 21], [566, -585, 600, -548, 11], [606, -592, 640, -552, 21], [470, -632, 505, -604, 11], [520, -640, 552, -610, 11]];
  H.forEach(([x1, y1, x2, y2, h], i) => {
    box(ctx, x1, y1, x2, y2, h, i % 2 ? M.house : M.plaster); box(ctx, x1 - .3, y1 - .3, x2 + .3, y2 + .3, 2.4, M.plaster, h);
    waterTank(ctx, x2 - 5, y2 - 5, h + 2.4);
    segBox(ctx, [x1 - 6, y1 - 8], [x2 + 6, y1 - 8], 0.75, 5, M.brick); segBox(ctx, [x1 - 6, y1 - 8], [x1 - 6, y2 + 2], 0.75, 5, M.brick); segBox(ctx, [x2 + 6, y1 - 8], [x2 + 6, y2 + 2], 0.75, 5, M.brick);
  });
  const r = rng(281), tl = [];
  for (let y = -600; y < -80; y += 34) tl.push([-34 - r() * 8, y, 1, r() < 0.5 ? 1 : 0]);          // tree line along the west fields
  for (let x = 470; x < 640; x += 46) { tl.push([x, -74 - r() * 4, 0.9, 0]); tl.push([x + 12, -232 - r() * 6, 0.8, 0]); }
  [[540, -470], [622, -460], [500, -540], [680, -380], [690, -120], [700, -560]].forEach(([x, y]) => tl.push([x, y, 1, 0]));
  trees(ctx, tl, 77);
}

// ---------- opening in the compound's south wall, where the main road carries on (the wall piece is in context.js, flag backOff) ----------
function southOpening(parent) {
  const og = new THREE.Group(); parent.add(og);
  [195, 220].forEach(x => { box(og, x - 1.4, -1.4, x + 1.4, 1.4, 13, M.brick); box(og, x - 1.7, -1.7, x + 1.7, 1.7, 0.8, M.plaster, 13); });
  const leaf = (x, y, ang) => { const l = new THREE.Mesh(new THREE.BoxGeometry(11.5, 8, 0.35), M.steelGreen); l.geometry.translate(5.75, 4, 0); l.position.copy(P(x, y, 0.5)); l.rotation.y = ang; l.castShadow = true; og.add(l); };
  leaf(196.4, -1.4, -Math.PI / 2 - 0.15); leaf(218.6, -1.4, -Math.PI / 2 + 0.15);                                // leaves swung open towards the back land
  tag(og, null, { name: 'Opening in the south wall (v28)', status: 'new', size: '25 ft, gated', round: ROUND,
    notes: 'The compound’s south wall opens where the main road meets it, so the main road carries straight on into the land behind. The old weighbridge at the end of the main road is removed with it (it would block the road), so weighbridge 2 at the back gate does all the weighing. Gate: two 13 ft brick pillars and steel leaves, normally open in the day. Traffic: loads from the back gate are weighed on the way in, come north through here and turn west into the one-way back lane (behind the rice mill hall) as before. Trucks and trolleys from the front gate drive down the main road, out through here, east along the link, round through the flour yard and back west over weighbridge 2, then north through here into the back lane. Dispatch trucks weigh out the same way and leave by either gate.',
    finance: { rows: [['Build cost', 'Rs 0.08–0.15 cr'], ['— break the wall, pillars, steel leaves, road joint', 'Rs 0.05–0.1 cr'], ['— fill the old weighbridge pit and pave the road over it', 'Rs 0.03–0.05 cr']], note: NOTE } });
}

// ---------- roads ----------
function roadsAndLinks(on) {
  const rg = new THREE.Group(); rg.name = 'backRoads'; on.add(rg);
  road(rg, { x1: 195, y1: -608, x2: 220, y2: 0 }, true);
  road(rg, BACK.linkA, false); road(rg, BACK.linkC, false);
  for (let y = -40; y > -600; y -= 80) lamp(rg, 194.2, y, 'E');
  [300, 400].forEach(x => { lamp(rg, x, -43.4, 'S'); lamp(rg, x, -333.4, 'S'); });
  const ag = new THREE.ShapeGeometry(new THREE.Shape([[-1.2, -4], [1.2, -4], [1.2, 0], [3, 0], [0, 4.5], [-3, 0], [-1.2, 0]].map(([a, b]) => new THREE.Vector2(a, b)))); ag.rotateX(-Math.PI / 2);
  [[330, -62, 'W'], [250, -62, 'W'], [290, -50, 'E'], [213.5, -20, 'N'], [201.5, -20, 'S'], [186, 8, 'W']].forEach(([x, y, d]) => { const a = new THREE.Mesh(ag, M.whitePaint); a.position.copy(P(x, y, 0.28)); a.rotation.y = { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 }[d]; rg.add(a); });
  label(rg, 'Main road carried on · 24 ft', 207.5, -440, 1, 'road', 2);
  label(rg, 'Link to the existing street', 300, -56, 1, 'road', 2);
  label(rg, 'Second street (houses + farms)', 300, -346, 1, 'road', 2);
  tag(rg, null, { name: 'Roads + walls on the land behind (v28)', status: 'infra', size: 'Main road 24 ft × 608 ft · 2 links 24 ft × 220 ft', round: ROUND,
    notes: 'The mill’s main road (x 195–220) runs straight on from the south wall to the far end of the land. Its line falls almost on an old field edge, so little crop land is lost. Two links run east from it to the two village streets that already end at the east edge: the first (≈56 ft behind the wall) is the back gate, the second (≈346 ft behind) is the gate for the houses and the smart farms. A 9 ft brick wall with pilasters closes the west, south and east sides (≈1,610 ft), plus a 220 ft wall behind the flour truck bays. Street lights every 80 ft. Concrete roads like the rest of the compound.',
    finance: { rows: [['Build cost', 'Rs 2.0–3.4 cr'], ['— roads ≈25,800 sq ft @ Rs 300–550 (main road extension + 2 links)', 'Rs 0.77–1.42 cr'], ['— perimeter wall ≈1,610 ft + wall behind the truck bays 220 ft @ Rs 6,000–9,000 per ft', 'Rs 1.1–1.65 cr'], ['— drainage, street lights, cabling', 'Rs 0.15–0.3 cr']], note: NOTE + ' The two gates are on their own cards.' } });
}

// ---------- block 1: back gate on the existing street + weighbridge 2 + trolley waiting lane ----------
function backGate(on) {
  const bg = new THREE.Group(); bg.name = 'backGate'; on.add(bg);
  const S = BACK.gateStrip;
  slabR(bg, S, 0.22, M.concrete);
  // gate: pillars, beam + name board facing the street, leaves open inward, guard room, boom
  [-68, -44].forEach(y => { box(bg, 438.2, y - 1.8, 441.8, y + 1.8, 17, M.brick); box(bg, 437.8, y - 2.2, 442.2, y + 2.2, 1, M.plaster, 17); });
  box(bg, 439.3, -66, 440.7, -46, 3.4, M.plaster, 13.6);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(20, 3), BM().backSign); sg.position.copy(P(440.75, -56, 15.3)); sg.rotation.y = Math.PI / 2; bg.add(sg);
  const leaf = (x, y, ang) => { const l = new THREE.Mesh(new THREE.BoxGeometry(10.5, 8, 0.35), M.steelGreen); l.geometry.translate(5.25, 4, 0); l.position.copy(P(x, y, 0.5)); l.rotation.y = ang; l.castShadow = true; bg.add(l); };
  leaf(438.2, -66.2, Math.PI + 0.25); leaf(438.2, -45.8, Math.PI - 0.25);
  box(bg, 424, -40, 436, -30, 9, M.house); box(bg, 423.6, -40.4, 436.4, -29.6, 0.6, M.slab, 9); box(bg, 430, -40.2, 434, -40, 4, M.glass, 3.5);
  box(bg, 435.5, -67.5, 436.8, -66.2, 4, M.yellow); for (let i = 0; i < 4; i++) box(bg, 435.8, -66 + i * 2.6, 436.3, -63.4 + i * 2.6, 0.4, i % 2 ? M.whitePaint : M.trimRed, 3.6);
  // weighbridge 2: 80 t pit-type platform in the inbound (south) lane, cabin on the flour-yard side
  const pf = { x1: 360, y1: -67, x2: 420, y2: -57 };
  slab(bg, [[pf.x1, pf.y1], [pf.x2, pf.y1], [pf.x2, pf.y2], [pf.x1, pf.y2]], 0.42, M.steel);
  box(bg, pf.x1, pf.y2, pf.x2, pf.y2 + 0.6, 0.8, M.yellow); box(bg, pf.x1, pf.y1 - 0.6, pf.x2, pf.y1, 0.8, M.yellow);
  for (let x = pf.x1 + 10; x < pf.x2; x += 10) box(bg, x - .15, pf.y1 + .2, x + .15, pf.y2 - .2, 0.47, M.steelDark, 0, false);
  box(bg, 404, -82, 416, -71, 10, M.cabin); box(bg, 403, -83, 417, -70, 0.5, M.trimRed, 10); box(bg, 406, -70.1, 414, -69.9, 4, M.glass, 4);
  truck(bg, 390, -62, Math.PI / 2, true);
  // trolley waiting lane: tractor-trolleys parked nose-out along the wall
  [236, 252, 268, 284, 300, 316].forEach((x, i) => { if (i !== 3) tractor(bg, x, -30, Math.PI, true, 0); });
  for (let x = 228; x <= 324; x += 16) box(bg, x - .2, -40, x + .2, -2, 0.05, M.whitePaint, 0.22, false);
  // drivers' shed (charpais, tea), washrooms
  [[368, -20], [383, -20], [398, -20], [368, -4], [383, -4], [398, -4]].forEach(([x, y]) => box(bg, x - .3, y - .3, x + .3, y + .3, 10, M.steel));
  const rf = box(bg, 366, -22, 400, -2, 0.4, M.roof, 10.3); rf.rotation.x = -0.04;
  [[372, -12], [380, -12], [390, -12]].forEach(([x, y]) => { box(bg, x - 1.6, y - 3, x + 1.6, y + 3, 1.8, M.wood); });
  box(bg, 394, -18, 399, -8, 3.2, M.wood); cyl(bg, 396.5, -10, 0.8, 1.2, M.steel, 3.2, 10);
  box(bg, 368, -40, 382, -28, 9, M.brick); box(bg, 367.6, -40.4, 382.4, -27.6, 0.5, M.slab, 9);
  person(bg, 376, -14, 0.22, M.kurta2); person(bg, 386, -10, 0.22); person(bg, 430, -50, 0.22, M.kurta3);
  label(bg, 'Back gate', 440, -56, 22, 'major', 1);
  label(bg, 'Weighbridge 2', 390, -62, 14, '', 2);
  label(bg, 'Trolley waiting lane', 272, -20, 12, '', 2);
  tag(bg, { x1: 220, y1: -68, x2: 442, y2: 0 }, { name: 'Back gate + weighbridge 2 (v28)', status: 'new', size: 'Gate 24 ft on the existing street · strip 220 × 44 ft', area: 'Waiting lane ≈9,700 sq ft', round: ROUND,
    notes: 'The back gate stands where the existing village street ends at the east edge of the land, ≈56 ft behind the south wall. Farmers’ tractor-trolleys and wheat trucks come in from the village side and Jokalian Road instead of queuing on the Sargodha–Gujrat Road. Weighbridge 2: the compound’s only weighbridge once the land is built (the old one at the end of the main road would block the road, so its scale moves here). Pit-type, in the westbound lane just inside the gate, with its cabin on the flour-yard side. Loads from the back are weighed on the way in, then go west along the link and north through the opening in the south wall into the one-way loop, or straight to the paddy godown or the wheat intake. Loads from the front gate come down the main road, east along the link’s other lane, turn round through the flour yard and cross the scale westbound. Trolley waiting lane: 6–8 tractor-trolleys can wait off the street along the south wall. Drivers’ shed with charpais and a tea counter, washrooms, guard room at the gate. To check: the street runs past houses and looks ≈12–15 ft wide, fine for trolleys and staff; loaded 20–40 t trucks may need it widened, or keep heavy trucks on the front gate.',
    finance: { rows: [['Build cost', 'Rs 0.6–1.05 cr (moving the existing scale)'], ['— pit + approach slabs, lift + re-install the existing scale, recalibration', 'Rs 0.11–0.22 cr'], ['— a new 80 t scale instead (if the old load cells are tired)', '+ Rs 0.35–0.45 cr'], ['— gate pillars, leaves, name board, guard room, boom', 'Rs 0.12–0.2 cr'], ['— waiting-lane paving ≈9,700 sq ft @ Rs 300–550', 'Rs 0.29–0.53 cr'], ['— drivers’ shed + washrooms', 'Rs 0.06–0.1 cr']], note: NOTE } });
}

// ---------- block 2: rice side — paddy godown, drying floor, belt to the saila intake ----------
function riceBlock(on) {
  const B = BACK.rice, G = BACK.godown, D = BACK.dryFloor;
  const rb = new THREE.Group(); rb.name = 'backRice'; on.add(rb);
  slab(rb, [[0, -25], [195, -25], [195, -0.6], [0, -0.6]], 0.22, M.concrete);                 // north lane (to the godown's north door + belt)
  slab(rb, [[0, -290], [195, -290], [195, -265], [0, -265]], 0.22, M.concrete);                // south lane
  slab(rb, [[0, -265], [8, -265], [8, -25], [0, -25]], 0.25, M.grass);
  // ---- godown: 100 × 240 ft PEB, 24 ft eaves, ridge north–south, doors east onto the drying floor + both ends
  const gd = new THREE.Group(); gd.name = 'paddyGodown'; rb.add(gd);
  gableShed(gd, G, { eave: 24, rise: 8, wall: M.cladWhite, roof: M.roofWhite, trim: M.trimRed, cut: true, frames: 24, axis: 'y' });
  [[108, -85, 'E'], [108, -148, 'E'], [108, -211, 'E'], [58, -25, 'N'], [58, -265, 'S']].forEach(([x, y, f]) => shutter(gd, x, y, f, 14, 16, true, true));
  const stack = (x1, y1, x2, y2, h) => { box(gd, x1, y1, x2, y2, 0.5, M.pallet, 0.3); box(gd, x1 + .2, y1 + .2, x2 - .2, y2 - .2, h, M.bags, 0.8); };
  const cols = [[11, 30], [33, 52], [64, 83], [86, 105]];
  const rows = [[-52, -28], [-79, -55], [-115, -91], [-142, -118], [-178, -154], [-205, -181], [-241, -217], [-262, -244]];
  const hs = [13, 14.5, 12, 14, 15, 13, 14.5, 12.5];
  rows.forEach(([y1, y2], i) => cols.forEach(([x1, x2], j) => { if (i === 0 && j === 1) return; stack(x1, y1, x2, y2, hs[(i + j) % hs.length]); }));
  box(gd, 40, -36, 52, -27, 3.5, M.steelGreen, 0.3); hopper(gd, 46, -31.5, 3.8, 10, 7, 2, 2, 0.01, M.steelDark);   // bag-tipping hopper by the north door
  person(gd, 55, -40, 0.3); person(gd, 60, -120, 0.3, M.kurta2);
  tag(gd, G, GODOWN_CARD);
  label(gd, 'Paddy godown · ≈2,900 t', 58, -145, 34, 'major', 1);
  // ---- drying floor
  const df = new THREE.Group(); df.name = 'dryingFloor'; rb.add(df);
  slabR(df, D, 0.3, M.concrete);
  box(df, D.x1, D.y1, D.x1 + 1, D.y2, 0.35, M.steelDark, 0, false); box(df, D.x2 - 1, D.y1, D.x2, D.y2, 0.35, M.steelDark, 0, false);   // drains
  [[117, 127, -255, -35], [131, 141, -255, -35], [145, 155, -255, -60], [159, 169, -200, -35], [173, 183, -255, -120]].forEach(([x1, x2, y1, y2]) => box(df, x1, y1, x2, y2, 0.35, M.paddy, 0.3, false));
  [[150, -50], [178, -80], [164, -230]].forEach(([x, y]) => { box(df, x - 4, y - 6, x + 4, y + 6, 2.6, M.paddy, 0.3); box(df, x - 4.4, y - 6.4, x + 4.4, y + 6.4, 0.3, M.tarp, 2.9); });
  person(df, 136, -100, 0.3, M.kurta, true); person(df, 122, -180, 0.3, M.kurta3, true); person(df, 150, -150, 0.3, M.kurta2, true);
  tractor(df, 186, -150, 0, true, 0.35);
  tag(df, D, DRY_CARD);
  label(df, 'Drying floor', 153, -145, 4, 'major', 1);
  // ---- belt: bucket elevator by the north door → enclosed gallery at 25 ft over the back lane and up the west lane → chute into the saila's intake elevator
  const bl = new THREE.Group(); bl.name = 'paddyBelt'; rb.add(bl);
  box(bl, 45.5, -32, 46.5, -16, 1, M.steelDark, 0.6);                                          // screw from the hopper through the wall
  elevator(bl, 46, -14, 30);
  box(bl, 45.6, -14, 47.4, 84, 2.4, M.steelGreen, 25);
  [-4, 24, 54].forEach(y => { box(bl, 43.6, y - .4, 44.4, y + .4, 24.4, M.steelDark); box(bl, 43.6, y - .35, 47.4, y + .35, 0.6, M.steelDark, 24.4); });
  strut(bl, [46.5, 83.5, 25.5], [40, 91.5, 6], 1.3, M.steelGreen);
  tag(bl, null, BELT_CARD);
  label(bl, 'Belt to the saila intake', 46, 40, 30, '', 2);
}

// ---------- block 3: flour side — 4 wheat silos, intake, bridge conveyor to the mill, truck bays, wall behind them ----------
function flourBlock(on) {
  const Y = BACK.flourYard;
  const fb = new THREE.Group(); fb.name = 'backFlour'; on.add(fb);
  slabR(fb, Y, 0.22, M.concrete);
  // ---- silos
  const sg = new THREE.Group(); sg.name = 'wheatSilos'; fb.add(sg);
  const XS = [252, 299, 346, 393], SY = -122, R = 18, H = 46;
  XS.forEach(x => {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 1, 1.5, 48), M.slab); f.position.copy(P(x, SY, 0.75)); f.receiveShadow = true; sg.add(f);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true), BM().silo); c.position.copy(P(x, SY, 1.5 + H / 2)); c.castShadow = true; c.receiveShadow = true; sg.add(c);
    [10, 20, 30, 40].forEach(z => { const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.15, R + 0.15, 0.5, 48, 1, true), M.steel); ring.position.copy(P(x, SY, 1.5 + z)); sg.add(ring); });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 0.5, 8, 48), M.stainless); roof.position.copy(P(x, SY, 1.5 + H + 4)); roof.castShadow = true; sg.add(roof);
    box(sg, x - .3, SY - R - 0.9, x + .3, SY - R - 0.3, H + 6, M.steelDark);                      // ladder spine on the south side
    for (let z = 4; z < H; z += 3) box(sg, x - .8, SY - R - 0.8, x + .8, SY - R - 0.5, 0.15, M.steelDark, z);
    box(sg, x - .6, SY - .6, x + .6, SY + .6, 2.5, M.steelDark, 1.5 + H + 7.5);
  });
  box(sg, 234, -123.3, 430, -120.7, 2.6, M.steelGreen, 57);                                     // top conveyor gallery
  railRect(sg, 234, -123.3, 430, -120.7, 59.6, M.railGreen, 'SN');
  elevator(sg, 430, -122, 66, { platform: 2.5 });
  box(sg, 432, -136, 438, -128, 7, M.machineBlue);                                               // pre-cleaner
  // intake pit + canopy, truck tipping
  slab(sg, [[412, -160], [428, -160], [428, -148], [412, -148]], 0.3, M.steelDark);
  for (let x = 413; x < 428; x += 1.5) box(sg, x - .1, -159.5, x + .1, -148.5, 0.32, M.steel, 0, false);
  [[410, -166], [430, -166], [410, -142], [430, -142]].forEach(([x, y]) => box(sg, x - .35, y - .35, x + .35, y + .35, 18, M.steel));
  const cr = box(sg, 408, -168, 432, -140, 0.4, M.roof, 18.2); cr.rotation.z = 0.03;
  truck(sg, 420, -176, Math.PI, true);
  // bridge conveyor from the elevator head over the link road and the bran store into the mill's cleaning floor
  strut(sg, [430, -118, 64], [410, 29, 56], 3, M.steelGreen);
  [[-74, 420.2, 61.8], [-22, 415.1, 58.9]].forEach(([y, x, z]) => { box(sg, x - .6, y - .6, x + .6, y + .6, z - 1.5, M.steelGreen); });
  tag(sg, { x1: 234, y1: -176, x2: 438, y2: -104 }, SILO_CARD);
  label(sg, 'Wheat silos · 4 × ≈950 t', 322, -122, 66, 'major', 1);
  // ---- truck bays + wall behind them
  const tb = new THREE.Group(); tb.name = 'flourBays'; fb.add(tb);
  const BY = BACK.bays;
  for (let i = 0; i <= 14; i++) { const x = BY.x1 + i * 15; box(tb, x - .25, BY.y1, x + .25, BY.y2, 0.05, M.whitePaint, 0.22, false); }
  box(tb, BY.x1, BY.y1 + 0.5, BY.x2, BY.y1 + 1.2, 0.6, M.yellow, 0.22);                         // wheel stops
  [1, 3, 4, 7, 9, 12].forEach(i => truck(tb, BY.x1 + i * 15 + 7.5, -254, 0, i % 3 === 0));
  wall(tb, [220.4, -276.5], [439.4, -276.5]);
  person(tb, 300, -228, 0.22); person(tb, 345, -226, 0.22, M.kurta2);
  tag(tb, { x1: 220, y1: -277, x2: 440, y2: -180 }, BAYS_CARD);
  label(tb, 'Flour truck bays · 14', 331, -254, 16, 'major', 1);
  label(tb, 'Wall behind the bays', 331, -276.5, 11, '', 2);
}

// ---------- 8 houses on the second street, backing onto the wall behind the truck bays ----------
function housesRow(on) {
  const hg = new THREE.Group(); hg.name = 'staffHouses'; on.add(hg);
  const N = 8, PW = 27.5, YF = -334, YH = -319, YR = -285, YB = -277.1;     // front wall · house front · house back · back wall
  const faces = [M.plaster, M.brickFace, M.house, M.plaster, M.brickFace, M.house, M.plaster, M.brickFace];
  const colors = [0xd8d4cc, 0x2b2f36, 0x9a2a2a, 0xffffff, 0x6d7a86, 0xd8d4cc, 0x1f3a5f, 0xe2e2e2];
  const treeL = [];
  segBox(hg, [220.4, YF], [220.4, YB], 0.75, 6, M.brick);
  for (let i = 0; i < N; i++) {
    const x0 = 220 + i * PW, x1 = x0 + PW, fm = faces[i];
    slab(hg, [[x0 + .5, YF], [x0 + 12, YF], [x0 + 12, YH], [x0 + .5, YH]], 0.3, M.concrete);            // driveway under the car porch
    slab(hg, [[x0 + 12, YF], [x1 - .5, YF], [x1 - .5, YH], [x0 + 12, YH]], 0.3, M.grass);                // front lawn
    slab(hg, [[x0 + .5, YR], [x1 - .5, YR], [x1 - .5, YB], [x0 + .5, YB]], 0.3, M.concrete);             // back courtyard
    if (i > 0) segBox(hg, [x0, YF], [x0, YB], 0.75, 6, M.brick);
    // front boundary wall with a car gate
    box(hg, x0 + 12, YF, x1 - .4, YF + .75, 4.5, M.plaster); box(hg, x0 + 12, YF - .1, x1 - .4, YF + .85, 0.4, M.slab, 4.5);
    box(hg, x0 + .4, YF, x0 + 1.4, YF + 1, 6.5, M.plaster); box(hg, x0 + 11, YF, x0 + 12, YF + 1, 6.5, M.plaster);
    box(hg, x0 + 1.4, YF + .2, x0 + 11, YF + .55, 6, M.steelDark);
    // ground floor + first floor (set back 3 ft over a front balcony), slab band, car porch
    box(hg, x0 + .75, YH, x1 - .75, YR, 11, fm);
    box(hg, x0 + .45, YH - .3, x1 - .45, YR + .3, 0.7, M.slab, 10.8);
    box(hg, x0 + .75, YH + 3, x1 - .75, YR, 10.4, fm, 11.5);
    box(hg, x0 + 12, YH - .1, x1 - 1, YH + .2, 3.4, M.glassRail, 11.5);
    box(hg, x0 + 1, YF + 1, x0 + 11.5, YH, 0.5, M.slab, 10); [[x0 + 1.6, YF + 1.6], [x0 + 10.9, YF + 1.6]].forEach(([x, y]) => box(hg, x - .3, y - .3, x + .3, y + .3, 10, M.steelDark));
    // windows + door + balcony door (south face), rear windows
    box(hg, x0 + 3, YH - .25, x0 + 9.5, YH, 4.5, M.glass, 3); box(hg, x0 + 14, YH - .25, x0 + 17, YH, 7.2, M.wood, 0.3); box(hg, x0 + 19, YH - .25, x1 - 2.5, YH, 4.5, M.glass, 3);
    box(hg, x0 + 3, YH + 2.75, x0 + 10, YH + 3, 5, M.glass, 13.5); box(hg, x0 + 14, YH + 2.75, x1 - 3, YH + 3, 7.2, M.glass, 11.6);
    box(hg, x0 + 4, YR, x0 + 10, YR + .25, 4, M.glass, 3); box(hg, x0 + 4, YR, x0 + 10, YR + .25, 4, M.glass, 14);
    // roof: parapet, stair room, water tank, solar, AC
    [[x0 + .75, YH + 3, x1 - .75, YH + 3.6], [x0 + .75, YR - .6, x1 - .75, YR], [x0 + .75, YH + 3, x0 + 1.35, YR], [x1 - 1.35, YH + 3, x1 - .75, YR]].forEach(([a, b, c, d]) => box(hg, a, b, c, d, 3, M.plaster, 21.9));
    box(hg, x1 - 9.5, -297, x1 - 1.5, -287, 8, M.plaster, 21.9); box(hg, x1 - 9.8, -297.3, x1 - 1.2, -286.7, 0.4, M.slab, 29.9);
    waterTank(hg, x1 - 5.5, -292, 30.3);
    solarArray(hg, x0 + 8.5, -306, 23.6, 13, 7.5, 0.2, 0);
    box(hg, x0 + 3, -290, x0 + 6.2, -288.6, 2.2, M.whitePaint, 21.9);
    if (i % 3 !== 2) car(hg, x0 + 6.2, -326.2, 0, colors[i]);
    if (i % 2 === 0) treeL.push([x0 + 7, -281, 0.4, 0]);
    if (i % 2) { cyl(hg, x0 + 3, -281, 0.12, 7, M.steel, 0.3, 6); cyl(hg, x1 - 3, -281, 0.12, 7, M.steel, 0.3, 6); box(hg, x0 + 3, -281.05, x1 - 3, -280.95, 0.05, M.whitePaint, 7); }
  }
  trees(hg, treeL, 31);
  person(hg, 262, -337, 0.25, M.kurta2); person(hg, 352, -338, 0.25);
  tag(hg, BACK.houses, HOUSES_CARD);
  label(hg, 'Houses · 8 (behind the truck bays)', 330, -302, 36, 'major', 1);
}

// ---------- block 4: ground-mount solar farm (≈640 kWp), fenced ----------
function solarFarm(on) {
  const S = BACK.solar;
  const sf = new THREE.Group(); sf.name = 'solarFarm'; on.add(sf);
  slabR(sf, S, 0.12, M.gravel, -0.02);
  for (let i = 0; i < 11; i++) {
    const yc = -585 + i * 26.5;
    solarArray(sf, 97.5, yc, 5.3, 171, 15.6, 0.35, 0);
    for (let x = 14; x <= 182; x += 14) { box(sf, x - .2, yc - 6.6, x + .2, yc - 6.2, 2.8, M.steel); box(sf, x - .2, yc + 6.2, x + .2, yc + 6.6, 8, M.steel); }
  }
  const fp = [[4, -604], [191, -604], [191, -294], [4, -294]];
  for (let k = 0; k < 4; k++) {
    const a = fp[k], b = fp[(k + 1) % 4];
    if (k === 1) { [[a, [191, -330]], [[191, -318], b]].forEach(([p, q]) => fenceRun(sf, p, q)); continue; }   // gate onto the main road
    fenceRun(sf, a, b);
  }
  box(sf, 166, -307, 186, -297, 10, M.brick); box(sf, 165.6, -307.4, 186.4, -296.6, 0.5, M.slab, 10);   // inverter room
  box(sf, 150, -306, 160, -298, 7, M.steelDark); for (let x = 151; x < 160; x += 1.5) box(sf, x - .2, -306.6, x + .2, -297.4, 6, M.steel);   // transformer
  cyl(sf, 20, -298, 3, 6, M.tarpGreen, 0, 14);                                                      // washing-water tank
  person(sf, 60, -300, 0.1);
  tag(sf, S, SOLAR_CARD);
  label(sf, 'Solar farm · ≈640 kWp', 97.5, -450, 14, 'major', 1);
}
function fenceRun(parent, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const pg = new THREE.PlaneGeometry(L, 7); const m = new THREE.Mesh(pg, BM().fence); m.position.set((a[0] + b[0]) / 2, 3.5, -(a[1] + b[1]) / 2); m.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); m.userData.keep = true; parent.add(m);
  const n = Math.max(1, Math.round(L / 10));
  for (let i = 0; i <= n; i++) { const t = i / n; const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; box(parent, x - .2, y - .2, x + .2, y + .2, 7.5, M.steelDark); }
}

// ---------- block 5: smart farms (replaces the staff colony of the 4 Dec sketch) ----------
function smartFarms(on) {
  const F = BACK.farms;
  const sm = new THREE.Group(); sm.name = 'smartFarms'; on.add(sm);
  slabR(sm, F, 0.18, M.grass, -0.05);
  [[326, -604, 336, -358], [222, -464, 438, -452], [222, -556, 438, -548], [222, -372, 438, -360]].forEach(([a, b, c, d]) => slab(sm, [[a, b], [c, b], [c, d], [a, d]], 0.25, M.gravel));
  // gate on the second street
  [-358, -334].forEach(y => { box(sm, 438.6, y - 1.4, 441.4, y + 1.4, 11, M.brick); box(sm, 438.3, y - 1.7, 441.7, y + 1.7, 0.7, M.plaster, 11); });
  const fs = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.2), BM().farmSign); fs.position.copy(P(440.8, -346, 9.6)); fs.rotation.y = Math.PI / 2; sm.add(fs);
  box(sm, 439.3, -357, 440.7, -335, 1.2, M.plaster, 8.4);
  // two smart greenhouses (gutter-connected, 4 spans each, fan-pad cooled), 6 high tunnels, packhouse + cold room, control room, water
  const gA = greenhouse(sm, { x1: 226, y1: -452, x2: 326, y2: -372 }, 4, 'tomato');
  const gB = greenhouse(sm, { x1: 336, y1: -452, x2: 434, y2: -372 }, 4, 'mixed');
  for (let i = 0; i < 6; i++) highTunnel(sm, 233 + i * 34.5 + 12, -548 + 2, -464 - 2, ['capsicum', 'cucumber', 'strawberry', 'capsicum', 'chilli', 'cucumber'][i]);
  // packhouse + cold room
  box(sm, 226, -600, 280, -568, 14, M.cladWhite); box(sm, 225.5, -600.5, 280.5, -567.5, 0.6, M.slab, 14);
  shutter(sm, 240, -568, 'N', 10, 10, true); box(sm, 260, -568.25, 266, -568, 8, M.steelDark, 0.3);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), BM().packSign); ps.position.copy(P(253, -567.7, 12)); sm.add(ps);
  solarArray(sm, 253, -584, 15.6, 48, 22, 0.15, 0);
  for (let k = 0; k < 3; k++) box(sm, 270 + k * 3, -601.5, 272 + k * 3, -600, 3, M.whitePaint, 4);     // cold-room condensers
  // control room (climate + fertigation computer), RO + fertigation skid, reservoir, weather station, compost
  box(sm, 286, -596, 312, -574, 10, M.brick); box(sm, 285.6, -596.4, 312.4, -573.6, 0.5, M.slab, 10);
  box(sm, 290, -574.25, 308, -574, 5, M.glass, 3); box(sm, 296, -574.4, 302, -574.25, 2.4, BM().screen, 4.5);
  cyl(sm, 306, -585, 0.2, 9, M.steel, 10.5, 6);
  box(sm, 316, -596, 324, -580, 5, M.steelBlue); [[318, -578], [321, -578], [324, -578]].forEach(([x, y], k) => cyl(sm, x, y, 1.1, 4, [M.whitePaint, M.tarpGreen, M.steelBlue][k], 0, 12));
  cyl(sm, 352, -584, 14, 6, M.concrete, 0, 40); const wd = new THREE.Mesh(new THREE.CircleGeometry(13.3, 40), M.water); wd.rotation.x = -Math.PI / 2; wd.position.copy(P(352, -584, 5.8)); sm.add(wd);
  cyl(sm, 378, -580, 0.25, 18, M.steel, 0, 8); box(sm, 375, -580.2, 381, -579.8, 0.2, M.steel, 16); box(sm, 380.4, -581, 381.6, -579, 1.2, M.whitePaint, 14);
  cyl(sm, 375, -580, 0.6, 0.6, M.whitePaint, 16.2, 8); box(sm, 377.2, -579.2, 378.8, -578.2, 1.8, M.solar, 10);
  for (let k = 0; k < 4; k++) { box(sm, 394 + k * 11, -600, 403 + k * 11, -576, 2.5, M.wood, 0.2); box(sm, 394.4 + k * 11, -599.6, 402.6 + k * 11, -576.4, 0.4, M.bedSoil, 2.4); }
  person(sm, 331, -500, 0.25, M.kurta3); person(sm, 300, -565, 0.25, M.kurta2); person(sm, 240, -560, 0.25);
  car(sm, 300, -560, Math.PI / 2, 0xffffff);
  tag(sm, F, FARMS_CARD);
  label(sm, 'Smart farms', 330, -412, 28, 'major', 1);
  label(sm, 'Smart greenhouse A · tomatoes', 276, -440, 22, '', 2);
  label(sm, 'Smart greenhouse B · cucumber + lettuce', 385, -440, 22, '', 2);
  label(sm, 'High tunnels · 6', 330, -506, 16, '', 2);
  label(sm, 'Packhouse + cold room', 253, -584, 22, '', 2);
  label(sm, 'Control room · fertigation', 299, -585, 14, '', 2);
  return [gA, gB];
}

// gutter-connected multi-span greenhouse: arched film roofs (ridges north–south), film walls, steel posts + gutters, cooling pads on
// the north end, exhaust fans on the south end, crops inside
function greenhouse(parent, r, spans, crop) {
  const g = new THREE.Group(); parent.add(g);
  const GH = 13, RISE = 6, w = (r.x2 - r.x1) / spans, L = r.y2 - r.y1, cy = (r.y1 + r.y2) / 2;
  const Rr = (w * w / 4 + RISE * RISE) / (2 * RISE), a = Math.asin((w / 2) / Rr);
  const film = BM().film;
  const ag = new THREE.CylinderGeometry(Rr, Rr, L, 14, 1, true, -a, 2 * a); ag.rotateX(-Math.PI / 2);
  const end = new THREE.Shape(); end.moveTo(-w / 2, 0); end.lineTo(-w / 2, GH); end.absarc(0, GH + RISE - Rr, Rr, Math.PI / 2 + a, Math.PI / 2 - a, true); end.lineTo(w / 2, 0); end.lineTo(-w / 2, 0);
  const eg = new THREE.ShapeGeometry(end, 10);
  for (let s = 0; s < spans; s++) {
    const cx = r.x1 + w * (s + 0.5);
    const roof = new THREE.Mesh(ag, film); roof.position.copy(P(cx, cy, GH + RISE - Rr)); roof.renderOrder = 4; roof.userData.keep = true; g.add(roof);
    [r.y1, r.y2].forEach(y => { const e = new THREE.Mesh(eg, film); e.position.copy(P(cx, y, 0)); e.renderOrder = 4; e.userData.keep = true; g.add(e); });
    box(g, cx - .15, r.y1, cx + .15, r.y2, 0.3, M.steel, GH + RISE - 0.15);                              // ridge pipe
    for (let y = r.y1 + 10; y < r.y2; y += 10) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(Rr, 0.12, 4, 10, 2 * a), M.steel); hoop.rotation.z = Math.PI / 2 - a; hoop.position.copy(P(cx, y, GH + RISE - Rr)); g.add(hoop); }
    [cx - w / 4, cx + w / 4].forEach(fx => { box(g, fx - 2.2, r.y1 - 0.7, fx + 2.2, r.y1 - 0.1, 4.4, BM().fan, 1.5); box(g, fx - 1.8, r.y1 - 0.75, fx + 1.8, r.y1 - 0.7, 3.6, M.steel, 1.9); });
  }
  [r.x1, r.x2].forEach(x => { const p = new THREE.Mesh(new THREE.PlaneGeometry(L, GH), film); p.position.set(x, GH / 2, -cy); p.rotation.y = Math.PI / 2; p.renderOrder = 4; p.userData.keep = true; g.add(p); });
  for (let k = 0; k <= spans; k++) {
    const x = r.x1 + w * k;
    box(g, x - .45, r.y1, x + .45, r.y2, 0.7, M.steel, GH - 0.35);                                   // gutter
    for (let y = r.y1; y <= r.y2 + 0.1; y += 10) box(g, x - .25, y - .25, x + .25, y + .25, GH, M.steel);
  }
  box(g, r.x1 + .6, r.y2 + 0.1, r.x2 - .6, r.y2 + 0.9, 5, BM().pad, 1.4);                             // cooling pad wall
  box(g, r.x1 + .6, r.y2 + 0.2, r.x2 - .6, r.y2 + 1.1, 0.6, M.steelBlue, 6.5);                       // water header
  // crops (instanced)
  const rnd = rng(crop === 'tomato' ? 5 : 6), hedges = [], fruit = [], benches = [];
  const Y1 = r.y1 + 6, Y2 = r.y2 - 7, LL = Y2 - Y1, CY = (Y1 + Y2) / 2;
  const rowX = []; for (let x = r.x1 + 3; x < r.x2 - 2; x += 4.2) rowX.push(x);
  rowX.forEach((x, k) => {
    if (crop === 'mixed' && x > (r.x1 + r.x2) / 2) return;
    box(g, x - .45, Y1, x + .45, Y2, 0.6, BM().coco, 0.2, false);
    hedges.push([x, CY, 0.8, 1.1, 8.2, LL, crop === 'tomato' ? '#3f7a2a' : '#4f8a32']);
    for (let y = Y1 + 1.5; y < Y2; y += 2.6) [-0.6, 0.6].forEach(dx => { if (rnd() < 0.75) fruit.push([x + dx, y + rnd(), 2.2 + rnd() * 3.5, crop === 'tomato' ? 0.32 : 0.22, crop === 'tomato' ? 0.32 : 0.7, crop === 'tomato' ? 0.32 : 0.22, crop === 'tomato' ? (rnd() < .7 ? '#d8352a' : '#e5762a') : '#9cc77a']); });
  });
  if (crop === 'mixed') {                                                                           // NFT hydroponic lettuce benches in the east half
    const xm = (r.x1 + r.x2) / 2 + 2;
    for (let bx = xm; bx + 7 < r.x2 - 1; bx += 9.5) {
      box(g, bx, Y1, bx + 7, Y2, 0.3, M.steel, 2.6);
      for (let c = 0; c < 6; c++) { const x = bx + 0.6 + c * 1.15; box(g, x - .25, Y1, x + .25, Y2, 0.35, M.whitePaint, 2.9, false); for (let y = Y1 + .5; y < Y2; y += 0.9) benches.push([x, y, 3.3, 0.42, 0.3, 0.42, rnd() < .5 ? '#8cc152' : '#6fae45']); }
      [Y1 + 2, CY, Y2 - 2].forEach(y => box(g, bx + 0.5, y - .2, bx + 6.5, y + .2, 2.6, M.steelDark, 0));
    }
  }
  plants(g, hedges, 'box'); plants(g, fruit, 'ball'); plants(g, benches, 'ball');
  // sensors (temperature / humidity / CO2 boxes on posts) + a worker
  [[r.x1 + w * 0.5, cy + 15], [r.x1 + w * 2.5, cy - 15], [r.x2 - w * 0.5, cy + 5]].forEach(([x, y]) => { box(g, x - .1, y - .1, x + .1, y + .1, 6, M.steel); box(g, x - .5, y - .3, x + .5, y + .3, 0.8, M.whitePaint, 6); });
  person(g, r.x1 + w * 1.5, cy, 0.2, M.kurta3);
  return g;
}

// walk-in high tunnel (24 ft wide, 12 ft high), ridge north–south, mulched beds inside
function highTunnel(parent, cx, y1, y2, crop) {
  const g = new THREE.Group(); parent.add(g);
  const L = y2 - y1, cy = (y1 + y2) / 2, film = BM().film;
  const tg = new THREE.CylinderGeometry(12, 12, L, 18, 1, true, -Math.PI / 2, Math.PI); tg.rotateX(-Math.PI / 2);
  const t = new THREE.Mesh(tg, film); t.position.copy(P(cx, cy, 0.2)); t.renderOrder = 4; t.userData.keep = true; g.add(t);
  const hg = new THREE.CircleGeometry(12, 18, 0, Math.PI);
  [y1, y2].forEach(y => { const e = new THREE.Mesh(hg, film); e.position.copy(P(cx, y, 0.2)); e.renderOrder = 4; e.userData.keep = true; g.add(e); });
  for (let y = y1; y <= y2 + 0.1; y += 12) { const h = new THREE.Mesh(new THREE.TorusGeometry(12, 0.1, 4, 14, Math.PI), M.steel); h.position.copy(P(cx, y, 0.2)); g.add(h); }
  box(g, cx - 2, y2 - 0.1, cx + 2, y2 + 0.1, 7, M.steelDark, 0.2);                                   // door (north end)
  const rnd = rng(cx | 0), list = [], col = { capsicum: ['#3f7a2a', '#d8352a'], cucumber: ['#4f8a32', '#9cc77a'], strawberry: ['#5d9b3a', '#d8202a'], chilli: ['#4f8a32', '#c8261e'] }[crop];
  [-7.5, -2.5, 2.5, 7.5].forEach(dx => {
    box(g, cx + dx - 1.6, y1 + 3, cx + dx + 1.6, y2 - 3, 0.5, BM().mulch, 0.2, false);
    for (let y = y1 + 4; y < y2 - 3; y += 1.6) {
      const hgt = crop === 'cucumber' ? 2.6 : crop === 'strawberry' ? 0.5 : 1.3;
      list.push([cx + dx + (rnd() - .5) * .6, y, 0.7 + hgt * 0.6, crop === 'strawberry' ? 0.55 : 0.8, hgt, crop === 'strawberry' ? 0.55 : 0.8, col[0]]);
      if (rnd() < 0.5) list.push([cx + dx + (rnd() - .5), y + (rnd() - .5), 0.8 + hgt * rnd(), 0.18, 0.18, 0.18, col[1]]);
    }
  });
  plants(g, list, 'ball');
  return g;
}

// ---------- cards ----------
const LAND_CARD = {
  name: 'Land behind the mill (proposed purchase, v28)', status: 'review', size: '440 × 608 ft', area: '≈267,500 sq ft ≈ 6.1 acres (≈49 kanal)', round: ROUND,
  notes: 'The fields directly behind (south of) the compound’s south wall, the same width as the compound, measured on the Google Maps screenshot against its 50 m scale bar (the solar shed checks out at 138 ft). Today: about 10 separate fields, so probably several owners. Farmland on the west and south, a street grid with houses on the east. Use the menu’s “Land behind” button to see the land as it is today. Access: the main road carries on from the south wall to the far end (the old weighbridge at its end is removed and weighing moves to weighbridge 2 at the back gate), and two links join the village streets that already end at the east edge. Blocks: (1) back gate + weighbridge 2; (2) rice side: paddy godown + drying floor + belt to the saila; (3) flour side: 4 wheat silos + 14 truck bays, a wall behind the bays, then 8 houses on the second street; (4) solar farm ≈640 kWp; (5) smart farms (greenhouses + high tunnels). To check before buying: owners (fard / shajra), whether the eastern streets are public and wide enough for loaded trucks, and the district’s change-of-use approval for building on farmland.',
  finance: {
    rows: [
      ['Land value (FBR 2024, Mangowal Gharbi)', 'Rs 17–23 cr at the residential rate (Rs 634–846 per sq ft) · ≈ Rs 45 cr at the industrial rate (Rs 1,691)'],
      ['— farmland price', 'usually below these; get local quotes'],
      ['Build cost (everything)', 'Rs 27–40 cr over several years, plus the land'],
      ['— roads, walls, south-wall opening (old weighbridge pit filled)', 'Rs 2.1–3.6 cr'],
      ['— back gate + weighbridge 2 (the existing scale moved here)', 'Rs 0.6–1.05 cr'],
      ['— paddy godown + drying floor + belt', 'Rs 6.0–9.0 cr'],
      ['— wheat silos + intake + bridge conveyor', 'Rs 5–8 cr'],
      ['— flour truck bays + yard', 'Rs 1.2–2.2 cr'],
      ['— 8 houses', 'Rs 5.7–7.9 cr'],
      ['— smart farms', 'Rs 1.6–2.8 cr'],
      ['— solar farm ≈640 kWp', 'Rs 4.5–5.8 cr'],
      ['Returns that can be counted', 'solar ≈ Rs 2.2–3.0 cr/yr if the mills use the power by day · smart farms ≈ Rs 0.25–0.55 cr/yr · storage lets you buy more at harvest prices'],
    ],
    note: 'Planning estimates at Dec 2026 prices (±40 % until quotations). Phase it: land + wall + road + back gate first (trolleys off the highway), then the godown and drying floor before a paddy season, the silos before a wheat harvest, the solar after checking the bills, houses and farms last.',
  },
};
const GODOWN_CARD = {
  name: 'Paddy godown (land behind, v28)', status: 'new', size: '100 × 240 ft · 24 ft eaves · clear span', area: '24,000 sq ft', round: ROUND,
  notes: 'A white PEB godown with red trim on the west side of the rice block, ridge north–south. Doors: three roller shutters on the east wall onto the drying floor and the main road, one at each end. Inside: four lines of stack blocks with a 12 ft forklift aisle down the middle and three cross aisles in front of the east doors. A bag-tipping hopper by the north door feeds the belt to the saila plant’s intake. Next to: the drying floor and the main road on the east, a grass strip and the boundary wall on the west.',
  storage: {
    capacity: '≈ 2,800–3,100 t of bags',
    rows: [
      ['Capacity', '≈ 2,800–3,100 t of bagged paddy (the paddy store holds ≈ 900 t)'],
      ['Bags', '≈ 70,000–78,000 × 40 kg bags'],
      ['Stacks', '4 lines × 8 blocks, ≈ 19 × 24 ft each, 12–15 ft high (16–20 bags) under 24 ft eaves'],
      ['Floor use', '24,000 sq ft · ≈ 0.12–0.13 t per sq ft'],
      ['Days of milling', '≈ 4–7 weeks of paddy at ≈ 65–95 t a day'],
    ],
    note: 'Higher than the ≈2,000 t in the first sketch because the eaves are 24 ft (the paddy store’s are 20) and the stacks are planned around the aisles.',
  },
  finance: { rows: [['Build cost', 'Rs 5.3–7.7 cr'], ['— 24,000 sq ft PEB @ Rs 2,200–3,200 (frame, cladding, plinth, floor, 5 shutters)', 'Rs 5.3–7.7 cr'], ['— bag-tipping hopper', 'in the belt’s cost']], note: NOTE } };
const DRY_CARD = {
  name: 'Drying floor (land behind, v28)', status: 'new', size: '79 × 240 ft', area: '≈18,960 sq ft', round: ROUND,
  notes: 'Concrete drying floor between the paddy godown and the main road, with drains on both long edges. Trolleys tip straight onto it from the main road; dried paddy is raked into heaps under tarps and bagged into the godown next door. It adds about two-thirds to the drying yard by the paddy store (≈27,930 sq ft), so the two together are ≈46,900 sq ft. Off-season it is truck and trolley standing.',
  storage: { capacity: '≈ 30–50 t of wet paddy a day', rows: [['Drying capacity', '≈ 30–50 t of wet paddy per sunny day (spread 3–5 cm deep)'], ['With the existing yard', '≈ 46,900 sq ft of drying in all']] },
  finance: { rows: [['Build cost', 'Rs 0.6–1.0 cr'], ['— ≈18,960 sq ft heavy concrete @ Rs 300–550, drains', 'Rs 0.6–1.0 cr']], note: NOTE } };
const BELT_CARD = {
  name: 'Paddy belt to the saila intake (v28)', status: 'new', size: '≈110 ft enclosed belt at 25 ft', round: ROUND,
  notes: 'Bagged paddy is tipped into the hopper by the godown’s north door; a screw takes it through the wall to a 30 ft bucket elevator. An enclosed belt gallery at 25 ft then runs north over the back lane and up the west edge of the west lane (trucks pass under it) and drops by a chute into the saila plant’s short intake elevator. Trestles stand on the lane’s west edge, against the boiler house and the free saila strip. The older proposed belt from the paddy store reaches the same elevator from the north.',
  finance: { rows: [['Build cost', 'Rs 0.15–0.3 cr'], ['— hopper, screw, 30 ft elevator', 'Rs 0.05–0.1 cr'], ['— ≈110 ft enclosed belt on 3 trestles + chute', 'Rs 0.08–0.16 cr'], ['— motors, starters, wiring', 'Rs 0.02–0.04 cr']], note: NOTE } };
const SILO_CARD = {
  name: 'Wheat silos (land behind, v28)', status: 'new', size: '4 × 36 ft dia × 46 ft', area: '≈1,020 sq ft footprint each', round: ROUND,
  notes: 'Four galvanised steel silos in a row behind the flour mill, on ring foundations, with a top conveyor gallery at 57 ft and a 66 ft bucket elevator at the east end. Wheat trucks tip into a covered intake pit (with a grid) next to the elevator; a pre-cleaner cleans the wheat before it goes up. A conveyor bridge runs from the elevator head over the link road and the bran store into the flour mill’s cleaning floor. They replace the cramped 3-silo option in the strip by the branch road (≈3.75 ft side clearance there), which can stay a truck and storage strip.',
  storage: {
    capacity: '≈ 3,700–4,000 t of wheat',
    rows: [
      ['Capacity', '≈ 3,700–4,000 t of wheat, ≈ 930–1,000 t per silo (the 3-silo option held ≈ 1,100 t)'],
      ['Bags saved', '≈ 37,000–40,000 × 100 kg bags'],
      ['Days of grinding', '≈ 1–2 months at an assumed 60–100 t a day'],
    ],
    note: 'Lets the flour mill buy wheat at the April–May harvest and hold it through the year’s dearest months.',
  },
  finance: { rows: [['Build cost', 'Rs 5–8 cr'], ['— 4 silos with foundations @ ≈ Rs 11,000–18,000 per t', 'Rs 4.1–6.8 cr'], ['— intake pit, pre-cleaner, elevator, top + bottom conveyors', 'Rs 0.6–0.9 cr'], ['— bridge conveyor to the mill (≈150 ft) on 2 trestles', 'Rs 0.2–0.4 cr']], note: NOTE } };
const BAYS_CARD = {
  name: 'Flour truck bays + wall (land behind, v28)', status: 'new', size: '14 bays · 15 × 40 ft', area: 'Yard + bays ≈41,600 sq ft', round: ROUND,
  notes: 'Fourteen truck bays along the south side of the flour yard (four today, in the strip by the branch road), trucks reversed in so they drive out forwards. A 9 ft brick wall stands right behind the bays, so the houses beyond it never face the trucks. The yard in front is concrete hard standing for turning and for wheat trucks waiting for the intake pit. Trucks reach the flour mill through the back gate and the link road, or through the opening in the south wall.',
  finance: { rows: [['Build cost', 'Rs 1.2–2.2 cr'], ['— yard + bays ≈41,600 sq ft of heavy concrete @ Rs 300–550', 'Rs 1.2–2.2 cr'], ['— wall behind the bays', 'in “Roads + walls”']], note: NOTE } };
const HOUSES_CARD = {
  name: 'Houses on the second street (8, v28)', status: 'new', size: '8 plots of 27.5 × 57 ft (≈7 marla each)', area: '≈1,720 sq ft covered each (G+1)', round: ROUND,
  notes: 'A row of eight double-storey houses between the wall behind the truck bays and the second street, facing south onto the street. Each: a 15 ft deep car porch and a small lawn behind a front wall and gate, drawing room, kitchen, lounge and one bedroom downstairs, two bedrooms and a front balcony upstairs, a back courtyard against the wall, a stair room, water tank and a few solar panels on the roof. For staff families (managers, supervisors, engineers), or to rent out. Residents come in through the gate on the existing street; the link road keeps the mill’s trucks on the other side of the wall.',
  finance: { rows: [['Build cost', 'Rs 5.7–7.9 cr'], ['— 8 houses × ≈1,720 sq ft @ Rs 4,000–5,500', 'Rs 5.5–7.6 cr'], ['— plot walls, gates, street lights', 'Rs 0.15–0.3 cr']], note: NOTE } };
const SOLAR_CARD = {
  name: 'Solar farm (land behind, v28)', status: 'new', size: '195 × 318 ft · 11 rows', area: '≈62,000 sq ft (1.4 acres)', round: ROUND,
  notes: 'Ground-mounted solar on the south-west block, away from anything that shades it. 11 rows facing south at about 20°, two panels high (portrait), ≈990 × 650 W ≈ 640 kWp, on a gravel bed inside a chain-link fence with a gate on the main road. Inverter room and transformer at the north end, a water tank for washing the panels. It only pays back fast if the mills use the power during the day: exports under net billing earn ≈ Rs 8–11 a unit against ≈ Rs 26–32 saved for a unit used. Size it against the mills’ electricity bills first; until then the block can stay a field.',
  finance: { rows: [['Build cost', 'Rs 4.5–5.8 cr'], ['— ≈640 kWp turnkey @ Rs 70–90 per W', 'Rs 4.5–5.8 cr'], ['Output', '≈ 860–930 MWh a year'], ['Saving if used in the mills', '≈ Rs 2.2–3.0 cr a year'], ['Payback', '≈ 1.5–2.5 years (longer if part is exported)']], note: NOTE } };
const FARMS_CARD = {
  name: 'Smart farms (land behind, v28)', status: 'new', size: '220 × 250 ft', area: '≈55,000 sq ft (1.26 acres)', round: ROUND,
  notes: 'Replaces the staff colony of the first sketch. Two smart greenhouses (gutter-connected, 4 arched spans each, ≈15,800 sq ft under film): fan-and-pad cooling (pads on the north end, exhaust fans on the south), roof vents, drip fertigation in coco-peat bags, and sensors for temperature, humidity, CO2 and root-zone moisture, all run from the control room. Greenhouse A grows high-wire tomatoes; greenhouse B cucumbers in the west half and NFT hydroponic lettuce benches in the east half. Six walk-in high tunnels (24 × 80 ft) for off-season capsicum, cucumber, chillies and strawberries. Service strip: packhouse with a cold room (solar on its roof), control room with the climate and fertigation computer, RO + fertigation skid, a lined water reservoir, a weather station and compost beds. Gate on the second street; a gravel path joins the main road. Produce can go straight to shops, hotels and restaurants (including a karahi house, if one of the front-zone variations is built).',
  finance: { rows: [['Build cost', 'Rs 1.6–2.8 cr'], ['— 2 smart greenhouses ≈15,800 sq ft @ Rs 350–650', 'Rs 0.55–1.03 cr'], ['— climate controller, sensors, cameras, weather station', 'Rs 0.12–0.25 cr'], ['— NFT hydroponic benches', 'Rs 0.05–0.1 cr'], ['— 6 high tunnels (GI hoops, film, drip)', 'Rs 0.03–0.08 cr'], ['— packhouse + cold room ≈1,730 sq ft', 'Rs 0.55–0.85 cr'], ['— control room, RO + fertigation, reservoir, pumps', 'Rs 0.2–0.35 cr'], ['— paths, compost, fencing', 'Rs 0.05–0.1 cr'], ['Net return', '≈ Rs 0.25–0.55 cr a year if sold direct (tomatoes ≈ 18–27 t a year from greenhouse A)'], ['Payback', '≈ 5–8 years']], note: 'Planning estimate at Dec 2026 prices (±40 % until quotations). Tunnel figures follow published Pakistani ranges (GI high tunnels ≈ Rs 1.2–3 million per acre); greenhouse yields assume 100–150 t of tomatoes per acre per year under cover.' } };
