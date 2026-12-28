// Al-Sadiq Flour Mills — ONE building filling its plot (x 239–440 × y 0–99), as Saad described (v8).
// Sections (layout inside the building guessed): 5-storey mill section (NE), bran store behind it (SE),
// wheat godown (middle), packing hall + flour godown (SW), 2-storey office annex with balcony (NW).
// No open yard inside the plot: trucks side-load along the 11 ft north apron (branch road) and the 19 ft west strip.
import * as THREE from 'three';
import { SITE } from '../site.js';
import { M, P, box, boxR, slabR, slab, cyl, floorsBlock, gableShed, shutter, hopper, elevator, strut, segBox, railRect, panel, label, tag, truck, person, waterTank, acUnit, desk, partition, counter, mergeByMaterial, solarArray, place, decal } from '../lib.js';

import { pallets } from './storage.js';

const cutLabel = (parent, text, x, y, h, floor) => {
  const l = label(parent, text, x, y, h, 'cut', 1); l.userData.cutOnly = true;
  if (floor === 0) l.userData.groundOnly = true; else if (floor > 0) l.userData.upper = true;
  return l;
};
const FH = 13;
const R = {
  tower: { x1: 360, y1: 29, x2: 440, y2: 99 },
  bran: { x1: 360, y1: 0, x2: 440, y2: 29 },
  wheat: { x1: 300, y1: 0, x2: 360, y2: 99 },
  pack: { x1: 239, y1: 0, x2: 300, y2: 68 },
  annex: { x1: 239, y1: 68, x2: 300, y2: 99 },
};

export function build(scene) {
  const Z = SITE.flour.zone, g = new THREE.Group(); g.name = 'flour'; scene.add(g);
  slabR(g, Z, 0.2, M.concrete);
  slab(g, [[239, 99], [440, 99], [440, 110], [239, 110]], 0.2, M.concrete);                 // 11 ft north apron to the branch road
  slab(g, [[220, 0], [239, 0], [239, 110], [220, 110]], 0.2, M.concrete);                  // 19 ft west strip along the main road
  tower(g); bran(g); wheat(g); pack(g); annex(g); solar(g);
  // trucks side-loading parallel to the building
  // wheat comes off the truck by hand, through both godown doors
  truck(g, 330, 105.9, -Math.PI / 2, true, { variant: 'paddy sacks', z: 0.2, idle: 'flourU wheatC' });
  place(g, 'worker', 318, 100.4, 0.2, { variant: 'carrying', heading: 2.6, seed: 1, idle: 'flourU wheatC' }); place(g, 'worker', 341.5, 100.4, 0.2, { variant: 'carrying', heading: -2.7, seed: 2, idle: 'flourU wheatC' }); place(g, 'man', 330, 100.4, 0.2, { variant: 'standing', heading: 0, seed: 2, idle: 'wheatC' });
  [315, 345].forEach(x => decal(g, x, 101.5, 13, 6, 'dust', 0, 0.2)); decal(g, 362, 105.5, 8, 26, 'tracks', Math.PI / 2, 0.2); decal(g, 288, 107, 7, 26, 'tracks', Math.PI / 2, 0.2);
  const ws = new THREE.Group(); ws.name = 'flourWestStrip'; ws.userData.ultraOff = true; g.add(ws);   // v43: the Ultra main road runs here
  truck(ws, 228.6, 30, 0, false, { z: 0.2, idle: 'flourC flourE' });                                              // flour going out: bags from the south door, the clerk counts them
  place(ws, 'worker', 235.6, 19.5, 0.2, { variant: 'carrying', heading: 1.2, seed: 1, idle: 'flourC flourE' }); place(ws, 'man', 235.8, 25.5, 0.2, { variant: 'standing', heading: 1.9, seed: 3, idle: 'flourC flourE' }); place(ws, 'sacks', 236, 32, 0.2, { variant: 'jute small pile', heading: Math.PI / 2, seed: 1 });
  [18, 46].forEach(y => decal(ws, 235.5, y, 6, 13, 'dust', 0, 0.2)); decal(ws, 228.6, 62, 8, 26, 'tracks', 0, 0.2);
  label(g, 'Al-Sadiq Flour Mills · one building', 340, 50, 92, 'major', 1);
  return g;
}

