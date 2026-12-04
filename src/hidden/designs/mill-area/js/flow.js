// Material flow overlay: truck routes on the ground, process hops as arcs above roofs, animated chevrons.
import * as THREE from 'three';
import { P } from './lib.js';

const COL = { paddy: 0xf0a020, rice: 0x2fbf71, husk: 0x9b6a35, steam: 0x8fd3ff, wheat: 0xd8c46a, flour: 0xe35d7a };
export const FLOW_LEGEND = [['Paddy', COL.paddy], ['Rice', COL.rice], ['Husk', COL.husk], ['Steam', COL.steam], ['Wheat', COL.wheat], ['Flour', COL.flour]];

const runners = [];

function polyCurve(pts, h) {
  const cp = new THREE.CurvePath();
  for (let i = 0; i < pts.length - 1; i++) cp.add(new THREE.LineCurve3(P(...pts[i], h), P(...pts[i + 1], h)));
  return cp;
}
function line3(pts) {
  const cp = new THREE.CurvePath();
  for (let i = 0; i < pts.length - 1; i++) cp.add(new THREE.LineCurve3(P(...pts[i]), P(...pts[i + 1])));
  return cp;
}
function arc(a, b, ha, hb, peak) {
  const mid = P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, peak);
  return new THREE.QuadraticBezierCurve3(P(...a, ha), mid, P(...b, hb));
}
function add(group, curve, color, r = 0.9, n = 6, speed = 0.06) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, Math.round(curve.getLength() / 3)), r, 8, false), mat);
  tube.renderOrder = 4; group.add(tube);
  const cg = new THREE.ConeGeometry(r * 2.6, r * 6, 12); 
  const cm = new THREE.MeshBasicMaterial({ color });
  const L = curve.getLength();
  for (let i = 0; i < n; i++) {
    const c = new THREE.Mesh(cg, cm); c.renderOrder = 5; group.add(c);
    runners.push({ c, curve, t: i / n, v: speed * 100 / L });
  }
}

