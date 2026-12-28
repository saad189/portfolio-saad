// East block: drop-off, head office, owners' building, solar shed, farms, lawn, farmer residence, livestock shed, farmer's path,
// reserved strip (QC lab + truck parking), silos strip.
import * as THREE from 'three';
import { SITE } from '../site.js';
import { M, P, box, slabR, slab, block, floorsBlock, label, tag, trees, truck, car, rng, waterTank, acUnit, railRect, elevator, strut, cyl, plants, crop, fruits, pick, basin, trough, worldBox, panel, segBox, place, decal } from '../lib.js';
import { mound } from './storage.js';

import * as offices from './offices.js';

const { PI } = Math, face = (x, y, tx, ty) => Math.atan2(x - tx, ty - y);                       // heading of something at x, y that looks at tx, ty
// a row of small shrubs every `step` ft from a to b, each turned its own way
const row = (g, variant, a, b, step, z, scale) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; place(g, 'shrub', a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z, { variant, seed: 1, heading: i * 2.4 + a[0], scale: scale * (0.92 + (i * 7 % 5) * 0.04) }); } };
// clipped hedge: a green core with leafy plants along it
const hedge = (g, x1, y1, x2, y2, h = 1.6, z = 0.3) => {
  const flat = x2 - x1 > y2 - y1, L = flat ? x2 - x1 : y2 - y1, n = Math.max(1, Math.round(L / 2.4)); box(g, x1 + .3, y1 + .3, x2 - .3, y2 - .3, h * .55, M.hedge, z);
  for (let i = 0; i < n; i++) { const t = (i + .5) * L / n; place(g, 'shrub', flat ? x1 + t : (x1 + x2) / 2, flat ? (y1 + y2) / 2 : y1 + t, z - .5, { variant: 'round hedge plant', seed: 1, heading: (flat ? 0 : PI / 2) + (i % 2) * PI, scale: [L / n / 3.1, (h + .9) / 3.55, 0.48] }); }
};

