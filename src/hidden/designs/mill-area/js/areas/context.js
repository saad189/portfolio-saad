// Context: farmland, Sargodha–Gujrat Road, boundary wall + gate, compound ground, internal roads, weighbridge (v20: end of the main road).
import * as THREE from 'three';
import { SITE, ytop } from '../site.js';
import { M, P, box, boxR, slab, slabR, segBox, label, tag, trees, truck, rectPts, roundRectPts, rng, cyl, worldBox, place, roadArrow, decal } from '../lib.js';
import { YARD_R } from './storage.js';

export function build(scene) {
  const g = new THREE.Group(); g.name = 'context'; scene.add(g);

  // farmland all around
  const fg = new THREE.PlaneGeometry(6000, 6000); fg.rotateX(-Math.PI / 2);
  const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6000, uv.getY(i) * 6000);
  const farm = new THREE.Mesh(fg, M.fields); farm.position.set(220, -0.3, -290); farm.receiveShadow = true; g.add(farm);

  // Sargodha–Gujrat Road, parallel to the slanted frontage
  const u = [220 / 228.166, 60.5 / 228.166], n = [-u[1], u[0]];
  const at = (t, off) => [0 + u[0] * t + n[0] * off, 528 + u[1] * t + n[1] * off];
  const R0 = -2700, R1 = 3150, strip = (a, b, h, m, z) => slab(g, [at(R0, a), at(R1, a), at(R1, b), at(R0, b)], h, m, z);   // on into the haze at both ends
  strip(10, 18, 0.1, M.soil, -0.25); strip(46, 54, 0.1, M.soil, -0.25);                          // verges beside the road, not under it (they flickered through it)
  strip(18, 46, 0.2, M.asphalt, -0.2);                                                            // 28 ft carriageway, top at 0
  const nd = Math.floor((R1 - R0) / 30), dash = new THREE.InstancedMesh(new THREE.BoxGeometry(10, 0.1, 0.6), M.whitePaint, nd);
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(u[1], u[0]));
  for (let i = 0; i < nd; i++) { const [x, y] = at(R0 + i * 30, 32); mm.compose(P(x, y, 0.06), q, new THREE.Vector3(1, 1, 1)); dash.setMatrixAt(i, mm); }
  dash.receiveShadow = true; g.add(dash);
  label(g, 'Sargodha – Gujrat Road', ...at(-60, 32), 1, 'road', 1);
  // gate apron joining road to gate
  const gA = [195, ytop(195)], gB = [220, 588.5];
  const apron = new THREE.Group(); apron.name = 'gateApron'; apron.userData.ultraOff = true; g.add(apron);   // v43: Ultra moves the main gate to x 214–238
  slab(apron, [gA, gB, [gB[0] + n[0] * 20 + 10, gB[1] + n[1] * 20], [gA[0] + n[0] * 20 - 10, gA[1] + n[1] * 20]], 0.2, M.road, -0.15);

  // compound ground
  slab(g, SITE.boundary, 0.1, M.soil, -0.1);

  // boundary wall (9 ft brick, plastered coping); gate gap on the frontage at x 195–220
  const wallG = new THREE.Group(); wallG.name = 'wall'; wallG.userData.ultraOff = true; g.add(wallG);   // v43: Ultra Extended Land has its own boundary
  const B = SITE.boundary, segs = [];
  for (let i = 0; i < B.length; i++) segs.push([B[i], B[(i + 1) % B.length]]);
  // frontage wall (today) — replaced by the pump forecourt and shop row in the front-zone option
  const fwWrap = new THREE.Group(); fwWrap.userData.frontOrig = true; wallG.add(fwWrap);                     // v18: hidden when a front-zone variation stands in place
  const fw = new THREE.Group(); fw.name = 'frontageWall'; fw.userData.optionOff = true; fwWrap.add(fw);
  // v28: the 25 ft of south wall where the main road meets it is "today" only — the land behind opens it (userData.backOff)
  const southGap = new THREE.Group(); southGap.name = 'southWallGap'; southGap.userData.backOff = true; wallG.add(southGap);
  // v33: in Extended Land the south wall is also taken down on the rice side (x 0–195), between the rice mill and the paddy godown + drying floor
  const southRice = new THREE.Group(); southRice.name = 'southWallRice'; southRice.userData.backOff = true; wallG.add(southRice);
  const isSouth = (a, b) => a[0] === 0 && a[1] === 0 && b[0] === 440 && b[1] === 0;
  segs.forEach(([a, b]) => {
    if (a[0] === 220 && a[1] === 588.5) { segBox(fw, [0, 528], gA, 1.1, 9, M.brick); return; }
    if (isSouth(a, b)) { segBox(southRice, [0, 0], [195, 0], 1.1, 9, M.brick); segBox(wallG, [220, 0], [440, 0], 1.1, 9, M.brick); segBox(southGap, [195, 0], [220, 0], 1.1, 9, M.brick); return; }
    segBox(wallG, a, b, 1.1, 9, M.brick);
  });
  segs.forEach(([a, b]) => {
    if (isSouth(a, b)) { segBox(southRice, [0, 0], [195, 0], 1.5, 0.6, M.plaster, 9); segBox(wallG, [220, 0], [440, 0], 1.5, 0.6, M.plaster, 9); segBox(southGap, [195, 0], [220, 0], 1.5, 0.6, M.plaster, 9); return; }
    if (!(a[0] === 220 && a[1] === 588.5)) segBox(wallG, a, b, 1.5, 0.6, M.plaster, 9);
  });
  segBox(fw, [0, 528], gA, 1.5, 0.6, M.plaster, 9);
  // pilasters every ~20 ft
  segs.forEach(([a, b]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.floor(L / 20), front = a[0] === 220 && a[1] === 588.5;
    for (let i = 1; i < k; i++) { const t = i / k, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (front && x > 190) continue; box(front ? fw : (isSouth(a, b) && x > 195 && x < 220) ? southGap : (isSouth(a, b) && x < 195) ? southRice : wallG, x - 0.9, y - 0.9, x + 0.9, y + 0.9, 9.8, M.brick); }
  });
  // ---- main gate: 19 ft pillars, arch beam with the name board, open steel leaves, lamps ----
  const gateG = new THREE.Group(); gateG.name = 'gate'; gateG.userData.ultraOff = true; g.add(gateG);
  [gA, gB].forEach(([x, y]) => { box(gateG, x - 1.8, y - 1.8, x + 1.8, y + 1.8, 19, M.brick); box(gateG, x - 2.2, y - 2.2, x + 2.2, y + 2.2, 1, M.plaster, 19); cyl(gateG, x, y, 0.7, 1.6, M.whitePaint, 20, 10); });
  segBox(gateG, gA, gB, 1.4, 3.6, M.plaster, 15.4);
  const fa = Math.atan2(gB[1] - gA[1], gB[0] - gA[0]);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 3), M.gateSign);
  sign.position.copy(P((gA[0] + gB[0]) / 2 + n[0] * 0.75, (gA[1] + gB[1]) / 2 + n[1] * 0.75, 17.2)); sign.rotation.y = Math.atan2(n[0], -n[1]); gateG.add(sign);
  // a sheet-steel leaf in its frame, with a middle rail, upright bars and a diagonal
  const leaf = (x, y, ang) => {
    const l = new THREE.Group(), part = (a, b, c, d, t, m, r = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(c - a, d - b, t), m); q.position.set((a + c) / 2, (b + d) / 2, 0); q.rotation.z = r; q.castShadow = true; q.receiveShadow = true; l.add(q); };
    part(.2, .2, 11.8, 7.8, .12, M.steelGreen); [[0, 0, 12, .5], [0, 7.5, 12, 8], [0, 0, .5, 8], [11.5, 0, 12, 8], [.5, 3.9, 11.5, 4.3]].forEach(q => part(...q, .5, M.steelDark)); for (let u = 1.6; u < 11.4; u += 1.1) part(u - .09, .5, u + .09, 7.5, .34, M.steelDark); part(10.6, 3.6, 11.2, 4.6, .8, M.yellow);
    l.position.copy(P(x, y, 0.5)); l.rotation.y = ang; gateG.add(l);
  };
  leaf(gA[0] + 1.8, gA[1], fa - 1.35); leaf(gB[0] - 1.8, gB[1], fa + Math.PI + 1.35);
  // boom barrier + guard room just inside, CCTV/light pole, painted speed breaker
  box(gateG, 195.6, 568.5, 197, 570, 4, M.yellow);
  for (let i = 0; i < 7; i++) box(gateG, 197 + i * 3, 569, 200 + i * 3, 569.5, 0.4, i % 2 ? M.whitePaint : M.trimRed, 3.6);
  box(gateG, 183, 560, 193.5, 570.5, 9, M.house); box(gateG, 182.6, 559.6, 193.9, 570.9, 0.6, M.slab, 9);
  box(gateG, 193.5, 563, 193.8, 567.5, 4, M.glass, 3.5);
  place(gateG, 'lamp', 198, 576, 0.25, { variant: 'single arm', heading: -Math.PI / 2, height: 22 });
  place(gateG, 'guard', 196.8, 564.5, 0.25, { variant: 'standing', heading: 0 });                          // at the boom, watching the road
  [[204, 600, 5, 34], [212, 578, 5, 40]].forEach(([x, y, w, d]) => decal(gateG, x, y, w, d, 'tracks', 0, 0.26)); decal(gateG, 206, 586, 20, 14, 'dust', 0, 0.26);
  for (let i = 0; i < 6; i++) box(gateG, 195.5 + i * 4, 556, 197.5 + i * 4, 558, 0.15, i % 2 ? M.whitePaint : M.steelDark, 0.25);
  tag(gateG, null, { name: 'Main gate', status: 'existing', size: '25 ft clear (30 ft max)', notes: 'On the road frontage at x 195–220, two-way. Round 6 detail (guessed): 19 ft pillars with an arch beam and name board, open steel leaves, boom barrier and guard room just inside, CCTV/light pole, painted speed breaker.', round: 6 });
  label(gateG, 'Main gate', 207.5, 588, 25, 'major', 1);

  // ---- internal roads ----
  const roads = new THREE.Group(); roads.name = 'roads'; roads.userData.ultraOff = true; g.add(roads);
  slab(roads, [[195.5, 0], [219.5, 0], [219.5, 588.2], [195.5, ytop(195.5)]], 0.25, M.road);
  slab(roads, [[195, 0], [195.5, 0], [195.5, ytop(195.5)], [195, ytop(195)]], 0.3, M.grass);
  slab(roads, [[219.5, 0], [220, 0], [220, 280.5], [219.5, 280.5]], 0.3, M.grass);
  const cl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.1, 8), M.whitePaint, 40);
  for (let i = 0; i < 40; i++) { mm.compose(P(207.5, 8 + i * 14.5, 0.3), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); cl.setMatrixAt(i, mm); }
  roads.add(cl);
  slabR(roads, SITE.roads.branch, 0.25, M.road);
  // drying loop ring (16 ft) around the yard
  const o = SITE.roads.loopOuter, iy = SITE.dryingYard;
  slab(roads, rectPts(o), 0.22, M.road, 0, [roundRectPts({ ...iy, x2: Math.min(iy.x2, o.x2 - 0.05) }, YARD_R).reverse()]);   // v15: yard corners rounded (R 24 ft); v18: yard reaches the main road, so the loop has no east leg
  // one-way arrows painted on the loop
  const arrows = [[150, 402, 'W'], [90, 402, 'W'], [51, 340, 'S'], [51, 250, 'S'], [100, 177, 'E'], [160, 177, 'E']];
  arrows.forEach(([x, y, d]) => roadArrow(roads, x, y, { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 }[d], 0.27));
  tag(roads, null, { name: 'Internal roads', status: 'infra', size: 'Main 24 ft · branch 24 ft · drying loop 16 ft', notes: 'Main road x 195–220 from the gate to the south wall, two-way; v20: its south end (y 20–96) is the weighbridge bay. Branch road to the flour mill at y 110–134. Drying loop runs one-way: in at the top right, west along the top, south down the shed side, east along the bottom. v18: its unused east leg is paved into the drying yard, so the loop is open to the main road on that side.', round: 18 });
  label(roads, 'Main road · 24 ft', 207.5, 360, 1, 'road', 2);
  label(roads, 'Branch road', 245, 122, 1, 'road', 2);
  label(roads, 'Drying loop · one-way 16 ft', 115, 402, 1, 'road', 2);

  // ---- v20: weighbridge at the south end of the main road (between finished goods and the flour mill), shared by every front-zone layout.
  // Pit-type platform nearly flush with the road; trucks cross it southbound, then turn west into the one-way back lane behind finished
  // goods, north up the west lane and east along the east–west lane back to the main road.
  const wb = new THREE.Group(); wb.name = 'weighbridge'; wb.userData.backOff = true; g.add(wb);   // v28: removed when the land behind is shown (it would block the main road)
  const pf = SITE.roads.weighbridge, cab = SITE.roads.weighCabin, bay = SITE.roads.weighBay;
  slabR(wb, bay, 0.28, M.concrete);
  boxR(wb, pf, 0.4, M.steel, 0, false);
  box(wb, pf.x1 - 0.6, pf.y1, pf.x1, pf.y2, 0.8, M.yellow); box(wb, pf.x2, pf.y1, pf.x2 + 0.6, pf.y2, 0.8, M.yellow);          // guide kerbs
  for (let y = pf.y1; y <= pf.y2; y += 10) box(wb, pf.x1 + 0.2, y - 0.15, pf.x2 - 0.2, y + 0.15, 0.45, M.steelDark, 0, false);
  for (let i = 0; i < 6; i++) box(wb, pf.x1 + i * 1.83, pf.y2 + 1.5, pf.x1 + (i + 1) * 1.83, pf.y2 + 2.1, 0.06, i % 2 ? M.whitePaint : M.trimRed, 0.28, false);   // stop line
  const c = new THREE.Mesh(worldBox(cab.x2 - cab.x1, 10, cab.y2 - cab.y1), [M.cabin, M.cabin, M.slab, M.slab, M.cabin, M.cabin]);
  c.position.copy(P((cab.x1 + cab.x2) / 2, (cab.y1 + cab.y2) / 2, 5.28)); c.castShadow = true; wb.add(c);
  box(wb, cab.x1 - 1, cab.y1 - 1, cab.x2 + 1, cab.y2 + 1, 0.5, M.trimRed, 10.28);
  box(wb, 195.6, 93, 197, 94.4, 4, M.yellow, 0.28); for (let i = 0; i < 6; i++) box(wb, 197 + i * 3, 93.4, 200 + i * 3, 93.9, 0.4, i % 2 ? M.whitePaint : M.trimRed, 3.6);   // boom barrier at the entry
  cyl(wb, 217.5, 94, 0.25, 9, M.steel, 0.28, 8); box(wb, 216.9, 93.7, 218.1, 94.3, 2.4, M.steelDark, 9.3);                           // traffic light
  [[209.5, 97, Math.PI], [209.5, 22, Math.PI], [196, 10, Math.PI / 2]].forEach(([x, y, r]) => roadArrow(wb, x, y, r, 0.31));
  truck(wb, 209.5, 60, Math.PI, true, { z: 0.45 });
  place(wb, 'man', 200, 48, 0.28, { variant: 'standing', heading: -Math.PI / 2 });                         // the driver, waiting for his weight
  decal(wb, 209.5, 90, 9, 12, 'tracks', 0, 0.3); decal(wb, 209.5, 23, 9, 9, 'tracks', 0, 0.3); decal(wb, 200, 82, 7, 9, 'dust', 0, 0.3);
  tag(wb, bay, { name: 'Weighbridge (moved to the end of the main road)', status: 'relocated', size: 'Platform 11 × 60 ft · bay 24 × 76 ft', notes: 'v20: moved from the front zone to the south end of the main road, between the finished-goods godown and the flour mill, so it stays put whatever the front zone becomes (hybrid or any variation). Pit-type platform almost flush with the road, yellow guide kerbs, boom barrier and traffic light at the entry, operator cabin on the west side with a window onto the platform. Traffic is one-way: trucks and trolleys cross southbound, then turn west into the back lane behind finished goods, north up the west lane and east along the east–west lane back to the main road — so nobody reverses. The rice office’s despatch + weighbridge clerks are now ≈60 ft away. Trade-offs: harvest trolleys drive the length of the main road to weigh and back up to the drying loop (the front holding area still buffers them), and a truck waiting for the bridge stands at the east–west lane mouth, so release trolleys from the holding area one at a time. Empty trucks weigh again on the way out.', round: 20 });
  label(wb, 'Weighbridge', 209.5, 58, 4, 'major', 1);

  // ---- trees as they grow in the fields: rows with gaps along the road, the water channel and the field banks, and a few groves round
  // the tube-wells. kind 0 = shisham, 1 = eucalyptus. js/ground.js draws a bank or the channel (x -282) under each row: move both together
  const r = rng(21), list = [], onLand = [], fieldsE = [];     // v28: onLand = trees standing on the land behind today · v43: fieldsE = on the fields east of the main road (the Ultra front piece)
  const off = (x, y) => (y - 528) * u[0] - x * u[1], along = (x, y) => x * u[0] + (y - 528) * u[1];
  // not on any land (the Ultra lands reach the road), the village, the road itself or the side-by-side copies of the front zone
  const open = (x, y) => { const o = off(x, y), t = along(x, y); return !(x > -30 && x < 472 && y > -640 && o < 0) && !(x > 430 && x < 720 && y > -765 && y < 45) && (o < 2 || o > 62) && !(t > -60 && t < 2450 && o > -190 && o < 0); };
  // a row from a to b, about `step` ft apart: some young, some missing, now and then a longer gap
  const row = (a, b, step, tall, big = 1, to = list) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = r() * step; d < L; d += step * (0.65 + r() * 0.75)) {
      if (r() < 0.12) d += step * (1 + r() * 2.5);
      const x = a[0] + (b[0] - a[0]) * d / L + (r() - 0.5) * 6, y = a[1] + (b[1] - a[1]) * d / L + (r() - 0.5) * 6, young = r() < 0.2;
      if (d < L && (to !== list || open(x, y))) to.push([x, y, big * (young ? 0.45 + r() * 0.12 : 0.72 + r() * 0.5), r() < tall ? 1 : 0]);
    }
  };
  const grove = (x, y, n, R, tall) => { for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = R * Math.sqrt((i + 0.4) / n); list.push([x + d * Math.cos(a), y + d * Math.sin(a), 0.75 + r() * 0.5, r() < tall ? 1 : 0]); } };
  // the road, both sides. v18, v47 (Saad): none in front of the mill and the whole frontage up to the flour gate
  [[-1500, -960, 0.2], [-900, -420, 0.85], [-390, -90, 0.25], [510, 960, 0.3], [1010, 1500, 0.8], [1540, 2250, 0.3]].forEach(([a, b, k]) => row(at(a, 69), at(b, 69), 29, k));
  [[-1250, -760, 0.8], [-640, -110, 0.1]].forEach(([a, b, k]) => row(at(a, -3), at(b, -3), 40, k, 0.9));
  // shelter belts along the west wall and behind the south wall (that one stands on the land behind: today only)
  row([-44, -60], [-44, 505], 27, 0.8, 1.05);
  row([-8, -44], [440, -44], 31, 0.5, 1, onLand); row([240, 322], [440, 322], 32, 0.9, 1, fieldsE); row([262, 345], [262, 588], 32, 0.4, 1, fieldsE);
  // field banks: [from, to, spacing, share of eucalyptus]
  [[[-270, -640], [-270, 420], 34, 0.9],                                                  // along the water channel
    [[-255, 190], [-100, 190], 30, 0], [[-560, -210], [-300, -210], 36, 0.1], [[-250, -410], [-90, -410], 33, 0.15], [[-780, 90], [-520, 90], 40, 0.2], [[-680, -560], [-680, -240], 38, 0.9],
    [at(-225, 290), at(60, 290), 34, 0.1], [at(425, 85), at(425, 285), 34, 0.95], [at(-456, 488), at(-250, 488), 42, 0.1], [at(650, 290), at(990, 290), 38, 0.2], [at(1080, 295), at(1080, 485), 38, 0.9],   // north of the road the banks run with it
    [[500, 290], [760, 290], 33, 0.1], [[820, -330], [820, 170], 34, 0.9], [[840, -10], [1120, -10], 40, 0.1], [[1220, 90], [1220, 420], 40, 0.9], [[760, -510], [1060, -510], 42, 0.1],
    [[-160, -710], [380, -710], 36, 0.25], [[120, -1010], [120, -760], 36, 0.9], [[440, -910], [760, -910], 42, 0.1], [[-600, -1010], [-240, -1010], 44, 0.1],
  ].forEach(([a, b, s, k]) => row(a, b, s, k));
  [[-370, 40, 6, 34, 0.1], [-760, -330, 7, 40, 0.3], [560, 160, 5, 28, 0], [960, 250, 6, 34, 0.2], [170, 1010, 6, 32, 0.1], [-520, 700, 5, 30, 0.2], [980, -760, 7, 42, 0.2], [-80, -930, 5, 28, 0]].forEach(q => grove(...q));
  for (let i = 0; i < 26; i++) {                                                            // single ones further out, on the banks too
    const x = -1480 + Math.floor(r() * 35) * 100, y = -1510 + Math.floor(r() * 34) * 100 + r() * 90; if (open(x, y) && Math.hypot(x - 220, y + 50) > 1000) list.push([x + r() * 6, y, 0.85 + r() * 0.5, r() < 0.35 ? 1 : 0]);
  }
  trees(g, list);
  [[-392, 22, 27], [-352, 66, 23], [585, 168, 25], [152, 1034, 26], [-505, 722, 24], [-240, 200, 22]].forEach(([x, y, h], i) => place(g, 'palm', x, y, 0, { variant: 'date palm', heading: i * 1.7, height: h }));   // date palms by the wells
  const fe = new THREE.Group(); fe.name = 'frontFieldTrees'; fe.userData.ultraOff = true; g.add(fe); trees(fe, fieldsE, 25);
  // v40: trees on today's fields north of the red line (y −394) go in both Extended modes; south of it only in Super Extended Land
  const today = new THREE.Group(); today.name = 'backLandToday'; today.userData.backOff = true; g.add(today); trees(today, onLand.filter(t => t[1] >= -396), 23);
  const todayS = new THREE.Group(); todayS.name = 'backLandTodaySouth'; todayS.userData.superOff = true; g.add(todayS); trees(todayS, onLand.filter(t => t[1] < -396), 24);

  // v33: the assumed neighbouring building behind the saila plant is removed (Saad)

  // road traffic. Pakistan drives on the left: eastbound on the far lane (39), westbound on the mill's side (25). [t along the road, east or
  // west, model, variant, seed]; at least 120 ft apart in a lane and all at one speed, so js/motion.js can run them end to end
  const EAST = Math.atan2(u[1], u[0]) - Math.PI / 2;
  [[-760, 1, 'truck', 'tarpaulin', 2], [80, 1, 'car', 'sedan', 1], [330, 1, 'car', 'hatchback', 4], [620, 1, 'tanker', 'cream and green', 1], [1180, 1, 'car', 'sedan', 1],
    [-420, 0, 'car', 'sedan', 1], [-150, 0, 'truck', 'paddy sacks', 1], [430, 0, 'truck', 'tarpaulin', 2], [980, 0, 'car', 'hatchback', 4]].forEach(([t, east, model, variant, seed]) => {
    const o = east ? 39 : 25, a = at(R0 + 40, o), b = at(R1 - 40, o); place(g, model, ...at(t, o), 0, { variant, seed, heading: EAST + (east ? 0 : Math.PI), tint: seed === 4 ? 0xb0c2ec : undefined, route: east ? { a, b, speed: 45 } : { a: b, b: a, speed: 45 } });
  });
  return g;
}
