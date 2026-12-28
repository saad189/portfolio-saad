// Material flow overlay: truck routes on the ground, process hops as arcs above roofs, animated chevrons.
import * as THREE from 'three';
import { P } from './lib.js';

const COL = { paddy: 0xf0a020, rice: 0x2fbf71, husk: 0x9b6a35, steam: 0x8fd3ff, wheat: 0xd8c46a, flour: 0xe35d7a };
export const FLOW_LEGEND = [['Paddy', COL.paddy], ['Rice', COL.rice], ['Husk', COL.husk], ['Steam', COL.steam], ['Wheat', COL.wheat], ['Flour', COL.flour]];

// ---------- the truck routes, [x, y] in plan feet, in driving order. The overlay below draws them and js/work.js drives the trucks along them ----------
// v20: the weighbridge is at the south end of the main road. Every truck crosses it southbound, then loops back one-way:
// west along the back lane behind finished goods, north up the west lane, east along the east–west lane, north on the main road.
// v23: the loop now goes round the one rice mill hall: back lane → west lane (by the boiler) → open yard → strip in front of the office
const WEIGH_LOOP = [[213, 100], [209.5, 92], [209.5, 26], [200, 12], [180, 8], [62, 8], [50.6, 18], [50.6, 110], [64, 118], [190, 118]];
// ---- v38: Extended Land. The old weighbridge is gone; weighbridge 2 sits in the westbound (inbound) lane just inside the back gate.
// Loads from the back gate cross it straight away. Loads that start inside (front gate, rice docks, flour mill) go south on the main road,
// east across the flour yard (between the silos and the truck bays), north up the intake lane and west over the scale.
const SOUTH = [[213, -150], [222, -166], [425, -166], [433, -158], [433, -76], [424, -62]];                 // main road → flour yard → intake lane
const WEST = [[360, -62], [226, -62]];                                                                     // over weighbridge 2, west along the link
const NORTH = [[208, -56], [201.5, -46], [201.5, 0]];                                                    // right onto the main road, northbound
const BACKIN = [[480, -56], [446, -56], [430, -62]];                                                     // in at the back gate (village street)
// ---- v43: Ultra Extended Land
const IN = [[62, 600], [64, 548], [78.3, 532], [78.3, 418], [70, 410], [62.6, 398]];                       // gate → waiting lane → in-scale → spine
const OUT = [[50.6, 420], [50.6, 495], [52, 548], [54, 600]];                                              // out-scale → gate
// v54: scales 50 ft further south, entry lane at y 150–182 with the intake pit; the silos stand behind the mill
const FIN = [[431, 690], [431, 640], [430.8, 300], [430.8, 190], [424, 170], [404, 166], [354, 166]];
const FLOOP = [[297, 166], [297, 140], [305, 118], [395, 118], [413, 130], [413.2, 300], [413.2, 640], [413, 690]];
// v53: the hub's loop ends at y −278 in Super Ultra (land to −608) and at y −202 in Ultra (Extended Land's land behind)
const hub = (yS) => {
  const HUB = [[62.6, 2], [70, -8], [190, -8], [200.6, -24], [200.6, yS + 1], [188, yS], [24, yS], [12, yS + 8], [12, -24], [24, -8], [44, -6], [50.6, 4]];
  return {
    // v45: paddy in → down the spine to the hub, tipped on the drying floor (all the drying), round the loop and out
    paddy: [...IN, [62.6, 10], ...HUB, [50.6, 400], ...OUT],
    // v51: tractor-trolleys from the villages: houses + farms gate → houses street → round the roundabout (clockwise) → main road → hub gate
    trolley: [[470, -346], [440, -342], [262, -342], [250, -356], [226, -381], [203, -358], [214, -338], [220, -322], [220, yS - 14], [212, yS - 2], [196, yS - 2], [150, yS - 2]],
    // bagged dry paddy: round the loop → spine north → the godown's west doors → hopper → belt over the spine → paddy store
    bagged: [[100, yS + 38], [100, yS], [24, yS], [12, yS + 8], [12, -24], [24, -8], [44, -6], [50.6, 4], [50.6, 278], [62, 290], [78, 295]],
  };
};
export const ROUTES = {
  current: {
    // inbound paddy truck: gate -> south on the main road -> weighbridge -> loop back -> north on the main road -> drying loop -> paddy store door
    paddy: [[207.5, 610], [213, 580], ...WEIGH_LOOP, [201, 130], [201, 390], [190, 402], [51, 402], [51, 300], [44, 300]],
    // outbound rice truck: apron -> east–west lane -> south onto the weighbridge -> loop back -> north on the main road -> gate
    rice: [[186.8, 62], [186.8, 22], [176, 8], [62, 8], [50.6, 18], [50.6, 110], [64, 118], [190, 118], [206, 106], ...WEIGH_LOOP.slice(1), [201, 130], [201, 560], [203, 590], [205, 612]],
    wheat: [[207.5, 610], [213, 580], ...WEIGH_LOOP.slice(0, -1), [190, 118], [226, 124], [300, 124], [318, 105], [330, 104.5]],
    flour: [[239, 32], [229.5, 40], [229.5, 102], [218, 101], ...WEIGH_LOOP.slice(1), [201, 130], [201, 560], [203, 590], [205, 612]],
  },
  extended: {                                                                                             // Extended and Super Extended Land
    // paddy from the village side: back gate → weighbridge 2 → link → main road south → tipped on the drying floor
    backPaddy: [...BACKIN, ...WEST, [214, -72], [213, -140], [205, -146], [172, -146]],
    // v44: paddy from the front gate: down the main road, round through the flour yard, over weighbridge 2, south onto the drying floor
    frontPaddy: [[207.5, 610], [213, 580], [213, 2], ...SOUTH, ...WEST, [214, -72], [213, -150], [205, -160], [176, -160]],
    // v44: dried, bagged paddy: drying floor → main road north → the drying loop → the godown where the yard was (west doors) → belt into the store's intake → saila
    bagged: [[150, -60], [190, -40], [201.5, -20], [201.5, 395], [190, 402], [56, 402], [56, 330]],
    // rice out: east dock → back lane → main road south → flour yard → weighbridge 2 → main road north → front gate
    rice: [[186.8, 62], [186.8, 22], [196, 10], [213, 2], ...SOUTH, ...WEST, ...NORTH, [201.5, 560], [203, 590], [205, 612]],
    // wheat in: back gate → weighbridge 2 → link → main road south → flour yard → tipped at the intake pit → out at the back gate
    wheat: [...BACKIN, ...WEST, [214, -72], [213, -150], [222, -166], [410, -166], [420, -160], [420, -148], [428, -136], [429, -80], [432, -52], [446, -50], [480, -50]],
    // flour out: west strip → main road south → flour yard → weighbridge 2 → main road north → front gate
    flour: [[239, 32], [229.5, 40], [229.5, 102], [218, 104], [213, 96], ...SOUTH, ...WEST, ...NORTH, [201.5, 560], [203, 590], [205, 612]],
  },
  ultra: {
    superOnly: hub(-278), extOnly: hub(-202),                                                             // Super Ultra's and Ultra's drying hub
    // rice out: empty truck in → spine → hub north lane → east lane (east docks) → truck strip (north docks) → spine → out
    rice: [...IN, [62.6, 10], [70, -6], [190, -6], [200.6, 4], [200.6, 108], [196, 122], [80, 122], [60, 128], [50.6, 140], [50.6, 420], ...OUT.slice(1)],
    // wheat in: east gate → in-scale → intake lane (pit) → aisle → apron → flour road → out-scale → gate
    wheat: [...FIN, [346, 166], ...FLOOP],
    // flour out: packing → conveyor to the north docks → apron → flour road → out-scale → gate
    flour: [...FIN, ...FLOOP.slice(0, 3), [330, 118], [380, 118], ...FLOOP.slice(4)],
  },
};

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
  const ext = new THREE.Group(); ext.name = 'flowExtended'; ext.userData.back = true; ext.userData.ultraOff = true; g.add(ext);
  add(cur, polyCurve(ROUTES.current.paddy, 2.2), COL.paddy, 1.1, 22, 0.09);
  add(cur, polyCurve(ROUTES.current.rice, 2.2), COL.rice, 1.1, 26, 0.09);
  // process path: store -> intake conveyor -> elevators/pre-cleaner -> tower -> dryer -> tempering bins -> milling hall -> finished goods
  add(g, polyCurve([[37, 172], [41.8, 160], [41.8, 94], [39.5, 92]], 14), COL.paddy, 0.8, 5);
  add(g, arc([38.5, 91.5], [22, 106], 50, 61, 76), COL.paddy, 0.8, 3);    // intake -> top bin
  add(g, arc([24, 118], [22, 138], 44, 62, 68), COL.paddy, 0.8, 3);       // tower -> dryer
  add(g, arc([22, 145], [14, 157], 61, 38, 64), COL.paddy, 0.8, 3);       // dryer -> tempering bins
  // v43: the hall-related paths sit at the plan's hall; Ultra Extended Land has its own copy with the hall 10.6 ft east
  const hallP = new THREE.Group(); hallP.name = 'flowHall'; hallP.userData.ultraOff = true; g.add(hallP);
  hallFlow(hallP, 0);
  add(g, polyCurve([[20, 46], [20, 100]], 15.5), COL.steam, 0.7, 5);      // steam main -> saila
  // flour mill (one building): bagged wheat unloaded on the north apron -> intake pit -> elevator -> cleaning floor;
  // flour by pneumatic line to the packing hall -> dispatch from the west strip -> weighbridge (end of the main road) -> loop back -> gate
  add(cur, polyCurve(ROUTES.current.wheat, 2.2), COL.wheat, 1.1, 22, 0.09);
  add(cur, arc([340, 99], [356, 92], 6, 4, 10), COL.wheat, 0.8, 2);
  add(cur, arc([356, 92], [366, 80], 4, 62, 84), COL.wheat, 0.8, 3);
  add(g, line3([[372, 52, 60], [372, 52, 8], [362, 40, 31], [296, 40, 31], [290, 36, 8]]), COL.flour, 0.8, 6);
  add(cur, polyCurve(ROUTES.current.flour, 2.2), COL.flour, 1.1, 20, 0.09);

  // ---- v38: Extended Land
  const far = ROUTES.extended;
  add(ext, polyCurve(far.backPaddy, 2.2), COL.paddy, 1.1, 16, 0.09);
  add(ext, arc([172, -146], [120, -120], 1.2, 1, 10), COL.paddy, 0.8, 3);                                  // spread on the drying floor (v44: all the drying)
  // v44: dried paddy → tipping pit on the floor's north edge → elevator → belt gallery at 25 ft over the back lane + west lane → saila intake elevator
  add(ext, line3([[60, -60, 1.5], [46, -33, 1.5], [46, -14, 2], [46, -14, 29], [46.5, -8, 26.5], [46.5, 84, 26.5], [41, 90, 22], [38.5, 91.5, 20]]), COL.paddy, 0.8, 9, 0.07);
  add(ext, polyCurve(far.frontPaddy, 2.2), COL.paddy, 1.1, 34, 0.09);
  add(ext, polyCurve(far.bagged, 3.0), COL.paddy, 1.1, 22, 0.09);
  add(ext, arc([58, 325], [80, 325], 1.5, 2, 9), COL.paddy, 0.8, 2);
  add(ext, line3([[82, 200, 4], [67, 194, 19.5], [44, 184, 19.5], [38.5, 177, 13], [37, 172, 14]]), COL.paddy, 0.8, 4, 0.07);
  add(ext, polyCurve(far.rice, 3.0), COL.rice, 1.1, 30, 0.09);
  add(ext, polyCurve(far.wheat, 3.8), COL.wheat, 1.1, 22, 0.09);
  // wheat: pit → elevator → top gallery over the 4 silos; then out of the silos → elevator → bridge conveyor → the mill's cleaning floor
  add(ext, arc([420, -154], [430, -128], 1, 6, 12), COL.wheat, 0.8, 2);
  add(ext, line3([[430, -126, 6], [430, -126, 64], [426, -126, 59.6], [244, -126, 59.6]]), COL.wheat, 0.8, 10, 0.07);
  add(ext, line3([[430, -121, 65], [410, 29, 57], [398, 42, 60], [376, 50, 60]]), COL.wheat, 0.8, 8, 0.07);
  add(ext, polyCurve(far.flour, 4.6), COL.flour, 1.1, 30, 0.09);
  const ul = new THREE.Group(); ul.name = 'flowUltra'; ul.userData.ultraOnly = true; g.add(ul);   // v43
  ultraFlow(ul);
  g.visible = false;
  return g;
}