export function build(scene) {
  const E = SITE.east, g = new THREE.Group(); g.name = 'east'; scene.add(g);
  g.userData.backOff = true;                                                                   // v29: Extended Land clears the whole east block for the grand head office

  // ---------- drop-off drive (old parking strip): porte-cochère + 3 parallel spaces (v14: no car park under the solar shed any more) ----------
  const pk = new THREE.Group(); g.add(pk);
  slabR(pk, E.parking, 0.25, M.asphalt);
  slab(pk, [[220, 260], [280, 260], [280, 262], [220, 262]], 0.25, M.asphalt);
  for (let x = 222; x <= 280; x += 19) box(pk, x - .2, 272.5, x + .2, 280.2, 0.05, M.whitePaint, 0.25, false);
  box(pk, 222, 272.3, 279.6, 272.6, 0.05, M.whitePaint, 0.25, false);
  [[232, 0xffffff], [252, 0x1f2a44]].forEach(([x, c]) => car(pk, x, 276.4, -Math.PI / 2, c));
  car(pk, 248, 264.5, -Math.PI / 2, 0x111418);                                            // CEO car under the porch
  place(pk, 'man', 252.5, 269.4, 0.25, { variant: 'standing', heading: face(252.5, 269.4, 248, 264), seed: 3 });   // its driver
  [232, 252].forEach(x => decal(pk, x, 276.4, 5, 4, 'oil', x, 0.25)); decal(pk, 266, 267, 7, 24, 'tracks', PI / 2, 0.25);
  tag(pk, E.parking, { name: 'Drop-off + visitor parking', status: 'new', size: '60 × 20.5 ft', notes: 'Too shallow (18.5–20.5 ft) for nose-in parking with an aisle, which needs ≈37 ft. So it becomes the head office drop-off under the porte-cochère, 3 parallel spaces along the wall. v14: the solar shed next door is no longer a car park (it is a shade garden + goat and chicken yard), so this strip only holds the CEO car under the porch + 3 more; other staff and visitor cars need a place elsewhere (e.g. the visitor parking by the gate).', round: 14 });
  label(pk, 'Drop-off', 262, 266, 2, '', 2);

  // ---------- v13: head office + owners' flats as ONE building (offices.js); planter along the main road with a gap at the main entrance ----------
  offices.buildOfficeBlock(g);
  const gp = new THREE.Group(); g.add(gp);
  slab(gp, [[220.5, 196.5], [225, 196.5], [225, 262], [220.5, 262]], 0.3, M.grass);
  slab(gp, [[220.5, 242.5], [225, 242.5], [225, 254.5], [220.5, 254.5]], 0.36, M.stone);
  hedge(gp, 220.2, 198, 221.6, 242.5); hedge(gp, 220.2, 254.5, 221.6, 260);
  row(gp, 'round hedge plant', [223.4, 199], [223.4, 240], 8, 0.3, 0.7); [241.6, 255.6].forEach((y, i) => place(gp, 'shrub', 223.6, y, 0.3, { variant: 'potted plant', seed: 1, heading: i * 2, scale: 0.9 }));   // pots either side of the entrance
  backyard(g, E.backyard);

  // ---------- solar shed (existing): v14 — no cars. Under the panels: shade garden (west half) + goat & chicken yard (east half) ----------
  solarShed(g, E.solar);

  // ---------- organic farms: raised vegetable beds, polytunnel, compost, tool shed ----------
  organicFarm(g, E.farms2, 41, { name: 'Organic farm (north)', tunnel: true, tunnelX: 299, x0: 308, x1: 400, y0: 199, y1: 223.4, extras: 'east', v13n: true });
  organicFarm(g, E.farms, 57, { name: 'Organic farm (south)', tunnel: false, x0: 283, x1: 378, y0: 168, y1: 194, extras: 'east', v13: true });
  box(g, 292, 224.6, 417.7, 226.2, 0.1, M.water, 0.36, false);                               // irrigation channel (khaal)

  // ---------- v11: farmer residence (the old "?" strip), buffalo + goat shed, farmer's path to the branch road ----------
  farmerResidence(g, E.qstrip);
  livestockShed(g, E.livestock);
  farmerPath(g, E.farmerPath);

  // ---------- lawn (v13: the full length of the office building, 60 × 31 ft): apron at the lawn door, path to a fountain, gazebo, benches, beds ----------
  const lw = new THREE.Group(); g.add(lw);
  const LW = E.lawn;
  slabR(lw, LW, 0.3, M.grass);
  slab(lw, [[221.2, 195.2], [278.8, 195.2], [278.8, 198], [221.2, 198]], 0.4, M.slab);                         // apron along the building
  slab(lw, [[246.5, 176.5], [249.5, 176.5], [249.5, 195.2], [246.5, 195.2]], 0.36, M.slab);                    // path from the lawn door
  cyl(lw, 248, 173, 4.6, 0.36, M.slab, 0, 24); basin(lw, 248, 173, 2.2, 1.9, M.stoneDark, M.water, 0.3, 20, 0.35);   // fountain plaza
  [[LW.x1, 165.5, LW.x2, 166.7], [LW.x1, 166.7, LW.x1 + 1.2, 195.2], [LW.x2 - 1.2, 166.7, LW.x2, 195.2]].forEach(([a, b2, c, d]) => hedge(lw, a, b2, c, d));
  [[224, 169.5, 238, 172], [258, 169.5, 272, 172], [224, 190, 240, 192.5], [256, 190, 262, 192.5]].forEach(([a, b2, c, d]) => { box(lw, a, b2, c, d, 0.25, M.bedSoil, 0.3, false); row(lw, 'roses', [a + .4, (b2 + d) / 2], [c - .4, (b2 + d) / 2], 2.7, 0.5, 0.68); });
  [[222, 167.6], [248, 166.8], [278, 167.6], [222, 194], [278, 194]].forEach(([x, y], i) => place(lw, 'shrub', x, y, 0.3, { variant: 'round hedge plant', seed: 1, heading: i * 1.7, scale: 0.8 }));   // the hedge's corners
  [[265.6, 177.6], [272.4, 177.6], [265.6, 184.4], [272.4, 184.4]].forEach(([x, y]) => box(lw, x - .25, y - .25, x + .25, y + .25, 7.5, M.wood, 0.3));   // gazebo
  const gz = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4).toNonIndexed(), M.roof); gz.geometry.computeVertexNormals(); const gu = gz.geometry.attributes.uv; for (let i = 0; i < gu.count; i++) gu.setXY(i, gu.getX(i) * 31.7, gu.getY(i) * 4.8);   // picture in feet
  gz.rotation.y = PI / 4; gz.position.copy(P(269, 181, 9.2)); gz.castShadow = true; lw.add(gz);
  box(lw, 268, 179.8, 270, 182.2, 0.2, M.wood, 2.4); box(lw, 268.7, 180.8, 269.3, 181.2, 2.4, M.wood, 0.3); [266.25, 271.75].forEach(x => box(lw, x - .65, 180.3, x + .65, 181.7, 1.8, M.wood, 0.3));   // tea table, two stools
  // benches: two look at the fountain, one at the house
  const bench = (x, y, h) => { const b = new THREE.Group(); b.position.copy(P(x, y)); b.rotation.y = h; lw.add(b); box(b, -2.5, -.6, 2.5, .6, 0.25, M.wood, 1.85); box(b, -2.5, -.7, 2.5, -.5, 1.3, M.wood, 2.2); [-2, 2].forEach(k => box(b, k - .15, -.55, k + .15, .55, 1.55, M.steelDark, 0.3)); };
  bench(240.8, 175, -PI / 2); bench(255.4, 175, PI / 2); bench(231, 180, 0);
  trees(lw, [[224, 186, 0.48, 0], [224, 176, 0.42, 0], [276, 170, 0.45, 0], [276, 191, 0.4, 0]], 12);
  // two men over tea in the gazebo, one on a bench by the fountain, one coming down the path from the house
  place(lw, 'man', 267.2, 181, 0.3, { variant: 'sitting', heading: -PI / 2, seed: 1 }); place(lw, 'man', 270.8, 181, 0.3, { variant: 'sitting', heading: PI / 2, seed: 2 });
  place(lw, 'man', 241.7, 175.6, 0.3, { variant: 'sitting', heading: -PI / 2, seed: 3 });
  place(lw, 'man', 248, 188, 0.36, { variant: 'walking', heading: PI, seed: 2, walk: { a: [248, 194], b: [248, 179.5], speed: 3.5 } });
  tag(lw, LW, { name: 'Lawn', status: 'existing', notes: 'v13: now runs the full length of the office building (x 220–280), since the head office and the owners’ flats are one building. The lawn entrance (south door) opens onto a paved apron; a path leads to a small fountain plaza, with a gazebo, benches, flower beds and shade trees. The owners’ south balconies look over it.', round: 13 });
  label(lw, 'Lawn', 236, 181, 3, '', 2);

  // reserved strip: QC lab + flour truck parking (v16: two bays removed, QC lab moved east into them, corner at the main road rounded)
  const rs = new THREE.Group(); g.add(rs);
  slabR(rs, E.reserved, 0.2, M.concrete);
  // v16: curved corner where the branch road meets the main road (R 25 ft) on the old QC lab spot, landscaped behind the kerb
  const JC = { cx: 245, cy: 159, R: 25 };
  slab(rs, [[220, 134], [250, 134], [250, 165.5], [220, 165.5]], 0.22, M.grass);
  const arcB = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 - (Math.PI / 2) * i / 12; arcB.push([JC.cx + JC.R * Math.cos(a), JC.cy + JC.R * Math.sin(a)]); }
  slab(rs, [[220, 134], ...arcB], 0.27, M.road);
  arcB.forEach((p, i) => { if (i) segBox(rs, arcB[i - 1], p, 0.6, 0.7, M.slab, 0); });
  trees(rs, [[232, 162, 0.42, 0], [247.5, 146, 0.36, 0]], 66);
  hedge(rs, 236, 163.5, 248, 164.7, 1.4, 0.22);
  const lab = new THREE.Group(); rs.add(lab);
  const L = E.qcLab;                                                                     // x 252–275 × y 145–161.5, door on the branch-road side
  floorsBlock(lab, L, 1, 12, M.lab, { parapet: 2.5, colSpacing: 11 });
  box(lab, 260, 141.4, 267, 145, 0.4, M.steelBlue, 9).userData.cut = true;              // entrance canopy (south)
  box(lab, 261.5, 144.8, 265.5, 145.2, 7.5, M.glass, 0.2).userData.cut = true;          // door
  // inside (cut-away): instrument bench (north wall), wet bench + sink (west), sample cabinet/oven (east), analyst desk
  box(lab, 253, 158.5, 274, 161, 3, M.labBench, 0.2);
  [[255, 'moisture'], [259, 'gluten'], [263, 'falling no.'], [267, 'NIR'], [271, 'ash']].forEach(([x]) => box(lab, x, 159, x + 2.2, 160.6, 1.4, M.machine, 3.2));
  box(lab, 252.9, 147, 255.5, 158.5, 3, M.labBench, 0.2); box(lab, 253.1, 151, 255.2, 153, 0.4, M.stainless, 3.2);
  box(lab, 271.5, 146.5, 274, 152.5, 6.5, M.steel, 0.2);
  box(lab, 260, 151, 266, 154, 0.2, M.wood, 3.05); [260.3, 265.3].forEach(x => box(lab, x, 151.2, x + .4, 153.8, 2.25, M.wood, 0.8)); box(lab, 262.3, 148.4, 263.9, 149.8, 1.8, M.cushion, 0.8);
  // the analyst writes up results, his colleague runs a test at the bench, a sample bag has just come in
  place(lab, 'man', 263.1, 150.1, 0.8, { variant: 'sitting', heading: 0, seed: 1, near: true }); place(lab, 'woman', 260.4, 157.2, 0.8, { variant: 'standing', heading: 0, seed: 1, near: true }); place(lab, 'sacks', 258, 146.9, 0.8, { variant: 'single', heading: 0.2, seed: 2, near: true, scale: 0.8 });
  const lr = new THREE.Group(); lr.userData.cut = true; lab.add(lr); waterTank(lr, 256, 158, 12, 0xe9e9e4); acUnit(lr, 270, 158.5, 12);   // on the roof, so they go with it in cut-away
  tag(lab, L, { name: 'Flour QC lab', status: 'new', notes: 'v16: moved east into the space of the two truck bays that were removed, so the corner where the branch road meets the main road could be rounded for turning trucks. Outside the mill building as asked; 23 × 16.5 ft, entrance from the branch-road side with a small apron for sample vans. Cut-away shows a guessed fit-out: instrument bench on the north wall (moisture, gluten, falling number, NIR, ash), wet bench with sink, sample cabinet/oven, analyst desk.', round: 16 });
  label(lab, 'QC lab', 263.5, 153.25, 18, '', 1);
  const tp = new THREE.Group(); rs.add(tp);
  slab(tp, [[276, 134.3], [330, 134.3], [330, 165.3], [276, 165.3]], 0.3, M.asphalt);
  for (let x = 276; x <= 329; x += 13) box(tp, x - .2, 136, x + .2, 164.5, 0.05, M.whitePaint, 0.3, false);   // 4 bays, 13 ft wide, full 31 ft depth
  for (let x = 276; x < 328; x += 13) box(tp, x + 3, 163.4, x + 10, 164.2, 0.5, M.slab, 0.3);                 // wheel stops at the lawn side
  [[282.5, 0, true], [308.5, -Math.PI, true], [321.5, 0, false]].forEach(([x, h, load]) => truck(tp, x, 149.6, h, load));
  // two drivers talk in the empty bay; tyre marks and oil where the trucks stand
  place(tp, 'man', 294, 143, 0.3, { variant: 'talking', heading: -PI / 2, seed: 2 }); place(tp, 'man', 296.9, 143.4, 0.3, { variant: 'standing', heading: PI / 2, seed: 1 });
  decal(tp, 295.5, 152, 5, 6, 'oil', 0.6, 0.3); decal(tp, 295.5, 148, 7.5, 26, 'tracks', 0, 0.3); decal(tp, 282.5, 141, 7.5, 13, 'tracks', 0, 0.3); decal(tp, 321.5, 141, 7.5, 13, 'tracks', 0, 0.3);
  tag(tp, { x1: 276, y1: 134.3, x2: 330, y2: 165.3 }, { name: 'Flour truck parking', status: 'new', size: '4 bays · 13 × 31 ft', notes: 'Trucks parked square to the mill (nose towards or away from it), using the full 31 ft depth of the reserved strip. v16: cut from 6 to 4 bays — the two western bays became the QC lab’s new spot. Fits 6-wheelers and standard 10-wheelers up to ≈30 ft; longer trailers will not fit. Backing in uses the 24 ft branch road plus the flour mill’s 11 ft apron to turn.', round: 16 });
  label(tp, 'Truck parking · 4', 303, 149.75, 16, '', 1);

  // ---------- silos strip, with an option: four 24 ft wheat silos (≈1,400–1,500 t) ----------
  const si = new THREE.Group(); g.add(si);
  slabR(si, E.silos, 0.25, M.gravel);
  const so2 = new THREE.Group(); so2.userData.option = true; si.add(so2);
  const XS = [344.5, 371.5, 398.5], Y = 149.75;                                            // v11: 4th silo removed for the farmer's path
  // catalogue silos at 24 ft across, tops just under the gallery; ladder and door to the road, the last one's to the farmer's path (the trestle stands in front of it)
  XS.forEach((x, i) => { cyl(so2, x, Y, 13, 0.5, M.slab, 0.1, 40); place(so2, 'silo', x, Y, 0.4, { variant: 'flat bottom', heading: i < 2 ? PI : -PI / 2, scale: [0.741, 1.08, 0.741] }); });
  box(so2, 333, 148.5, 411, 151, 3, M.steelGreen, 49);                                     // top conveyor gallery
  railRect(so2, 333, 148.5, 411, 151, 52, M.railGreen, 'SNE');
  elevator(so2, 331.5, 140, 58, { platform: 2.5 });
  strut(so2, [331.5, 140, 59], [335, 149.75, 52], 1.1, M.steel, true);
  box(so2, 396, 136, 404, 139, 0.5, M.steelDark, 0); strut(so2, [400, 137.5, 0.5], [400, 137.5, 49], 1.2, M.steelGreen);   // trestle
  strut(so2, [400, 147.5, 50.5], [400, 86, 56], 2.6, M.steelGreen);                        // bridge over the branch road to the mill's cleaning floor
  tag(si, E.silos, { name: 'Silos strip', status: 'review', size: '110 × 31.5 ft', notes: 'Shown as an option (toggle "Options"). v11: the 4th silo is removed so the farmer’s path can run from the farmer residence to the branch road. Now 3 × 24 ft dia × 40 ft steel silos on ring foundations, ≈ 360–380 t each ≈ 1,080–1,140 t of wheat in total, with a top conveyor, 58 ft elevator, and a conveyor bridge over the branch road to the flour mill’s cleaning floor. The freed east end (≈28 ft) carries the path. Side clearance is tight (≈3.75 ft each side), so it needs a structural check.', round: 11 });
  label(si, 'Option: 3 silos ≈1,100 t', 371.5, 149.75, 56, 'review', 2);
  return g;
}