// ---------- 5-storey mill section ----------
function tower(g) {
  const t = new THREE.Group(); t.name = 'mill'; g.add(t);
  const r = R.tower;
  floorsBlock(t, r, 5, FH, M.flour, { parapet: 3.5, parapetMat: M.flourTrim, bands: M.flourTrim, colSpacing: 16, skip: 'W' });
  // west wall only above the godown roof (the godown abuts below), so the section reads as one building
  box(t, 360, 29, 360.8, 99, 5 * FH - 28, M.flour, 28).userData.cut = true;
  box(t, 360, 29, 360.8, 99, 3.5, M.flourTrim, 5 * FH).userData.cut = true;
  const roofZ = 5 * FH;                                                                   // top of the roof slab
  [[box(t, 404, 56, 426, 74, 12, M.flour, roofZ)], [box(t, 403.5, 55.5, 426.5, 74.5, 1, M.flourTrim, roofZ + 12)]].forEach(([m]) => { m.userData.cut = true; });
  const kit = new THREE.Group(); kit.userData.cut = true; t.add(kit);
  waterTank(kit, 430, 40, roofZ); waterTank(kit, 436, 40, roofZ, 0xe9e9e4);
  [[372, 90], [380, 90], [388, 90]].forEach(([x, y]) => { cyl(kit, x, y, 2.2, 7, M.whitePaint, roofZ + 4, 16); hopper(kit, x, y, roofZ + 0.5, 3, 3, 0.7, 0.7, 3.5, M.whitePaint); });
  boxR(kit, { x1: 408, y1: 82, x2: 422, y2: 94 }, 12, M.steel, roofZ);
  segBox(kit, [372, 94], [408, 94], 1.4, 1.4, M.steel, roofZ + 9);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(64, 8), M.sign); sg.position.copy(P(400, 99.7, 58)); sg.rotation.y = Math.PI; sg.userData.cut = true; sg.userData.keep = true; t.add(sg);
  // pneumatic flour line from the mill to the packing hall, on a rack over the wheat godown roof
  strut(t, [361, 40, 30], [296, 40, 30], 1.2, M.stainless, true);
  [345, 325, 305].forEach(x => strut(t, [x, 40, 26.5], [x, 40, 30], 0.4, M.steelDark));
  strut(t, [296, 40, 30], [292, 40, 22], 1.2, M.stainless, true);
  machinery(t);
  tag(t, r, { name: 'Flour mill · 5-storey mill section', status: 'existing', size: '80 × 70 ft · 5 × 13 ft floors', area: '28,000 sq ft (5 floors)', notes: 'Part of the single Al-Sadiq building (whole plot 201 × 99 ft ≈ 4.4 kanal, ≈44,000 sq ft covered across all sections). Orange walls, pink-red floor bands, the sign on the north face. Floors (guessed): ground = flour + bran bins and MCC; 1st = 10 roller mills; 2nd = purifiers + bran finishers; 3rd = plansifters; 4th = wheat cleaning + tempering. Flour goes by pneumatic line over the godown roof to the packing hall.', round: 8 });
  mergeByMaterial(t);
}
// the machines, each in the space the plan gives it. Roller mill, 5 x 3.4 ft: two pairs of rolls under a sight glass, inspection doors, a belt guard at the end
function rollerMill(p, x, y, z) {
  box(p, x, y, x + 5, y + 3.4, .4, M.steelDark, z); box(p, x + .35, y + .1, x + 4.65, y + 3.3, 2.6, M.machine, z + .4); box(p, x + .35, y + .6, x + 4.65, y + 2.8, 1.8, M.machine, z + 3);
  [[y - .02, y + .1], [y + 3.3, y + 3.42]].forEach(([a, b]) => [[.6, 2.35], [2.65, 4.4]].forEach(([c, d]) => box(p, x + c, a, x + d, b, 1.7, M.machineBlue, z + .8))); [[y + .45, y + .6], [y + 2.8, y + 2.95]].forEach(([a, b]) => box(p, x + .8, a, x + 4.2, b, .8, M.darkMetal, z + 3.7));
  [.35, 3.05].forEach(d => strut(p, [x + .4, y + d, z + 3.15], [x + 4.6, y + d, z + 3.15], .3, M.stainless, true)); [x, x + 4.65].forEach(a => box(p, a, y + .5, a + .35, y + 2.9, 2.9, M.steelDark, z + .4));
}
// purifier or cleaner: a long sieve box with sight windows on a frame, hopper bottom, air pipe up
function purifier(p, a, b, y, z, mat = M.machine, d = 3.5) {
  [a + .3, b - .6].forEach(x => [y + .2, y + d - .5].forEach(v => box(p, x, v, x + .3, v + .3, 1.8, M.steelDark, z))); box(p, a, y, b, y + d, 1.5, mat, z + 2.2); box(p, a + .5, y + .5, b - .5, y + d - .5, .5, mat, z + 3.7); box(p, a + 1, y + .8, b - 1, y + d - .8, .9, M.stainless, z + 1.3);
  const n = Math.floor((b - a) / 2); for (let i = 0; i < n; i++) { const c = a + (i + .5) * (b - a) / n; [[y - .06, y], [y + d, y + d + .06]].forEach(([q, r]) => box(p, c - .7, q, c + .7, r, .8, M.darkMetal, z + 2.55)); }
  cyl(p, b - 1.5, y + d / 2, .5, FH - 5.4, M.stainless, z + 4.2, 10);
}
// a drum lying on its frame, motor at the end: bran finisher, scourer
function drum(p, a, b, y, z, h, mat) {
  const r = 1.2; [a + .4, b - 2.2].forEach(x => box(p, x, y + .2, x + .4, y + 2.8, h - 2 * r, M.steelDark, z)); strut(p, [a + .2, y + 1.5, z + h - r], [b - 1.6, y + 1.5, z + h - r], 2 * r, mat, true); [a, b - 1.7].forEach(x => strut(p, [x, y + 1.5, z + h - r], [x + .2, y + 1.5, z + h - r], 2 * r + .2, M.steelDark, true));
  box(p, b - 1.4, y + .8, b, y + 2.2, 1.3, M.motor, z + .5); hopper(p, a + 1.4, y + 1.5, z + h - .3, 1.6, 1.6, .8, .8, .9, M.stainless);
}
// plansifter, 10 x 10 x 7 ft: two stacks of sieves clamped in a frame about the drive, cloth sleeves down to the floor
function plansifter(p, x, y, z) {
  [[x, x + 4.2], [x + 5.8, x + 10]].forEach(([a, b]) => { for (let k = 0; k < 6; k++) box(p, a + .2, y + .2, b - .2, y + 9.8, .85, M.whitePaint, z + .5 + k); box(p, a + .35, y + .35, b - .35, y + 9.65, 6, M.wood, z + .4); box(p, a, y, b, y + 10, .4, M.machine, z); box(p, a, y, b, y + 10, .4, M.machine, z + 6.5); [y - .05, y + 4.8, y + 9.75].forEach(v => box(p, a, v, a + .25, v + .3, 6.8, M.steelDark, z + .1)); });
  box(p, x + 4.2, y + 2.5, x + 5.8, y + 7.5, 5, M.machine, z + 1); cyl(p, x + 5, y + 5, .7, 1.6, M.motor, z + 6, 10); [2, 8].forEach(a => [2, 5, 8].forEach(b => { cyl(p, x + a, y + b, .35, 1.5, M.cream, z - 1.5, 8); cyl(p, x + a, y + b, .3, FH - 9.4, M.stainless, z + 6.9, 8); }));
}
function machinery(t) {
  const z = (f) => f * FH + 0.8, fl = [];
  for (let f = 0; f < 5; f++) { const q = new THREE.Group(); if (f > 0) q.userData.upper = true; t.add(q); fl.push(q); }
  // ground: flour/bran bins on legs + MCC
  [372, 386, 400].forEach(x => [48, 66].forEach(y => { [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]].forEach(([a, b]) => box(fl[0], x + a - .25, y + b - .25, x + a + .25, y + b + .25, 4, M.machineBlue, z(0))); hopper(fl[0], x, y, z(0) + 4, 8, 8, 1, 1, 3, M.cream); box(fl[0], x - 4, y - 4, x + 4, y + 4, 5, M.machineGreen, z(0) + 7); }));
  box(fl[0], 420, 34, 436, 48, 10, M.plaster, z(0));
  // 1st: roller mills, two rows of five, pneumatic pipes to the ceiling
  for (let i = 0; i < 5; i++) [50, 72].forEach(y => { const x = 368 + i * 13; rollerMill(fl[1], x, y, z(1)); hopper(fl[1], x + 2.5, y + 1.7, z(1) + 4.8, 4, 2.6, 1, 1, 1.6, M.machineBlue); [x + 1.2, x + 3.8].forEach(px => cyl(fl[1], px, y + 1.7, 0.35, FH - 6.4, M.stainless, z(1) + 6.4, 8)); });
  // 2nd: purifiers + bran finishers
  [44, 58, 72].forEach(y => [[370, 382], [394, 404]].forEach(([a, b]) => purifier(fl[2], a, b, y, z(2))));
  [[414, 48], [414, 66]].forEach(([x, y]) => drum(fl[2], x, x + 8, y, z(2), 3.5, M.machineGreen));
  // 3rd: plansifters hung from the frame above
  [[370, 46], [386, 46], [370, 68], [386, 68]].forEach(([x, y]) => { plansifter(fl[3], x, y, z(3) + 1.5); [[x + 1, y + 1], [x + 9, y + 1], [x + 1, y + 9], [x + 9, y + 9]].forEach(([px, py]) => strut(fl[3], [px, py, z(3) + 8.5], [px, py, z(4) - 0.8], 0.15, M.steelDark)); });
  // 4th: wheat cleaning + tempering bins
  [[370, 44], [382, 44]].forEach(([x, y]) => { purifier(fl[4], x, x + 8, y, z(4), M.machineBlue, 3); cyl(fl[4], x + 4, y + 1.5, 1.2, 1.8, M.motor, z(4) + 4, 10); });
  drum(fl[4], 396, 406, 44, z(4), 3.6, M.machineGreen);
  [[414, 76], [424, 76], [434, 76]].forEach(([x, y]) => { hopper(fl[4], x, y, z(4) + 0.5, 7, 7, 1, 1, 3, M.cream); boxR(fl[4], { x1: x - 3.5, y1: y - 3.5, x2: x + 3.5, y2: y + 3.5 }, 7, M.cladGreen, z(4) + 3.5); });
  [[364, 92], [364, 86]].forEach(([x, y]) => box(fl[0], x - .9, y - 1.3, x + .9, y + 1.3, 5 * FH - 1, M.machineGreen, z(0)));
  // the miller feels the flour at the roller mills, a man looks up at the plansifters, one checks the bins
  person(fl[1], 396.5, 78, z(1), M.kurta, false, { variant: 'standing', heading: Math.PI, seed: 3, near: true }); person(fl[3], 381, 62, z(3), M.kurta, false, { variant: 'standing', heading: 0, near: true }); person(fl[0], 393, 57, z(0), M.kurta2, false, { heading: Math.PI / 2, near: true, idle: 'millC' });
  [['Flour + bran bins · MCC', 0, 9], ['Roller mills', 1, 7], ['Purifiers + bran finishers', 2, 7], ['Plansifters', 3, 10], ['Wheat cleaning + tempering', 4, 9]]
    .forEach(([s, f, h]) => cutLabel(t, s, 400, 60, z(f) + h, f > 0 ? 1 : undefined));
}