export function build(scene) {
  const g = new THREE.Group(); g.name = 'flow'; scene.add(g);
  // v38: three layers — shared (rice + flour mill process, both land modes), Current Land truck routes (old weighbridge at the end of
  // the main road), Extended Land truck routes + the land behind (weighbridge 2 at the back gate, godown, drying floor, silos)
  const cur = new THREE.Group(); cur.name = 'flowCurrent'; cur.userData.backOff = true; g.add(cur);
  const ext = new THREE.Group(); ext.name = 'flowExtended'; ext.userData.back = true; g.add(ext);
  // v20: the weighbridge is at the south end of the main road. Every truck crosses it southbound, then loops back one-way:
  // west along the back lane behind finished goods, north up the west lane, east along the east–west lane, north on the main road.
  // v23: the loop now goes round the one rice mill hall: back lane → west lane (by the boiler) → open yard → strip in front of the office
  const WEIGH_LOOP = [[213, 100], [209.5, 92], [209.5, 26], [200, 12], [180, 8], [62, 8], [50.6, 18], [50.6, 110], [64, 118], [190, 118]];
  // inbound paddy truck: gate -> south on the main road -> weighbridge -> loop back -> north on the main road -> drying loop -> paddy store door
  add(cur, polyCurve([[207.5, 610], [213, 580], ...WEIGH_LOOP, [201, 130], [201, 390], [190, 402], [51, 402], [51, 300], [44, 300]], 2.2), COL.paddy, 1.1, 22, 0.09);
  // outbound rice truck: apron -> east–west lane -> south onto the weighbridge -> loop back -> north on the main road -> gate
  add(cur, polyCurve([[186.8, 62], [186.8, 22], [176, 8], [62, 8], [50.6, 18], [50.6, 110], [64, 118], [190, 118], [206, 106], ...WEIGH_LOOP.slice(1), [201, 130], [201, 560], [203, 590], [205, 612]], 2.2), COL.rice, 1.1, 26, 0.09);
  // process path: store -> intake conveyor -> elevators/pre-cleaner -> tower -> dryer -> tempering bins -> milling hall -> finished goods
  add(g, polyCurve([[37, 172], [41.8, 160], [41.8, 94], [39.5, 92]], 14), COL.paddy, 0.8, 5);
  add(g, arc([38.5, 91.5], [22, 106], 50, 61, 76), COL.paddy, 0.8, 3);    // intake -> top bin
  add(g, arc([24, 118], [22, 138], 44, 62, 68), COL.paddy, 0.8, 3);       // tower -> dryer
  add(g, arc([22, 145], [14, 157], 61, 38, 64), COL.paddy, 0.8, 3);       // dryer -> tempering bins
  add(g, line3([[39, 157, 30], [46.5, 157, 30], [59.5, 106, 29.5], [62, 104, 27]]), COL.paddy, 0.8, 4);   // bins -> belt gallery -> rice mill hall (v23)
  add(g, polyCurve([[66, 102], [122, 99], [122, 79], [66, 79], [64, 70], [96, 58], [111, 50]], 14), COL.rice, 0.8, 9);   // through the milling line (3 rows)
  add(g, arc([118, 44], [136, 42], 14, 9, 20), COL.rice, 0.8, 2);         // product bins -> packing
  add(g, arc([160, 60], [186.8, 62], 12, 9, 20), COL.rice, 0.8, 3);      // finished goods -> dock -> truck
  add(g, arc([104.5, 101], [68, 40], 27, 14, 32), COL.husk, 0.7, 4);      // aspirator -> husk bay
  add(g, arc([60, 44], [24, 44], 16, 12, 22), COL.husk, 0.7, 3);          // husk bay -> boiler (overhead belt)
  add(g, polyCurve([[20, 46], [20, 100]], 15.5), COL.steam, 0.7, 5);      // steam main -> saila
  // flour mill (one building): bagged wheat unloaded on the north apron -> intake pit -> elevator -> cleaning floor;
  // flour by pneumatic line to the packing hall -> dispatch from the west strip -> weighbridge (end of the main road) -> loop back -> gate
  add(cur, polyCurve([[207.5, 610], [213, 580], ...WEIGH_LOOP.slice(0, -1), [190, 118], [226, 124], [300, 124], [318, 105], [330, 104.5]], 2.2), COL.wheat, 1.1, 22, 0.09);
  add(cur, arc([340, 99], [356, 92], 6, 4, 10), COL.wheat, 0.8, 2);
  add(cur, arc([356, 92], [366, 80], 4, 62, 84), COL.wheat, 0.8, 3);
  add(g, line3([[372, 52, 60], [372, 52, 8], [362, 40, 31], [296, 40, 31], [290, 36, 8]]), COL.flour, 0.8, 6);
  add(cur, polyCurve([[239, 32], [229.5, 40], [229.5, 102], [218, 101], ...WEIGH_LOOP.slice(1), [201, 130], [201, 560], [203, 590], [205, 612]], 2.2), COL.flour, 1.1, 20, 0.09);

  // ---- v38: Extended Land. The old weighbridge is gone; weighbridge 2 sits in the westbound (inbound) lane just inside the back gate.
  // Loads from the back gate cross it straight away. Loads that start inside (front gate, rice docks, flour mill) go south on the main road,
  // east across the flour yard (between the silos and the truck bays), north up the intake lane and west over the scale.
  const SOUTH = (x0) => [[x0, 0], [213, -150], [222, -166], [425, -166], [433, -158], [433, -76], [424, -62]];       // main road → flour yard → intake lane
  const WEST = [[360, -62], [226, -62]];                                                                     // over weighbridge 2, west along the link
  const NORTH = [[208, -56], [201.5, -46], [201.5, 0]];                                                    // right onto the main road, northbound
  const BACKIN = [[480, -56], [446, -56], [430, -62]];                                                     // in at the back gate (village street)
  // paddy from the village side: back gate → weighbridge 2 → link → main road south → tipped on the drying floor
  add(ext, polyCurve([...BACKIN, ...WEST, [214, -72], [213, -140], [205, -146], [172, -146]], 2.2), COL.paddy, 1.1, 16, 0.09);
  add(ext, arc([158, -170], [107, -148], 1.2, 3, 14), COL.paddy, 0.8, 3);                                  // dried paddy bagged into the godown (east shutter)
  // godown → hopper by the north door → elevator → belt gallery at 25 ft over the back lane + west lane → saila intake elevator
  add(ext, line3([[58, -30, 1.5], [52, -20, 1.5], [46, -14, 2], [46, -14, 29], [46.5, -8, 26.5], [46.5, 84, 26.5], [41, 90, 22], [38.5, 91.5, 20]]), COL.paddy, 0.8, 9, 0.07);
  // paddy from the front gate: down the main road, round through the flour yard, over weighbridge 2, back north to the drying loop + paddy store
  add(ext, polyCurve([[207.5, 610], [213, 580], [213, 2], ...SOUTH(213).slice(1), ...WEST, ...NORTH, [201.5, 390], [190, 402], [51, 402], [51, 300], [44, 300]], 2.2), COL.paddy, 1.1, 34, 0.09);
  // rice out: east dock → back lane → main road south → flour yard → weighbridge 2 → main road north → front gate
  add(ext, polyCurve([[186.8, 62], [186.8, 22], [196, 10], [213, 2], ...SOUTH(213).slice(1), ...WEST, ...NORTH, [201.5, 560], [203, 590], [205, 612]], 3.0), COL.rice, 1.1, 30, 0.09);
  // wheat in: back gate → weighbridge 2 → link → main road south → flour yard → tipped at the intake pit → out at the back gate
  add(ext, polyCurve([...BACKIN, ...WEST, [214, -72], [213, -150], [222, -166], [410, -166], [420, -160], [420, -148], [428, -136], [429, -80], [432, -52], [446, -50], [480, -50]], 3.8), COL.wheat, 1.1, 22, 0.09);
  // wheat: pit → elevator → top gallery over the 4 silos; then out of the silos → elevator → bridge conveyor → the mill's cleaning floor
  add(ext, arc([420, -154], [430, -128], 1, 6, 12), COL.wheat, 0.8, 2);
  add(ext, line3([[430, -126, 6], [430, -126, 64], [426, -126, 59.6], [244, -126, 59.6]]), COL.wheat, 0.8, 10, 0.07);
  add(ext, line3([[430, -121, 65], [410, 29, 57], [398, 42, 60], [376, 50, 60]]), COL.wheat, 0.8, 8, 0.07);
  // flour out: west strip → main road south → flour yard → weighbridge 2 → main road north → front gate
  add(ext, polyCurve([[239, 32], [229.5, 40], [229.5, 102], [218, 104], [213, 96], ...SOUTH(213).slice(1), ...WEST, ...NORTH, [201.5, 560], [203, 590], [205, 612]], 4.6), COL.flour, 1.1, 30, 0.09);
  g.visible = false;
  return g;
}

const up = new THREE.Vector3(0, 1, 0);
export function tick(dt) {
  for (const r of runners) {
    r.t = (r.t + r.v * dt) % 1;
    r.curve.getPointAt(r.t, r.c.position);
    r.c.quaternion.setFromUnitVectors(up, r.curve.getTangentAt(r.t).normalize());
  }
}