// Organic vegetable farm: raised beds across the plot with mixed crops, marigold borders, optional polytunnel, compost + tool shed.
function organicFarm(parent, r, seed, o) {
  const g = new THREE.Group(); parent.add(g);
  const rnd = rng(seed);
  slabR(g, r, 0.42, M.straw);
  // seven pairs of beds, each with two crops, one behind the other: every crop of the card; the fourth pair climbs on bamboo A-frames
  const balls = [], fruit = fruits(), crops = [['tomato', 'lettuce'], ['cauliflower', 'onion'], ['carrot', 'aubergine'], ['beans', 'beans'], ['spinach', 'chilli'], ['cabbage', 'okra'], ['onion', 'tomato']];
  for (let i = 0, x = o.x0; x + 10.7 <= o.x1; x += 13, i++) {
    bedPair(g, x, o.y0, x + 10.7, o.y1, 4.2, crops[i % 7], fruit);
    if (i === 3) [x + 2.1, x + 8.6].forEach(cx => { [o.y0 + .4, (o.y0 + o.y1) / 2, o.y1 - .4].forEach(y => [-1.7, 1.7].forEach(dx => strut(g, [cx + dx, y, 0.6], [cx, y, 6.6], 0.15, M.wood))); strut(g, [cx, o.y0 + .4, 6.5], [cx, o.y1 - .4, 6.5], 0.13, M.wood); });
  }
  // marigold borders along both long edges (companion planting)
  for (let x = o.x0; x < o.x1; x += 1.2) [o.y0 - 0.9, o.y1 + 0.9].forEach(y => { balls.push([x, y, 0.6, 0.42, 0.34, 0.42, '#3f7a2a']); [-0.2, 0.22].forEach(k => balls.push([x + k + rnd() * .1, y + (rnd() - .5) * .5, 0.92 + rnd() * .1, 0.17, 0.12, 0.17, rnd() < .5 ? '#f08a1c' : '#f2b31c'])); });
  plants(g, balls, 'ball'); pick(g, fruit);
  if (o.tunnel) {                                                                               // walk-in polytunnel nursery
    const tg = new THREE.CylinderGeometry(6, 6, 24, 20, 1, true, -Math.PI / 2, Math.PI); tg.rotateX(-Math.PI / 2);
    const TX = o.tunnelX ?? 288;
    const tn = new THREE.Mesh(tg, M.polytunnel); tn.position.copy(P(TX, 211.2, 0.3)); tn.renderOrder = 3; g.add(tn);
    for (let k = 0; k < 4; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.08, 4, 20, Math.PI), M.steel); ring.position.copy(P(TX, 199.5 + k * 7.8, 0.3)); g.add(ring); }
    [-3, 3].forEach(k => { box(g, TX + k - 1, 201, TX + k + 1, 221, 0.25, M.wood, 2.2); for (let y = 201.5; y < 222; y += 6.3) [-.8, .8].forEach(q => box(g, TX + k + q - .1, y, TX + k + q + .1, y + .2, 1.9, M.wood, 0.4)); [206, 216].forEach(y => place(g, 'vegetables', TX + k, y, 2.35, { variant: 'seedlings', seed: 1, scale: [0.19, 0.9, 1] })); });   // benches with seedling trays
  }
  // compost bins, tool shed, water tank, fruit trees at the east end; workers
  const ex = o.x1 + 3;
  [0, 4, 8].forEach(k => { box(g, ex, o.y0 + k, ex + 3.5, o.y0 + k + 3.5, 3, M.wood, 0.3); box(g, ex + .3, o.y0 + k + .3, ex + 3.2, o.y0 + k + 3.2, 0.3, M.husk, 3.1); });
  box(g, ex, o.y1 - 9, ex + 8, o.y1 - 2, 7.5, M.timber, 0.3); const rf = box(g, ex - .5, o.y1 - 9.5, ex + 8.5, o.y1 - 1.5, 0.3, M.roof, 7.8); rf.rotation.x = 0.08;
  waterTank(g, ex + 12, o.y0 + 6, 0.42);
  trees(g, [[ex + 12, o.y1 - 4, 0.38, 0], [ex + 10.9, o.y0 + 14, 0.38, 0]], seed + 3);
  // on the straw paths: one hoes a bed, a woman picks into her basket, one carries water or manure along the row
  const path = (i) => o.x0 + 13 * i + 11.85, ym = (o.y0 + o.y1) / 2;
  place(g, 'worker', path(1) + .3, ym + 2, 0.42, { variant: 'shovelling', heading: PI / 2, seed: 1, idle: 'farmC' }); place(g, 'woman', path(4), ym - 5, 0.42, { variant: 'carrying', heading: o.tunnel ? 0 : PI, seed: o.tunnel ? 1 : 2, walk: { a: [path(4), o.y0 - .5], b: [path(4), o.y1 + .5], speed: 3 } });
  place(g, o.tunnel ? 'woman' : 'man', path(5) - .2, ym + 6, 0.42, { variant: 'standing', heading: PI / 2, seed: 3 });
  tag(g, r, { name: o.name, status: 'existing', size: `${(r.x2 - r.x1).toFixed(1)} × ${(r.y2 - r.y1).toFixed(1)} ft`, notes: 'v9: organic kitchen farm. Raised beds with drip lines and straw-mulched paths, mixed crops bed by bed (tomatoes on stakes, lettuce, spinach, cabbage, cauliflower, onions, carrots, chillies, aubergine, okra, beans/gourds on bamboo A-frames), marigold borders for pest control, compost bins, tool shed and a water tank' + (o.tunnel ? ', plus a walk-in polytunnel nursery for seedlings.' : '.') + (o.v13 ? ' v13: starts at x 280 again because the lawn now runs the full length of the office building (118 ft, 15 beds); it stops short of the buffalo + goat shed at the east end, whose manure feeds the compost bins.' : '') + (o.v13n ? ' v13: its west 12 ft became the owners’ backyard, so the beds start further east.' : ''), round: (o.v13 || o.v13n) ? 13 : 9 });
  label(g, o.name, (o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, 7, '', 2);
}