// ---------- bran / by-product store behind the mill section ----------
function bran(g) {
  const b = new THREE.Group(); b.name = 'bran'; g.add(b);
  const r = R.bran;
  floorsBlock(b, r, 1, 18, M.orangeWall, { parapet: 2.5, parapetMat: M.flourTrim, colSpacing: 20, skip: 'N' });
  [[364, 4, 380, 24], [384, 4, 400, 24], [404, 4, 420, 24]].forEach(([a, c, d, e], i) => pallets(b, a, c, d, e, 9 - i, 0.8, { big: 1.4, goods: 'jute' }));
  tag(b, r, { name: 'Flour mill · bran store', status: 'existing', size: '80 × 29 ft · 1 storey', area: '2,320 sq ft', notes: 'Single-storey section behind the mill block for bran and by-products (guessed), against the south boundary wall.', round: 8 });
  cutLabel(b, 'Bran + by-products', 392, 14, 13);
  mergeByMaterial(b);
}

// ---------- wheat godown (bagged wheat in through the north doors, intake pit + elevator to the mill) ----------
function wheat(g) {
  const w = new THREE.Group(); w.name = 'wheatGodown'; g.add(w);
  const r = R.wheat;
  gableShed(w, r, { axis: 'y', eave: 22, rise: 5, plinth: 1, wall: M.orangeWall, plinthMat: M.flourTrim, roof: M.roof, trim: M.flourTrim, louvre: false, overhang: 1, cut: true, frames: 25 });
  [315, 345].forEach(x => shutter(w, x, 99, 'N', 12, 13, M.flourTrim, true));
  const stack = (x1, y1, x2, y2, h) => pallets(w, x1, y1, x2, y2, h, 0.2, { big: 1.4, goods: 'jute' });
  [[4, 24], [30, 50], [56, 76]].forEach(([y1, y2], i) => { stack(303, y1, 325, y2, 11 - i); stack(331, y1, 350, y2, 10 + (i % 2)); });
  box(w, 340, 84, 352, 94, 0.3, M.grating, 0.2);                                        // intake pit (bags cut here)
  elevator(w, 356, 92, 76, { platform: 3 });
  strut(w, [356, 92, 77], [364, 86, 66], 1.1, M.steel, true);
  // bags are cut open over the intake pit; more come down the aisle from the stacks
  place(w, 'worker', 346, 81.4, 0.2, { variant: 'shovelling', heading: 0, seed: 1, near: true, idle: 'millC' }); place(w, 'worker', 328, 66, 0.2, { variant: 'carrying', heading: -0.4, seed: 2, near: true, idle: 'millC' });
  place(w, 'sacks', 337, 86.5, 0.2, { variant: 'jute small pile', heading: 1.3, seed: 2, near: true }); decal(w, 345, 88, 16, 14, 'paddy', 0, 0.2);
  tag(w, r, { name: 'Flour mill · wheat godown', status: 'existing', size: '60 × 99 ft · high single storey', area: '5,940 sq ft', notes: 'Section of the single building (guessed use). Bagged wheat is unloaded by hand from trucks parked parallel on the north apron, stacked inside, and emptied into an intake pit by the mill section; a 76 ft elevator lifts it to the cleaning floor. Bagged intake avoids trucks backing across the branch road to tip.', round: 8 });
  label(w, 'Wheat godown', 330, 50, 32, '', 1);
  cutLabel(w, 'Wheat bags', 327, 40, 14); cutLabel(w, 'Intake pit + elevator', 348, 89, 8);
  mergeByMaterial(w);
}