// the rice mill hall's process paths, with the hall dx ft east of the plan (v43: Ultra Extended Land, dx 10.6)
function hallFlow(grp, dx) {
  add(grp, line3([[39, 157, 30], [46.5, 157, 30], [59.5 + dx, 106, 29.5], [62 + dx, 104, 27]]), COL.paddy, 0.8, 4);   // bins -> belt gallery -> rice mill hall (v23)
  const h = new THREE.Group(); h.position.x = dx; grp.add(h);
  add(h, polyCurve([[66, 102], [122, 99], [122, 79], [66, 79], [64, 70], [96, 58], [111, 50]], 14), COL.rice, 0.8, 9);   // through the milling line (3 rows)
  add(h, arc([118, 44], [136, 42], 14, 9, 20), COL.rice, 0.8, 2);         // product bins -> packing
  add(h, arc([160, 60], [186.8, 62], 12, 9, 20), COL.rice, 0.8, 3);      // finished goods -> dock -> truck
  add(h, arc([104.5, 101], [68, 40], 27, 14, 32), COL.husk, 0.7, 4);      // aspirator -> husk bay
  add(grp, arc([60 + dx, 44], [24, 44], 16, 12, 22), COL.husk, 0.7, 3);   // husk bay -> boiler (overhead belt)
}