// two raised beds (w ft wide) along the long sides of a rectangle, with a crop tile over both for each name in crops: the tile's four rows stand in the beds
// and the furrow between them stays under the straw path. flat = beds run east-west
function bedPair(g, x1, y1, x2, y2, w, crops, fruit, flat = false, up = 1) {
  const across = flat ? y2 - y1 : x2 - x1, L = (flat ? x2 - x1 : y2 - y1) / crops.length, k = (across - w) / 5;
  (flat ? [[x1, y1, x2, y1 + w], [x1, y2 - w, x2, y2]] : [[x1, y1, x1 + w, y2], [x2 - w, y1, x2, y2]]).forEach(b => bed(g, ...b));
  crops.forEach((c, i) => crop(g, c, flat ? x1 + L * (i + .5) : (x1 + x2) / 2, flat ? (y1 + y2) / 2 : y1 + L * (i + .5), 0.12, L, fruit, { k, up, flat, turn: i % 2 }));
}
function bed(g, a, b, c, d) {
  const t = 0.18, flat = c - a > d - b, m = flat ? (b + d) / 2 : (a + c) / 2;
  box(g, a, b, c, d, 0.35, M.bedSoil, 0.25, false); box(g, ...(flat ? [a, m - .05, c, m + .05] : [m - .05, b, m + .05, d]), 0.06, M.tyre, 0.6, false);   // soil, drip line
  [[a - t, b - t, a, d + t], [c, b - t, c + t, d + t], [a, b - t, c, b], [a, d, c, d + t]].forEach(q => box(g, ...q, 0.6, M.wood, 0.25, false));             // planks
}
// charpai (woven string bed): long axis along y unless rot
const charpai = (g, x, y, rot, z, o = {}) => place(g, 'charpai', x, y, z, { heading: rot ? 0 : -PI / 2, ...o });