// ---------- packing hall + flour godown (dispatch from the west strip) ----------
function pack(g) {
  const p = new THREE.Group(); p.name = 'packing'; g.add(p);
  const r = R.pack;
  gableShed(p, r, { axis: 'y', eave: 22, rise: 5, plinth: 1, wall: M.orangeWall, plinthMat: M.flourTrim, roof: M.roof, trim: M.flourTrim, louvre: false, overhang: 1, cut: true, frames: 23 });
  [18, 46].forEach(y => shutter(p, 239, y, 'W', 12, 13, M.flourTrim, true));
  [[284, 22], [284, 34], [284, 46]].forEach(([x, y]) => { box(p, x, y, x + 8, y + 5, 6, M.machine, 0.2); hopper(p, x + 4, y + 2.5, 6.2, 6, 4, 1, 1, 3, M.machineBlue); box(p, x - 6, y + 1.5, x, y + 3.5, 2.6, M.machineBlue, 0.2); });
  [[4, 18], [24, 40], [48, 64]].forEach(([y1, y2], i) => { pallets(p, 244, y1, 258, y2, 9 + i, 0.2, { goods: 'flour' }); pallets(p, 262, y1, 276, y2, 10 - i, 0.2, { goods: 'flour' }); });
  // a filled bag on each packer's belt, one man takes them off, one stacks
  [23.5, 35.5, 47.5].forEach((y, i) => place(p, 'sacks', 281, y + 1, 2.8, { variant: 'flour single', heading: 0.05 * i, seed: 2, scale: 0.8, near: true }));
  place(p, 'man', 281, 30.4, 0.2, { variant: 'standing', heading: 0, seed: 2, near: true }); place(p, 'worker', 260, 21, 0.2, { variant: 'carrying', heading: Math.PI / 2, seed: 2, near: true, idle: 'millC' }); decal(p, 281, 36, 12, 34, 'dust', 0, 0.2);
  tag(p, r, { name: 'Flour mill · packing hall + flour godown', status: 'existing', size: '61 × 68 ft · high single storey', area: '4,148 sq ft', notes: 'Section of the single building (guessed use). Flour arrives by pneumatic line from the mill section, is bagged on three packers and stacked; dispatch from two shutters on the west side, with trucks loading parallel in the 19 ft strip along the main road.', round: 8 });
  label(p, 'Packing + flour godown', 269.5, 34, 32, '', 1);
  cutLabel(p, 'Packers', 288, 34, 12); cutLabel(p, 'Flour bags', 260, 32, 15);
  mergeByMaterial(p);
}