// v43: Ultra Extended Land — three gates. Rice: west gate → waiting lanes → in-scale → spine → rice hub loop (v45: all the drying; godown at the front); rice trucks
// load at the hall's east + north docks and leave by the spine + out-scale. Flour: east gate → flour road → in-scale → intake lane (pit)
// → aisle → north apron (despatch docks) → flour road → out-scale.
function ultraFlow(ul) {
  hallFlow(ul, 10.6);
  [['superOnly', -278], ['extOnly', -202]].forEach(([flag, yS]) => {
    const h = new THREE.Group(); h.name = 'flowUltraHub_' + flag; h.userData[flag] = true; ul.add(h);
    add(h, polyCurve(ROUTES.ultra[flag].paddy, 3.0), COL.paddy, 1.1, 40, 0.09);
    add(h, polyCurve(ROUTES.ultra[flag].trolley, 2.6), COL.paddy, 1.0, 16, 0.09);
    add(h, arc([140, yS - 1], [140, yS + 23], 1.5, 1, 8), COL.paddy, 0.8, 2);
    add(h, polyCurve(ROUTES.ultra[flag].bagged, 3.4), COL.paddy, 1.0, 18, 0.09);
  });
  add(ul, arc([182, -150], [160, -150], 1.5, 1, 8), COL.paddy, 0.8, 2);                                     // tipped from the east lane
  add(ul, arc([12, -170], [34, -170], 1.5, 1, 8), COL.paddy, 0.8, 2);                                       // and from the west lane
  add(ul, line3([[90, -60, 1.5], [40, -33, 1.5], [28, -29.5, 1.5], [26, -29.5, 2], [26, -29.5, 31], [44.3, -10, 27], [44.3, 84, 27], [41, 90, 22], [38.5, 91.5, 20]]), COL.paddy, 0.8, 9, 0.07);   // floor → tipping pit → belt → saila
  add(ul, arc([80, 295], [98, 295], 1.5, 1, 9), COL.paddy, 0.8, 2);                                       // v57: the middle west door
  add(ul, line3([[104, 206, 1], [102, 200.5, 4], [87, 194, 18], [44, 184, 18], [38.5, 177, 12]]), COL.paddy, 0.8, 5, 0.07);
  add(ul, polyCurve(ROUTES.ultra.rice, 3.8), COL.rice, 1.1, 34, 0.09);
  add(ul, polyCurve(ROUTES.ultra.wheat, 2.2), COL.wheat, 1.1, 30, 0.09);
  add(ul, line3([[346, 168, 1], [352, 178, 2], [360, 189, 4], [360, 189, 96], [395, -14, 66], [395, -42, 60], [374, -42, 60]]), COL.wheat, 0.8, 12, 0.07);   // pit → elevator → belt over the mill → silos
  add(ul, line3([[395, -84, 58], [395, -14, 60], [395, 30, 57], [392, 50, 52]]), COL.wheat, 0.8, 6, 0.07);                                // silos → bridge → mill
  // flour out: packing → conveyor to the north docks → apron → flour road → out-scale → gate
  add(ul, line3([[290, 36, 8], [300, 60, 9], [315, 96, 6], [315, 104, 3]]), COL.flour, 0.8, 4, 0.07);
  add(ul, polyCurve(ROUTES.ultra.flour, 4.6), COL.flour, 1.1, 30, 0.09);
}

const up = new THREE.Vector3(0, 1, 0);
export function tick(dt) {
  for (const r of runners) {
    r.t = (r.t + r.v * dt) % 1;
    r.curve.getPointAt(r.t, r.c.position);
    r.c.quaternion.setFromUnitVectors(up, r.curve.getTangentAt(r.t).normalize());
  }
}