// ---------- farmer residence (existing): walled courtyard house typical of rural Punjab ----------
function farmerResidence(parent, Q) {
  const g = new THREE.Group(); parent.add(g);
  slabR(g, Q, 0.25, M.soil);
  slab(g, [[418.6, 240], [439.2, 240], [439.2, 252], [418.6, 252]], 0.3, M.brickFace);          // brick-paved front of the verandah
  // 7 ft compound walls (east side is the site boundary wall); gate on the south onto the farmer's path
  [[Q.x1, Q.y1, Q.x1 + .9, 244], [Q.x1, 248, Q.x1 + .9, Q.y2], [Q.x1, Q.y2 - .9, Q.x2, Q.y2], [Q.x1, Q.y1, 430.5, Q.y1 + .9], [438.5, Q.y1, Q.x2, Q.y1 + .9]].forEach(([a, b, c, d]) => { box(g, a, b, c, d, 7, M.brick); box(g, a - .1, b - .1, c + .1, d + .1, 0.3, M.plaster, 7); });
  [[430.2, 431.2], [437.8, 438.8]].forEach(([a, c]) => box(g, a, Q.y1 - .2, c, Q.y1 + 1.1, 8, M.plaster));   // gate pillars
  box(g, Q.x1 + 1, 244.1, Q.x1 + 1.3, 247.9, 5.5, M.wood, 0.3);                                            // v14: gate into the goat + chicken yard under the solar shed
  box(g, 431.2, 197.6, 431.5, 201.6, 6.2, M.steelGreen, 0.3); box(g, 437.5, 197.6, 437.8, 201.6, 6.2, M.steelGreen, 0.3);   // gate leaves, open inwards
  // two rooms + verandah (single storey, flat roof, parapet); cut-away shows inside
  const R = { x1: 419, y1: 260, x2: 439.2, y2: 279.4 };
  const rm = new THREE.Group(); g.add(rm);
  floorsBlock(rm, R, 1, 10.5, M.plasterBeige, { parapet: 2, parapetMat: M.plasterBeige, colSpacing: 10 });
  [[423, 426], [432, 435]].forEach(([a, c]) => { box(rm, a, 259.8, c, 260.3, 7, M.timber, 0.3).userData.cut = true; });   // doors
  [[426.8, 428.6], [436.2, 438]].forEach(([a, c]) => { box(rm, a, 259.8, c, 260.3, 3.2, M.glass, 3.5).userData.cut = true; });  // windows
  box(rm, 428.9, 260.8, 429.4, 278.6, 9.4, M.plasterBeige, 0.3);                                  // dividing wall
  [[422, 267.5, false], [432.5, 270.5, false], [425.3, 274.6, true]].forEach(([x, y, rot]) => charpai(rm, x, y, rot, 0.8, { variant: 'with bedding', near: true }));
  box(rm, 434.5, 276.4, 438.4, 278.5, 6.5, M.steelBlue, 0.3);                                    // steel almari
  box(rm, 419.8, 276.8, 423, 278.6, 1.8, M.trimRed, 0.3);                                       // dowry trunk (peti)
  const tk = new THREE.Group(); tk.userData.cut = true; rm.add(tk); waterTank(tk, 435.5, 270, 10.5);
  // verandah (barandah): slab on four columns, charpai + a stool
  box(g, 419, 252, 439.2, 260, 0.8, M.slab, 0.3);
  box(g, 418.8, 251.8, 439.4, 260, 0.6, M.slab, 9.6);
  [419.5, 426, 432.5, 438.7].forEach(x => box(g, x - .45, 252.2, x + .45, 253.1, 9.3, M.plasterBeige, 0.3));
  charpai(g, 429.4, 256.4, true, 1.1); box(g, 423, 255.5, 424.4, 256.9, 1.4, M.wood, 1.1); place(g, 'shrub', 420.8, 250.6, 0.3, { variant: 'potted plant', seed: 1, scale: 0.75 }); place(g, 'shrub', 437.6, 250.6, 0.3, { variant: 'potted plant', seed: 1, heading: 2, scale: 0.7 });
  // kitchen (chulha, chimney), toilet/bath, tandoor, hand pump
  block(g, { x1: 419, y1: 226, x2: 428, y2: 236 }, 1, 9, M.plasterBeige, { parapet: 1, parapetMat: M.plasterBeige });
  box(g, 428, 229.5, 428.3, 233.5, 6.8, M.timber, 0.2); cyl(g, 421, 228, 0.6, 4, M.stoneDark, 9, 8);
  block(g, { x1: 419, y1: 217, x2: 425, y2: 223 }, 1, 8.5, M.plasterBeige, { parapet: 1, parapetMat: M.plasterBeige });
  box(g, 425, 218.8, 425.3, 221.4, 6.5, M.timber, 0.2);
  cyl(g, 430.5, 230.5, 1.3, 2.6, M.brickFace, 0.25, 14, 1.0);                                   // tandoor
  box(g, 429, 236.8, 432, 239.8, 0.4, M.concrete, 0.25); cyl(g, 430.5, 238.3, 0.22, 3.6, M.steelGreen, 0.65, 8);   // hand pump (nalka)
  strut(g, [430.5, 238.3, 4.1], [432.2, 238.3, 3.6], 0.15, M.steelGreen); cyl(g, 431.2, 237.6, 0.5, 0.9, M.steelBlue, 0.65, 10);
  // kitchen garden, clothes line, neem tree with a charpai under it, motorbike, hens
  box(g, 419.5, 199, 428.5, 210, 0.5, M.bedSoil, 0.25, false);
  place(g, 'vegetables', 424, 204.5, 0.35, { variant: 'cabbage', seed: 1, scale: [0.88, 1, 1.08] });
  [[434.4, 214, 'hen', 1.2], [432.6, 216.2, 'pecking', 2.8], [435.4, 217.6, 'pecking', -0.7], [429.6, 217.4, 'rooster', -2]].forEach(([x, y, variant, heading]) => place(g, 'hen', x, y, 0.25, { variant, heading }));
  [[420.5, 213.5], [429.5, 213.5]].forEach(([x, y]) => box(g, x - .15, y - .15, x + .15, y + .15, 6, M.steel, 0.25));
  box(g, 420.5, 213.45, 429.5, 213.55, 0.05, M.steel, 6);
  [[422, M.kurta], [424.2, M.kurta2], [426.4, M.trimRed], [428, M.kurta3]].forEach(([x, m]) => box(g, x - .7, 213.3, x + .7, 213.7, 2.2, m, 3.8));
  trees(g, [[436, 227, 0.75, 0], [422.5, 247, 0.4, 0]], 88);
  // the farmer rests on the charpai under the neem, his wife bakes at the tandoor; the milk bike is ready to go
  charpai(g, 435, 236, false, 0.25); place(g, 'man', 433.9, 235.4, 0.25, { variant: 'sitting', heading: PI / 2, seed: 3 });
  place(g, 'woman', 430.6, 233.2, 0.25, { variant: 'standing', heading: PI, seed: 1 }); place(g, 'motorbike', 434.8, 208, 0.25, { variant: 'with milk cans', heading: PI + 0.15, seed: 1 }); decal(g, 434.6, 203, 5, 10, 'tracks', 0, 0.25);
  tag(g, Q, { name: 'Farmer residence', status: 'existing', notes: 'v11: this strip is the farmer’s actual residence (the tubewell and water-tank guess is dropped). Shown as a typical walled rural house, guessed in the absence of photos: two rooms with a flat roof and a water tank, a verandah (barandah) in front, a paved patch, the kitchen with its chulha and chimney, a tandoor, toilet/bath, hand pump, kitchen garden, hens, clothes line, and a neem tree with a charpai under it. The gate in the south wall opens onto the farmer’s path, which runs past the new buffalo + goat shed and through the freed 4th-silo spot to the branch road. Use Cut-away to look inside the rooms.', round: 11 });
  label(g, 'Farmer residence', 429, 268, 15, '', 1);
  return g;
}