// ---------- 2-storey office annex with balcony (north-west corner) ----------
function annex(g) {
  const a = new THREE.Group(); a.name = 'annex'; g.add(a);
  const r = R.annex, AF = 11, z0 = 0.8, z1 = AF + 0.8;
  floorsBlock(a, r, 2, AF, M.annex, { parapet: 3, parapetMat: M.flourTrim, bands: M.flourTrim, colSpacing: 15, skip: 'S' });
  box(a, 241, 99, 298, 104, 0.7, M.slab, AF - 0.4);                                     // balcony over the north apron
  panel(a, [241, 104], [298, 104], AF + 0.3, 3.4, M.railBlue);
  [245, 260, 280, 294].forEach(x => box(a, x - .4, 103.2, x + .4, 104, AF - 0.4, M.plaster));
  box(a, 266, 98.8, 273, 99.6, 8, M.glass, 0.2).userData.cut = true;
  const top = new THREE.Group(); top.userData.cut = true; a.add(top);                    // on the roof, so they go with it in cut-away
  acUnit(top, 248, 74, 2 * AF); acUnit(top, 256, 74, 2 * AF); waterTank(top, 292, 74, 2 * AF);
  const g0 = new THREE.Group(), g1 = new THREE.Group(); g1.userData.upper = true; a.add(g0, g1);
  partition(g0, [262, 68.7], [262, 98.2], z0, 9.4); partition(g0, [280, 68.7], [280, 98.2], z0, 9.4);
  [[246, 76, 'N'], [254, 76, 'N'], [246, 88, 'S'], [254, 88, 'S']].forEach(([x, y, f]) => desk(g0, x, y, z0, f));
  counter(g0, 264, 90, 278, 92.5, z0, 3.4, M.wood); desk(g0, 288, 80, z0, 'N'); desk(g0, 288, 90, z0, 'S');
  partition(g1, [262, 68.7], [262, 98.2], z1, 9.4); partition(g1, [280, 68.7], [280, 98.2], z1, 9.4);
  desk(g1, 250, 84, z1, 'E'); desk(g1, 290, 84, z1, 'W'); counter(g1, 264, 74, 278, 86, z1, 2.6, M.wood);
  cutLabel(a, 'Despatch + accounts clerks', 250, 82, z0 + 7, 0); cutLabel(a, 'Reception', 271, 91, z0 + 7, 0); cutLabel(a, 'Purchase', 290, 85, z0 + 7, 0);
  cutLabel(a, 'Mill manager', 250, 84, z1 + 7, 1); cutLabel(a, 'Staff room', 271, 80, z1 + 7, 1); cutLabel(a, 'Shift office', 290, 84, z1 + 7, 1);
  tag(a, r, { name: 'Flour mill · office annex', status: 'existing', size: '61 × 31 ft · 2 storeys', area: '3,782 sq ft (2 floors)', notes: 'The 2-storey part with the balcony from the photo, placed at the north-west corner facing the branch road (position guessed). Ground: reception, despatch + accounts clerks, purchase. First: mill manager, staff room, shift office. Senior management sits in the head office.', round: 8 });
  label(a, 'Office annex', 269.5, 84, 28, '', 1);
  mergeByMaterial(a);
}