// ---------- buffalo + goat shed: open-fronted, back wall north, mono-pitch GI roof, dry lots in front ----------
function livestockShed(parent, Lr) {
  const g = new THREE.Group(); parent.add(g);
  slabR(g, Lr, 0.3, M.soil);
  box(g, 398.9, 181.5, 429.4, 195.6, 0.5, M.concrete, 0.3);                                       // brick/concrete floor under the roof, sloped to a drain
  box(g, 398.9, 181.3, 429.4, 181.8, 0.15, M.steelDark, 0.8, false);                              // urine drain
  // walls: 4 ft brick on the farm (west) and silo (south) sides, fence + gate on the path side, 9 ft back wall
  box(g, 398, 165.5, 398.9, 196.5, 4, M.brick); box(g, 398, 165.5, 430, 166.4, 4, M.brick);
  box(g, 398, 195.6, 430, 196.5, 9.5, M.brick);
  [[429.4, 166.4, 429.8, 169.5], [429.4, 177.5, 429.8, 195.6]].forEach(([a, b, c, d]) => { box(g, a, b, c, d, 4, M.steelGreen, 0.3); });
  for (let y = 167; y < 196; y += 4) box(g, 429.2, y, 430, y + .5, 4.6, M.steel, 0);
  box(g, 429.5, 169.5, 429.7, 177.5, 4, M.steelGreen, 0.3).rotation.z = 0;                        // gate (fodder trolley in, dung out)
  // roof: posts on the south line, mono-pitch down to the back wall
  [399.5, 407, 414.5, 422, 428.8].forEach(x => box(g, x - .35, 181.6, x + .35, 182.3, 11.3, M.steelDark, 0.3));
  box(g, 398.5, 181.5, 429.8, 182.3, 0.6, M.steelDark, 11.2);
  const rf = new THREE.Mesh(worldBox(32.6, 0.3, 17), M.roof); rf.position.copy(P(414.1, 189.2, 11)); rf.rotation.x = -0.085; rf.castShadow = true; rf.receiveShadow = true; g.add(rf);
  // buffalo side (west): manger along the back wall, water trough, toori heap, dung heap with dung cakes drying on the wall
  box(g, 400, 192.6, 418, 195.6, 2.4, M.concrete, 0.3); box(g, 400.4, 193, 417.6, 195.2, 0.3, M.crop, 2.5);
  trough(g, 401, 168, 408, 170.6, 2.2, M.concrete, M.water, 0.3);
  mound(g, 413.4, 170.8, 3.9, 3.6, 4.4, M.straw, 0.3);
  mound(g, 402, 176.8, 2.4, 2.8, 1.2, M.soil, 0.3);
  for (let y = 170; y < 180; y += 1.3) for (let z = 1.2; z < 3.6; z += 1.1) box(g, 398.9, y, 399.1, y + 0.8, 0.8, M.stoneDark, z, false);
  box(g, 418.5, 166.4, 419.1, 195.6, 4.5, M.brick);                                              // divider between buffaloes and goats
  // three at the manger with a calf, one lying in the sun
  [[402.6, 0.05], [407.6, -0.08], [412.4, 0.1]].forEach(([x, heading], i) => place(g, 'buffalo', x, 188.3 + i % 2 * .4, 0.8, { variant: 'standing', heading }));
  place(g, 'buffalo', 416, 187.4, 0.8, { variant: 'standing', heading: 0.25, scale: 0.58 }); place(g, 'buffalo', 408.4, 177.8, 0.3, { variant: 'lying', heading: 1.75 });
  // goat side (east): raised slatted platform + ramp, hay rack, small paddock
  box(g, 419.8, 186, 428.8, 195.4, 2.4, M.wood, 0.3); for (let x = 420.2; x < 428.6; x += 0.9) box(g, x, 185.8, x + 0.45, 195.4, 0.1, M.timber, 2.7, false);
  const rp = new THREE.Mesh(worldBox(2.4, 0.25, 5), M.wood); rp.position.copy(P(424, 183.6, 1.6)); rp.rotation.x = 0.47; g.add(rp);
  box(g, 420.5, 194.9, 428.2, 195.5, 1.7, M.straw, 5.1); for (let x = 420.6; x < 428.3; x += 0.75) box(g, x, 194.7, x + 0.1, 194.8, 2, M.steelGreen, 5); [5, 6.9].forEach(z => box(g, 420.5, 194.65, 428.2, 194.85, 0.12, M.steelGreen, z));   // hay rack
  [[422, 192.4, 0.1, 'browsing', 2], [425.2, 192.3, -0.15, 'browsing', 1], [427, 188, 1.4, 'lying', 1]].forEach(([x, y, heading, variant, seed]) => place(g, 'goat', x, y, 2.8, { variant, heading, seed }));   // at the hay rack
  [[422, 175, 2.2, 'standing', 1], [426, 172.6, -2.6, 'standing', 2], [424.6, 179, 0.6, 'kid', 1], [426, 178.2, 1.8, 'kid', 1], [421.4, 171, 2.9, 'lying', 1]].forEach(([x, y, heading, variant, seed]) => place(g, 'goat', x, y, 0.3, { variant, heading, seed }));
  box(g, 420, 167.5, 424, 169, 1.2, M.concrete, 0.3);                                              // goats' water trough
  place(g, 'worker', 414.6, 176.2, 0.3, { variant: 'shovelling', heading: face(414.6, 176.2, 413.6, 172), seed: 2, idle: 'farmC' });   // forks straw for the evening feed
  tag(g, Lr, { name: 'Buffalo + goat shed', status: 'new', notes: 'v11, on the east end of the south farm, next to the farmer residence and behind (north of) the silos. Open-fronted shed facing south for winter sun: 9 ft brick back wall, mono-pitch GI roof on steel posts, concrete floor with a urine drain. Buffalo side (≈20 × 14 ft covered + dry lot): concrete manger along the back wall, water trough, toori (wheat straw) heap, dung heap with dung cakes drying on the wall. Room for ≈4–5 buffaloes plus a calf at ≈45 sq ft covered each. Goat side (≈10 × 14 ft): raised slatted platform with a ramp and hay rack, small paddock and trough, room for ≈8–10 goats. Gate onto the farmer’s path for fodder trolleys and dung removal; the dung goes to the farm’s compost bins next door. Kept downwind-ish at the far east end, away from the offices and the owners’ apartments.', round: 11 });
  label(g, 'Buffalo + goat shed', 414, 184, 15, '', 1);
  return g;
}

// ---------- farmer's path: residence gate → past the shed → through the freed 4th-silo spot → branch road ----------
function farmerPath(parent, Pr) {
  const g = new THREE.Group(); parent.add(g);
  slabR(g, Pr, 0.38, M.brickFace);
  [[Pr.x1 - .4, Pr.y1, Pr.x1, Pr.y2], [Pr.x2, Pr.y1, Pr.x2 + .4, Pr.y2]].forEach(([a, b, c, d]) => box(g, a, b, c, d, 0.6, M.slab, 0.1, false));   // kerbs
  [150, 182].forEach(y => place(g, 'lamp', Pr.x1 - .3, y, 0, { variant: 'single arm', height: 12.5, heading: -PI / 2 }));
  place(g, 'man', 434.5, 160, 0.38, { variant: 'walking', heading: 0, seed: 1, walk: { a: [434.5, 137], b: [434.5, 192], speed: 4 } });
  tag(g, Pr, { name: 'Farmer’s path', status: 'new', notes: 'v11: 8 ft brick-paved path from the farmer residence’s gate south past the buffalo + goat shed, across the silo strip where the 4th silo used to be, to the branch road and the main compound. Wide enough for a motorbike or a small fodder trolley, with a kerb on each side and two lamp posts.', round: 11 });
  label(g, 'Farmer’s path', 434.5, 150, 3, '', 2);
  return g;
}

// ---------- v13: owners' backyard (east of the building, towards the farm): lawn, sitting area, swing, gate into the farm ----------
function backyard(parent, B) {
  const g = new THREE.Group(); parent.add(g);
  slabR(g, B, 0.3, M.grass);
  slab(g, [[277, 221], [281.5, 221], [281.5, 237], [277, 237]], 0.36, M.stone);                                // landing at the residents' door
  slab(g, [[277, 237], [280, 237], [280, 262], [277, 262]], 0.34, M.slab);                                      // path to the drop-off
  slab(g, [[282, 201], [290, 201], [290, 209], [282, 209]], 0.36, M.stone);                                     // sitting area
  box(g, 284.5, 203.5, 287.5, 206.5, 0.2, M.wood, 2.4); box(g, 285.8, 204.8, 286.2, 205.2, 2.4, M.wood, 0.3);
  [[283.2, 205], [288.8, 205], [286, 202.2], [286, 207.8]].forEach(([x, y]) => box(g, x - .6, y - .6, x + .6, y + .6, 1.75, M.wood, 0.36));
  [[283, 214], [289, 214]].forEach(([x, y]) => box(g, x - .2, y - .2, x + .2, y + .2, 7, M.steelDark, 0.3));   // swing (jhoola)
  box(g, 283, 213.8, 289, 214.2, 0.3, M.steelDark, 7); box(g, 284.5, 213.4, 287.5, 214.6, 0.25, M.wood, 2.2);
  [[285, 214, 2.4, 9.3], [287, 214, 2.4, 9.3]].forEach(([x, y, z1, z2]) => strut(g, [x, y, z1], [x, y, z2 - 2.3], 0.06, M.steel));
  hedge(g, B.x2 - 1.2, B.y1, B.x2, 208.5); hedge(g, B.x2 - 1.2, 212.5, B.x2, B.y2);   // hedge with a gate into the farm
  box(g, B.x2 - .9, 208.5, B.x2 - .7, 212.5, 3, M.wood, 0.3);
  hedge(g, 280, B.y1, B.x2 - 1, B.y1 + 1.2); hedge(g, 281.5, B.y2 - 1.2, B.x2 - 1, B.y2);
  trees(g, [[287, 220.5, 0.45, 0], [279.5, 200, 0.3, 0]], 64);
  // the owner sits outside, his wife comes from the residents' door; pots on the landing
  place(g, 'man', 284.1, 205, 0.36, { variant: 'sitting', heading: -PI / 2, seed: 1 }); place(g, 'woman', 281.2, 211, 0.3, { variant: 'walking', heading: PI - 0.3, seed: 2 });
  [[277.9, 222], [277.9, 236]].forEach(([x, y], i) => place(g, 'shrub', x + .5, y, 0.36, { variant: 'potted plant', seed: 1, heading: i * 2, scale: 0.8 })); place(g, 'shrub', 289.6, 223.6, 0.3, { variant: 'bougainvillea', seed: 1, scale: 0.75 }); row(g, 'roses', [283, 198.6], [290, 198.6], 2.6, 0.3, 0.68);
  tag(g, B, { name: 'Owners’ backyard', status: 'new', notes: 'v13: private garden for the owners’ flats on the east side of the building, towards the farm (taken from the west 12 ft of the north organic farm plus the 3 ft strip inside the plot). The residents’ entrance opens onto a stone landing here; a path runs north to the drop-off. Sitting area, a swing (jhoola), shade tree, hedges, and a gate straight into the organic farm.', round: 13 });
  label(g, 'Backyard', 285, 211, 3, '', 2);
  return g;
}