// ---------- rooftop solar on the back (south) part of the building ----------
function solar(g) {
  const s = new THREE.Group(); s.name = 'roofSolar'; s.userData.cut = true; g.add(s);
  // bran store flat roof (18 ft): three south-facing rows on low frames
  [5.5, 13.5, 21.5].forEach(y => { solarArray(s, 400, y, 20, 72, 7, 0.26, 0); [366, 384, 400, 416, 434].forEach(x => box(s, x - .2, y - .2, x + .2, y + .2, 1.6, M.steel, 18)); });
  // gable roofs of the wheat godown and the packing hall: flush panels on both slopes
  const slope = (cxRidge, halfW, eave, rise, y0, y1) => {
    const a = Math.atan2(rise, halfW), w = halfW - 2, len = w / Math.cos(a), cy = (y0 + y1) / 2, d = y1 - y0;
    [[1, -a], [-1, a]].forEach(([sgn, rz]) => { const cx = cxRidge + sgn * (1 + w / 2), z = eave + rise * (1 - (1 + w / 2) / halfW) + 0.65; solarArray(s, cx, cy, z, len, d, 0, rz); });
  };
  slope(330, 30, 22, 5, 4, 50);      // wheat godown (south half)
  slope(269.5, 30.5, 22, 5, 4, 64);  // packing hall (whole roof)
  tag(s, { x1: 239, y1: 0, x2: 440, y2: 64 }, { name: 'Flour mill · rooftop solar', status: 'existing', size: 'Bran store roof + both godown roofs (back of the building)', area: '≈7,000 sq ft of panels as drawn', notes: 'Saad: there are solar panels on the back of the flour mill too. Shown on the low back sections: three tilted rows on the bran store’s flat roof and flush panels on both slopes of the wheat godown (south half) and the packing hall. As drawn ≈7,000 sq ft of panels ≈140 kWp at today’s panel ratings; the real array layout and size are guessed.', round: 9 });
  mergeByMaterial(s);
}