// ---------- v14: existing solar shed — shade garden + goat & chicken yard underneath (no cars) ----------
function solarShed(parent, S) {
  const so = new THREE.Group(); parent.add(so);
  const colY = [227.6, 243.2, 263.8, 279.6], colX = [284, 301, 318, 335, 352, 369, 386, 403, 417];
  colX.forEach(x => colY.forEach(y => box(so, x - .4, y - .4, x + .4, y + .4, 12.5 + (y - S.y1) * 0.12, M.steel)));
  for (let i = 0; i < 4; i++) {                                                                  // panel rows (hidden in Cut-away so you can see underneath)
    const yc = S.y1 + 7 + i * 13.3, len = S.x2 - S.x1 - 2;
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 11), M.solar);
    const uv = pnl.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len, uv.getY(k) * 11);
    pnl.position.copy(P((S.x1 + S.x2) / 2, yc, 15 + i * 1.6)); pnl.rotation.x = 0.33; pnl.castShadow = true; pnl.receiveShadow = true; pnl.userData.cut = true; so.add(pnl);
  }
  box(so, 284, 228.6, 404, 229.2, 0.4, M.steelDark, 11);                                          // cable tray (conduit kept above goat height)
  box(so, 404, 229, 415, 237, 9, M.brick); box(so, 403.6, 228.6, 415.4, 237.4, 0.5, M.slab, 9);    // inverter room
  box(so, 280, 226.5, 283.6, 280.5, 0.32, M.slab, 0);                                             // walkway along the west edge
  // ---- west half: shade garden (x 283.6–350) — raised beds of crops that cope with the panels' shade ----
  const GX = 350;
  slab(so, [[283.6, 226.5], [GX, 226.5], [GX, 280.5], [283.6, 280.5]], 0.42, M.straw);
  const segs = [[285, 300], [302, 317], [319, 334], [336, 348.6]];
  // seven rows of beds: two pairs share a crop each, the last of the middle three has one of its own
  const crops = ['spinach', 'coriander', 'lettuce', 'ginger', 'mint', 'saag', 'turmeric', 'methi'], fruit = fruits(), at = (i, j) => crops[(i + j * 3) % 8];
  segs.forEach(([x1, x2], i) => { [[229.6, 238.7], [245, 254], [266, 275]].forEach(([y1, y2], j) => bedPair(so, x1, y1, x2, y2, 3.5, [at(i, j)], fruit, true)); bed(so, x1, 256, x2, 259.5); crop(so, at(i, 3), (x1 + x2) / 2, 257.75, 0.12, x2 - x1, fruit, { k: 0.35, flat: true }); });
  pick(so, fruit);
  waterTank(so, 345, 241.8, 0.42);                                                                // for the drip lines
  place(so, 'worker', 309, 242, 0.42, { variant: 'shovelling', heading: 0, seed: 2 }); place(so, 'woman', 327, 262.4, 0.42, { variant: 'carrying', heading: PI / 2, seed: 1 }); place(so, 'woman', 296, 240.8, 0.42, { variant: 'standing', heading: PI, seed: 3 });
  // fence between garden and yard, gate in the middle
  [[GX, 226.8, GX, 250.5], [GX, 255.5, GX, 280.2]].forEach(([a, b, c, d]) => { panel(so, [a, b], [c, d], 0.3, 4, M.railGreen); for (let y = b; y <= d; y += 6) box(so, a - .15, y - .15, a + .15, y + .15, 4.5, M.wood, 0); });
  box(so, GX - .1, 250.5, GX + .1, 255.5, 4, M.wood, 0.3);
  // ---- east half: goat + chicken yard (x 350–417.7) ----
  slab(so, [[GX, 226.5], [S.x2, 226.5], [S.x2, 280.5], [GX, 280.5]], 0.28, M.grass);
  [[402.5, 227.5, 402.5, 238.5], [402.5, 238.5, 416.5, 238.5]].forEach(([a, b, c, d]) => panel(so, [a, b], [c, d], 0.3, 4, M.railGreen));   // inverter room fenced off
  panel(so, [GX, 226.8], [402.5, 226.8], 0.3, 4, M.railGreen);                                    // keeps animals out of the farm
  // chicken coop on legs with ramp + fenced run
  [[396, 266], [406, 266], [396, 276], [406, 276]].forEach(([x, y]) => box(so, x - .25, y - .25, x + .25, y + .25, 2.2, M.wood, 0.3));
  box(so, 395.5, 265.5, 406.5, 276.5, 5, M.timber, 2.5);
  const cr = new THREE.Mesh(worldBox(12.4, 0.3, 12.4), M.roof); cr.position.copy(P(401, 271, 8.1)); cr.rotation.x = -0.18; cr.castShadow = true; so.add(cr);
  const rp = new THREE.Mesh(worldBox(1.6, 0.15, 5), M.wood); rp.position.copy(P(398, 263.2, 1.4)); rp.rotation.x = 0.5; so.add(rp);
  [[[391, 258], [411, 258]], [[391, 258], [391, 279.5]], [[411, 258], [411, 279.5]]].forEach(([a, b]) => panel(so, a, b, 0.3, 4.5, M.railGreen));
  box(so, 392, 259, 394, 260.5, 0.8, M.steelBlue, 0.3); cyl(so, 408, 260, 0.7, 1.2, M.steelBlue, 0.3, 10);   // feeder + drinker
  // hay rack, water trough
  box(so, 356, 270, 366, 271, 4, M.wood, 0.3); box(so, 356.4, 270.1, 365.6, 270.9, 2.6, M.straw, 1.2);
  trough(so, 356, 231, 363, 233.5, 2, M.concrete, M.water, 0.3);
  // goats at the hay rack, the trough and in the shade; free-range hens, a few in the run
  [[359, 267.4, 0, 'browsing', 1], [363, 267.5, 0.1, 'browsing', 2], [359.5, 236.2, PI, 'standing', 1], [374, 246, -1.2, 'standing', 2], [376.4, 247.6, 0.7, 'kid', 1], [381, 268, 2.6, 'lying', 1], [387, 240, -0.4, 'standing', 1]].forEach(([x, y, heading, variant, seed]) => place(so, 'goat', x, y, 0.3, { variant, heading, seed }));
  const hr = rng(142), hen = (x, y, k) => place(so, 'hen', x, y, 0.3, { variant: ['pecking', 'hen', 'pecking', 'hen', 'pecking', 'rooster'][k % 6], heading: hr() * 6.3 });
  for (let k = 0; k < 15; k++) hen(k < 6 ? 394 + hr() * 12 : 356 + hr() * 32, k < 6 ? 249 + hr() * 6 : 243 + hr() * 33, k); [[396, 260.8], [403, 261.6], [406, 263]].forEach(([x, y], k) => hen(x, y, k));
  place(so, 'man', 400, 247.4, 0.3, { variant: 'talking', heading: 0, seed: 3 }); decal(so, 400, 252.5, 11, 8, 'paddy', 0, 0.28);   // the farmer throws grain to the hens
  tag(so, S, { name: 'Solar shed · shade garden + goat & chicken yard', status: 'existing', size: '137.7 × 54 ft', area: '7,436 sq ft',
    notes: 'v14: no cars under the solar shed. West half (≈66 × 54 ft): a shade garden of raised beds with drip lines, growing crops that cope with the panels’ shade — spinach (palak), coriander (dhania), mint (podina), lettuce, methi, mustard greens (saag), ginger (adrak) and turmeric (haldi). East half (≈68 × 54 ft): a fenced yard for goats and free-range hens on grass, with a hay rack, water trough and a chicken coop on legs with a fenced run (≈30–40 birds). A gate in the farmer residence’s wall opens straight into the yard so the farmer can look after them, and a gate links the yard and the garden. The shade keeps soil, plants and animals cooler in a 45 °C summer and cuts water loss. Panel-washing water can run onto the beds. The inverter room is fenced off, all cables stay in conduit above goat height (goats chew), and nothing climbable is left by the columns. Cut-away hides the panels so you can see underneath. Note: the ≈24-car parking this was going to give is gone.', round: 14 });
  label(so, 'Solar shed · shade garden', 316, 253.5, 22, '', 1);
  label(so, 'Goats + hens', 383, 253.5, 22, '', 1);
  return so;
}
