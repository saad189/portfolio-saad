// v29–v30 — "Extended Land": what changes inside the compound when the land behind is bought.
//  · East block (x 220–440 × y 151.5–280.5): head office + owners' flats, lawn, backyard, organic farms, solar shed, farmer residence,
//    livestock shed, farmer's path, QC lab, flour truck parking and the silo strip are all cleared (east.js carries userData.backOff).
//    v30: one building, two uses — ground floor = the whole head office, 1st + 2nd = one two-floor family apartment (6 bedrooms);
//    the building is 22 ft longer to the west (the fountain island is shorter); the lawn is half as deep.
//  · v30 flour mill front (x 220–440 × y 134–151.5): the strip the lawn gave up — truck lay-by, rounded corner, bike shed.
//  · Mill front block (x 111.6–194.5 × y 411–513): stores A + B and the staff flats go (the paddy godown behind the mill replaces
//    the stores, the flats move behind the flour mill). v30: north half a lawn, south half a mosque + drivers' rest area.
//    v37: a 5 ft footpath along the main road (x 190–195); the lawn ends at x 190 and the mosque moved 5.2 ft west.
// Everything here carries userData.back (shown with "Extended Land").
import * as THREE from 'three';
import { M, P, box, slab, segBox, cyl, label, tag, trees, car, truck, person, solarArray, desk, table, sofa, bed, stairFlight, strut, mergeByMaterial, footpath, FOOTPATH_CARD,
  gableShed, shutter, hopper, roundRectPts } from '../lib.js';
import { SITE } from '../site.js';
import { YARD_R } from './storage.js';

const ROUND = 30;
let _xm = null;
function XM() {
  if (_xm) return _xm;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  _xm = {
    curtain: new THREE.MeshStandardMaterial({ color: 0x6f93a8, metalness: 0.55, roughness: 0.12, transparent: true, opacity: 0.72 }),
    lantern: new THREE.MeshStandardMaterial({ color: 0x9cc3d6, metalness: 0.4, roughness: 0.08, transparent: true, opacity: 0.5, depthWrite: false }),
    white: std({ color: 0xf1f1ee, roughness: 0.5 }),
    media: std({ color: 0x0c1d2e, emissive: 0x2a8fd6, emissiveIntensity: 0.55 }),
    sign: std({ map: tex(1024, 200, (x, w, h) => { x.fillStyle = '#1b1f24'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8c66a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 64px sans-serif'; x.fillText('MASHALLAH  ·  AL-SADIQ', w / 2, h * 0.4); x.fillStyle = '#ffffff'; x.font = '34px sans-serif'; x.fillText('HEAD OFFICE  ·  RICE  ·  FLOUR', w / 2, h * 0.78); }), emissive: 0x111111 }),
    ev: std({ color: 0x1f8a4c, emissive: 0x0d3a20 }),
    vip: std({ color: 0xc9a227 }),
    pool: std({ color: 0x3f86a8, metalness: 0.2, roughness: 0.1 }),
    deck: std({ color: 0x8a6440, roughness: 0.8 }),
    // v30
    marble: std({ color: 0xf4f1ea, roughness: 0.35 }),
    mosque: std({ color: 0xf5f3ee, roughness: 0.75 }),
    dome: std({ color: 0x2e8b57, metalness: 0.3, roughness: 0.4 }),
    gold: std({ color: 0xc9a227, metalness: 0.6, roughness: 0.3 }),
    rug: std({ color: 0x7a2e2e, roughness: 0.95 }),
    carpet: std({ color: 0x8c7b63, roughness: 0.95 }),
    felt: std({ color: 0x1f6b3a, roughness: 0.9 }),
    tt: std({ color: 0x1d4f91, roughness: 0.5 }),
    kitchen: std({ color: 0x2a2c30, roughness: 0.3 }),
    island: std({ color: 0xe9e6df, roughness: 0.3 }),
    play: std({ color: 0x2f7dd1, roughness: 0.5 }), play2: std({ color: 0xf2a516, roughness: 0.5 }), play3: std({ color: 0xd8433b, roughness: 0.5 }),
    model: std({ color: 0xcbbd9a, roughness: 0.8 }),
    bike: std({ color: 0x1b1b1b, roughness: 0.5 }), bikeRed: std({ color: 0xb3261e, roughness: 0.4 }),
    cooler: std({ color: 0x2f7dd1, roughness: 0.4 }),
    restRoof: std({ color: 0x3f7f4f, metalness: 0.3, roughness: 0.5 }),
  };
  return _xm;
}
// charpai (woven string bed), long axis along y unless rot
function charpai(p, x, y, rot = false, z = 0) {
  const [hx, hy] = rot ? [3, 1.5] : [1.5, 3];
  box(p, x - hx, y - hy, x + hx, y + hy, 0.3, M.wood, z + 1.2);
  box(p, x - hx + .2, y - hy + .2, x + hx - .2, y + hy - .2, 0.12, M.jute, z + 1.42);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(p, x + a * (hx - .15) - .15, y + b * (hy - .15) - .15, x + a * (hx - .15) + .15, y + b * (hy - .15) + .15, 1.4, M.wood, z));
}
// room label shown only in cut-away, on its own floor (0 ground, 1 first, 2 second)
function rl(g, text, x, y, z, fl) {
  const l = label(g, text, x, y, z + 5, 'cut', 1); l.userData.cutOnly = true;
  if (fl === 0) l.userData.groundOnly = true; else if (fl === 1) l.userData.firstOnly = true; else l.userData.upper2 = true;
  return l;
}
// partitions: list of [x1, y1, x2, y2]
function walls(g, list, z, mat = M.partition, h = 9.4) { list.forEach(([a, b, c, d]) => segBox(g, [a, b], [c, d], 0.4, h, mat, z)); }

export function build(scene) {
  const g = new THREE.Group(); g.name = 'extendedCompound'; scene.add(g);
  const on = new THREE.Group(); on.userData.back = true; on.userData.ultraOff = true; g.add(on);
  campus(on);
  flourFront(on);
  frontGodown(on);                                                                 // v44: the paddy godown where the drying yard was
  // mill-front lawn + mosque + rest area: only where the original (hybrid) front zone or variations 4–6 stand in place
  const fw = new THREE.Group(); fw.userData.fronts = [0, 4, 5, 6]; g.add(fw);
  const fl = new THREE.Group(); fl.userData.back = true; fl.userData.ultraOff = true; fw.add(fl);
  frontLawn(fl);
  mergeByMaterial(on); mergeByMaterial(fl);
  return g;
}

// ---------- head office + family apartment ----------
const B = { x1: 300, y1: 178, x2: 426, y2: 244 };                 // v30: 126 × 66 ft, G+2 (v29: x 322–426)
const LN = { x1: 292, y1: 197, x2: 308, y2: 225 };                 // glass lantern: office entrance below, the family's stair above
const FH = 14, H = 3 * FH, Z0 = 0.9, Z1 = FH + 0.6, Z2 = 2 * FH + 0.6;
// lawn corner rounded towards the branch road (trucks turning in from the main road)
const ARC = []; for (let i = 0; i <= 8; i++) { const t = Math.PI + i / 8 * Math.PI / 2; ARC.push([235.5 + 15 * Math.cos(t), 166.5 + 15 * Math.sin(t)]); }

function campus(parent) {
  const c = new THREE.Group(); c.name = 'campus'; parent.add(c);
  const X = XM();
  slab(c, [[220.5, 280], ...ARC, [439.4, 151.5], [439.4, 280]], 0.3, M.grass);
  // forecourt drop-off loop round a shorter island (v30: 36 ft, was 60) with the fountain + flags
  const IS = [[236, 199], [272, 199], [272, 227], [236, 227]];
  slab(c, [[222, 186], [300, 186], [300, 240], [222, 240]], 0.34, M.stone, 0, [IS.slice().reverse()]);
  slab(c, IS, 0.4, M.grass);
  const fx = 254, fy = 213;
  cyl(c, fx, fy, 6.5, 0.5, M.stoneDark, 0.3, 32); cyl(c, fx, fy, 5.7, 0.15, X.pool, 0.75, 32); cyl(c, fx, fy, 1.1, 4.2, M.stone, 0.3, 16); cyl(c, fx, fy, 2, 0.3, M.stone, 4.5, 16);
  [[262, 223], [266, 223], [270, 223]].forEach(([x, y], i) => { cyl(c, x, y, 0.18, 26, M.fin, 0.4, 8); box(c, x + .2, y - .05, x + 5.2, y + .05, 3.2, [M.tarpGreen, M.whitePaint, M.trimRed][i], 21.5); });
  [[240, 203], [240, 223], [268, 203]].forEach(([x, y]) => box(c, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 1.4, M.hedge, 0.4));
  // gate on the main road: two pillars per opening + a low sign wall in the middle
  [[221, 186.5], [221, 199], [221, 227], [221, 239.5]].forEach(([x, y]) => { box(c, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 9, M.stoneDark); box(c, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0.6, M.darkMetal, 9); });
  box(c, 220.6, 201, 222, 225, 5, M.stoneDark, 0.3);
  const gs = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.9), X.sign); gs.position.copy(P(220.5, 213, 2.8)); gs.rotation.y = -Math.PI / 2; gs.userData.keep = true; c.add(gs);
  // hedges: main road, round the corner, along the flour mill front
  box(c, 220.5, 166.5, 221.8, 186, 2.6, M.hedge, 0.3); box(c, 220.5, 240, 221.8, 246, 2.6, M.hedge, 0.3);
  for (let i = 0; i < ARC.length - 1; i++) segBox(c, [ARC[i][0] + .7, ARC[i][1] + .7], [ARC[i + 1][0] + .7, ARC[i + 1][1] + .7], 1.3, 2.6, M.hedge, 0.3);
  box(c, 235.5, 151.6, 439, 152.9, 2.6, M.hedge, 0.3);
  // executive + VIP parking along the north wall: aisle from the forecourt, 21 bays, VIP bays nearest the entrance with EV chargers;
  // the family's bays at the east end, by the apartment's own door
  slab(c, [[222, 240], [236, 240], [236, 246], [436, 246], [436, 280], [222, 280]], 0.34, M.asphalt);
  for (let i = 0; i <= 21; i++) { const x = 236 + i * 9.5; box(c, x - .2, 262, x + .2, 279.6, 0.05, M.whitePaint, 0.34, false); }
  for (let i = 7; i < 13; i++) { const x = 236 + i * 9.5; box(c, x + 1.5, 270, x + 8, 270.6, 0.06, X.vip, 0.34, false); box(c, x + 4.2, 278.4, x + 5.6, 279.4, 4.5, X.ev, 0.34); }
  const col = [0x111418, 0xffffff, 0x2b2f36, 0x9aa3a8, 0x1f2a44, 0xd8d4cc, 0x7a1f1f, 0x111418, 0xffffff];
  [0, 1, 3, 5, 7, 8, 9, 11, 13, 16, 18, 19].forEach((i, k) => car(c, 236 + i * 9.5 + 4.75, 271, 0, col[k % col.length]));
  car(c, 283, 220, Math.PI / 2, 0x111418);                                                     // VIP car at the porte-cochère
  // v33: parking shed over all 21 bays — cantilevered from a row of posts along the north wall, white steel, dark metal roof
  const pkS = new THREE.Group(); pkS.name = 'parkingShed'; c.add(pkS);
  for (let x = 236; x <= 436; x += 19) { cyl(pkS, x, 278.6, 0.35, 10, M.fin, 0.34, 10); strut(pkS, [x, 278.6, 9.9], [x, 261.5, 9.2], 0.45, X.white); }
  const pr = box(pkS, 234.5, 260.5, 436, 280, 0.35, M.steelDark, 10.4); pr.rotation.x = -0.035;
  box(pkS, 234.5, 260.2, 436, 260.8, 1.1, X.white, 9.4); box(pkS, 234.5, 279.6, 436, 280.2, 1.1, X.white, 10.1);
  box(pkS, 236, 264, 436, 264.4, 0.15, X.media, 9.3);                                             // LED strip under the front edge
  label(pkS, 'Parking shed · 21 bays', 336, 266, 13, '', 2);
  hqBuilding(c);
  // ---- south: reflecting pool, deck, the lawn (v30: half as deep), walks, pergola, benches, trees ----
  slab(c, [[310, 168], [416, 168], [416, 176], [310, 176]], 0.5, M.stoneDark); slab(c, [[311, 169], [415, 169], [415, 175], [311, 175]], 0.55, X.pool);
  slab(c, [[304, 176], [422, 176], [422, 178], [304, 178]], 0.6, X.deck);
  slab(c, [[251, 156], [257, 156], [257, 186], [251, 186]], 0.36, M.slab);                         // walk from the forecourt down the lawn
  slab(c, [[257, 156], [436, 156], [436, 160], [257, 160]], 0.36, M.slab);
  [[320, 163], [360, 163], [400, 163]].forEach(([x, y]) => { box(c, x - 2.5, y - .6, x + 2.5, y + .6, 0.3, M.wood, 1.5); box(c, x - 2.5, y + .4, x + 2.5, y + .6, 1.3, M.wood, 1.8); });
  [[228, 160], [246, 160], [228, 178], [246, 178]].forEach(([x, y]) => box(c, x - .3, y - .3, x + .3, y + .3, 9, M.wood, 0.3));
  box(c, 226, 158, 248, 180, 0.5, M.wood, 9.3); for (let x = 227; x < 248; x += 2) box(c, x - .15, 158, x + .15, 180, 0.4, M.wood, 9.8);   // pergola
  sofa(c, 230, 166, 244, 168.5, 0.3);
  box(c, 262, 164, 296, 168, 0.9, M.flowers, 0.3, false); box(c, 280, 162, 300, 165, 0.9, M.flowers, 0.3, false);
  trees(c, [[228, 156, 0.4, 0], [300, 154.5, 0.42, 0], [340, 154.5, 0.42, 0], [380, 154.5, 0.42, 0], [420, 154.5, 0.4, 0], [432, 170, 0.4, 0], [296, 180, 0.38, 0]], 27);
  // service yard (east): standby generator, chillers; the walk from the family bays to the apartment door
  slab(c, [[427, 178], [439, 178], [439, 244], [427, 244]], 0.34, M.concrete);
  box(c, 428.5, 180, 437.5, 193, 7, M.steelDark); for (let i = 0; i < 2; i++) box(c, 428.5, 196 + i * 11, 437.5, 204 + i * 11, 6, M.whitePaint);
  person(c, 254, 170, 0.3, M.kurta3); person(c, 352, 165, 0.3); person(c, 288, 212, 0.3, M.kurta2); person(c, 415, 252, 0.34, M.kurta);
  tag(c, { x1: 220, y1: 151.5, x2: 440, y2: 280.5 }, CAMPUS_CARD);
  label(c, 'Lawn', 340, 164, 3, '', 2);
  label(c, 'Executive + VIP parking', 330, 271, 6, '', 2);
  label(c, 'Drop-off · flags · fountain', 254, 213, 8, '', 2);
}

// ---- the head office + family apartment building (v43: exported so Ultra Extended Land can stand it, turned, on the front piece) ----
export function hqBuilding(c) {
  const X = XM();
  const bd = new THREE.Group(); bd.name = 'hqBuilding'; c.add(bd);
  const cut = (o) => { o.userData.cut = true; return o; }, up = (o) => { o.userData.upper = true; return o; }, up2 = (o) => { o.userData.upper = true; o.userData.upper2 = true; return o; };
  box(bd, B.x1 - 2, B.y1 - 2, B.x2 + 2, B.y2 + 2, 0.9, M.stone, 0);
  up(box(bd, B.x1 - .6, B.y1 - .6, B.x2 + .6, B.y2 + .6, 1.1, X.white, FH - 0.5));
  up2(box(bd, B.x1 - .6, B.y1 - .6, B.x2 + .6, B.y2 + .6, 1.1, X.white, 2 * FH - 0.5));
  cut(box(bd, B.x1 - .8, B.y1 + 5.4, B.x2 + .8, B.y2 + .8, 1.4, X.white, H - 0.4));               // roof slab
  // curtain walls per floor (cut-away hides them so the floors show); none behind the lantern, which is the enclosure there
  for (let f = 0; f < 3; f++) {
    const z = f * FH + (f ? 0.6 : 0.9), h = FH - (f ? 1.1 : 1.4), y1 = f === 2 ? B.y1 + 6 : B.y1;
    const wrap = f === 2 ? up2 : f ? up : (o) => o;
    [[B.x1, y1, B.x2, y1 + .5], [B.x1, B.y2 - .5, B.x2, B.y2], [B.x1, y1, B.x1 + .5, LN.y1], [B.x1, LN.y2, B.x1 + .5, B.y2], [B.x2 - .5, y1, B.x2, B.y2]].forEach(([a, b2, cc, d]) => wrap(cut(box(bd, a, b2, cc, d, h, X.curtain, z))));
    for (let x = B.x1 + 4; x < B.x2; x += 5) wrap(cut(box(bd, x - .18, y1 - .9, x + .18, y1, h, M.fin, z)));          // vertical fins (south)
    for (let y = B.y1 + 4; y < B.y2; y += 5) if (y < LN.y1 || y > LN.y2) wrap(cut(box(bd, B.x1 - .9, y - .18, B.x1, y + .18, h, M.fin, z)));   // fins (west)
  }
  up2(box(bd, B.x1 + 2, B.y1 - .2, B.x2 - 2, B.y1 + .3, 3.4, M.glassRail, 2 * FH + 0.6));             // rail of the bedrooms' terrace (south)
  // entrance lantern: full-height glass on the west face, rising above the roof; inside it, the 1st-floor slab (the vestibule's
  // ceiling) and the family's stair: 1st → 2nd floor, 2nd floor → roof terrace
  cut(box(bd, LN.x1, LN.y1, LN.x2, LN.y2, H + 5, X.lantern, 0.9));
  cut(box(bd, LN.x1 - .4, LN.y1 - .4, LN.x2 + .4, LN.y2 + .4, 0.5, M.fin, H + 5.9));
  up(box(bd, LN.x1, LN.y1, B.x1, LN.y2, 1.1, X.white, FH - 0.5));
  up2(box(bd, 296.6, LN.y1, B.x1, LN.y2, 1.1, X.white, 2 * FH - 0.5)); up2(box(bd, LN.x1, 221.5, 296.6, LN.y2, 1.1, X.white, 2 * FH - 0.5));
  const st1 = new THREE.Group(); st1.userData.upper = true; bd.add(st1); stairFlight(st1, [294.6, 200, Z1], [294.6, 221.5, Z2], 3, M.fin);
  const st2 = new THREE.Group(); st2.userData.upper = true; st2.userData.upper2 = true; bd.add(st2); stairFlight(st2, [298.3, 221.5, Z2], [298.3, 200.5, H + 0.6], 3, M.fin);
  box(bd, 291.8, 206, 292.2, 216, 9, M.darkMetal, 0.9);                                                // glass entrance doors
  // porte-cochère over the drop-off lane, sign on its fascia
  box(bd, 274, 204, LN.x1, 230, 0.9, X.white, 15); box(bd, 273.6, 203.6, 274.2, 230.4, 2.2, M.darkMetal, 13.8);
  [[276, 205.5], [276, 228.5]].forEach(([x, y]) => cyl(bd, x, y, 0.5, 15, M.fin, 0, 12));
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.9), X.sign); ps.position.copy(P(273.5, 217, 14.9)); ps.rotation.y = -Math.PI / 2; ps.userData.keep = true; bd.add(ps);
  const rs = new THREE.Mesh(new THREE.PlaneGeometry(30, 5.8), X.sign); rs.position.copy(P(B.x1 - 0.9, 236, H - 4)); rs.rotation.y = -Math.PI / 2; rs.userData.keep = true; rs.userData.cut = true; bd.add(rs);
  // the apartment's own door on the north side (canopy), opposite the family's parking bays
  box(bd, 406, 244, 424, 250, 0.6, X.white, 11); box(bd, 411, 243.7, 419, 244.3, 9, M.darkMetal, 0.9);
  [[406.6, 249.4], [423.4, 249.4]].forEach(([x, y]) => cyl(bd, x, y, 0.3, 10.2, M.fin, 0.9, 8));
  // roof: terrace with BBQ, dining, pergola, jacuzzi and planters (west), solar rows (east), plant screen
  const rf = new THREE.Group(); rf.userData.cut = true; bd.add(rf);
  [190, 203, 216, 229].forEach(y => solarArray(rf, 400, y, H + 2.6, 48, 8, 0.2, 0));
  slab(rf, [[B.x1 + 1, B.y1 + 7], [372, B.y1 + 7], [372, B.y2 - 1], [B.x1 + 1, B.y2 - 1]], 0.3, X.deck, H + 1);
  slab(rf, [[350, 187], [370, 187], [370, 200], [350, 200]], 0.6, M.grass, H + 1); slab(rf, [[320, 187], [340, 187], [340, 195], [320, 195]], 0.6, M.grass, H + 1);
  [[B.x1 + 1, B.y1 + 6.4, 372, B.y1 + 7], [B.x1 + 1, B.y2 - 1.6, 372, B.y2 - 1], [B.x1 + .6, B.y1 + 6.4, B.x1 + 1.2, LN.y1], [B.x1 + .6, LN.y2, B.x1 + 1.2, B.y2 - 1]].forEach(([a, b2, cc, d]) => box(rf, a, b2, cc, d, 3.4, M.glassRail, H + 1));
  box(rf, 312, 236, 328, 239, 3.2, X.kitchen, H + 1.3); cyl(rf, 314, 237.5, 0.6, 5, M.steel, H + 4.5, 8);           // BBQ counter + flue
  table(rf, 313, 225, 327, 231, H + 1.3);                                                             // outdoor dining
  [[330, 210], [330, 222], [346, 210], [346, 222]].forEach(([x, y]) => cyl(rf, x, y, 0.3, 9, M.wood, H + 1.3, 8));
  box(rf, 329, 209, 347, 223, 0.4, M.wood, H + 10.3); for (let x = 330; x < 347; x += 2) box(rf, x - .15, 209, x + .15, 223, 0.4, M.wood, H + 10.7);   // pergola
  sofa(rf, 332, 212, 344, 214.5, H + 1.3); sofa(rf, 332, 218, 344, 220.5, H + 1.3);
  cyl(rf, 360, 228, 4.6, 2.6, M.stone, H + 1.3, 24); cyl(rf, 360, 228, 4, 0.2, X.pool, H + 3.8, 24);                // jacuzzi
  [[352, 236, 362, 238.5], [362, 212, 370, 214.5]].forEach(([a, b2, cc, d]) => box(rf, a, b2, cc, d, 1.2, M.cushion, H + 1.3));   // loungers
  [[356, 193], [366, 194], [324, 191], [306, 238], [368, 238]].forEach(([x, y]) => { box(rf, x - 1.6, y - 1.6, x + 1.6, y + 1.6, 2.2, M.stoneDark, H + 1.3); box(rf, x - 1.3, y - 1.3, x + 1.3, y + 1.3, 2.4, M.hedge, H + 3.5); });   // planters
  box(rf, 376, 236, 420, 241, 4, M.fin, H + 1);
  // ---- inside (cut-away: once = 2nd floor, twice = 1st floor, three times = ground floor) ----
  hqGround(bd); hqFirst(bd); hqSecond(bd);
  tag(bd, B, HQ_CARD);
  label(bd, 'Head office + family apartment', 363, 211, H + 12, 'major', 1).userData.noCut = true;
  return bd;
}

// ground floor: the whole head office
function hqGround(bd) {
  const X = XM(), g = new THREE.Group(); g.name = 'hqGround'; bd.add(g); const z = Z0;
  const GL = (list) => walls(g, list, z, M.glassRail, 9), SW = (list) => walls(g, list, z);
  GL([[300, 196, 312, 196], [324, 196, 336, 196], [324, 228, 336, 228], [336, 178, 336, 205], [336, 211, 336, 244], [356, 178, 356, 205], [336, 205, 386, 205], [336, 211, 392, 211], [364, 211, 364, 244]]);
  SW([[300, 228, 316, 228], [316, 228, 316, 244], [371, 178, 371, 205], [386, 178, 386, 205], [386, 205, 404, 205], [396, 178, 396, 205], [386, 190, 396, 190], [392, 211, 404, 211], [392, 211, 392, 244], [392, 218, 404, 218], [392, 226, 404, 226], [392, 234, 404, 234], [404, 205, 404, 244], [404, 205, 426, 205]]);
  // lobby: reception desk, media wall, seating
  box(g, 320, 203, 323, 219, 3.4, M.stone, z); box(g, 335.2, 212, 335.8, 227, 10, X.media, z);
  sofa(g, 310, 223, 318, 226, z); sofa(g, 310, 198.5, 318, 201.5, z);
  person(g, 324.5, 211, z, M.kurta2); person(g, 304, 212, z);
  // brand gallery (display room): plinths with packs and sample jars, a scale model of the compound, a display wall
  [[306, 182], [306, 190], [330, 182], [330, 190]].forEach(([x, y]) => { box(g, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 3, M.stone, z); box(g, x - 1, y - 1.2, x + 1, y + 1.2, 1.4, M.bags, z + 3); });
  box(g, 312, 184, 324, 191, 2.6, M.wood, z); box(g, 312.4, 184.4, 323.6, 190.6, 0.3, X.model, z + 2.6);
  [[314, 186, 318, 188, 1.2], [319, 185, 322, 189, 0.9], [313, 189, 316, 190.2, 0.6]].forEach(([a, b, c2, d, h]) => box(g, a, b, c2, d, h, M.whitePaint, z + 2.9));
  box(g, 300.6, 180, 301.6, 194, 8, M.wood, z);
  // prayer room (mihrab on the west wall) + dealers' lounge with a coffee bar
  [303, 306.5, 310].forEach(x => box(g, x, 229.5, x + 2.6, 242.5, 0.08, X.rug, z, false)); box(g, 300.6, 234, 301.4, 238, 8, M.wood, z);
  box(g, 330, 230, 335, 242, 3.5, X.kitchen, z); sofa(g, 318, 240, 327, 243, z); sofa(g, 318, 229.5, 321, 237, z); box(g, 322, 232, 326, 236, 1.4, M.wood, z);
  // meeting room (10), two directors, CEO suite (PA, private washroom, office with a sitting area)
  table(g, 341, 186, 351, 198, z); box(g, 355, 187, 355.6, 197, 5, X.media, z + 3);
  [[363.5, 186], [378.5, 186]].forEach(([x, y]) => { desk(g, x, y, z, 'N'); box(g, x - 3, y + 4, x - 1.6, y + 5.4, 1.6, M.cushion, z); box(g, x + 1.6, y + 4, x + 3, y + 5.4, 1.6, M.cushion, z); sofa(g, x - 6, 200, x + 6, 202.5, z); });
  desk(g, 391, 196, z, 'N'); box(g, 386.5, 178.5, 395.5, 189.5, 0.1, M.tile, z, false); box(g, 393, 179, 395, 182, 1.6, M.whitePaint, z);
  box(g, 416, 191, 420, 201, 2.6, M.wood, z); box(g, 421, 194.5, 423, 197.5, 3.6, M.cushion, z); [[413, 193], [413, 199]].forEach(([x, y]) => box(g, x - .8, y - .8, x + .8, y + .8, 1.6, M.cushion, z));
  sofa(g, 400, 179.5, 412, 182.5, z); sofa(g, 398.5, 183, 401.5, 193, z); box(g, 404, 185, 410, 189, 1.4, M.wood, z);
  person(g, 422, 196, z, M.kurta); person(g, 366, 191, z, M.kurta3);
  // boardroom (≈18, video wall), accounts + sales + cashier, pantry / washrooms / server + CCTV
  table(g, 344, 216, 356, 240, z); box(g, 344, 211.6, 356, 212.2, 6, X.media, z + 3);
  [369, 377, 385].forEach(x => { desk(g, x, 224, z, 'N'); desk(g, x, 236, z, 'S'); }); box(g, 365, 211.6, 375, 214, 3.6, M.wood, z);
  box(g, 393, 211.6, 403.5, 213.6, 3, X.kitchen, z); box(g, 392.6, 218.6, 403.6, 233.6, 0.1, M.tile, z, false);
  [394, 397.5, 401].forEach(x => box(g, x - 1, 236, x + 1, 239, 7, M.darkMetal, z));
  // residents' lobby: lift, stair, the apartment's own door on the north
  box(g, 404.2, 211.2, 411, 218, 9.4, M.partition, z); box(g, 405, 217.9, 410, 218.3, 8, M.darkMetal, z);
  box(g, 404.6, 225.6, 425.6, 243.6, 0.1, X.marble, z, false); sofa(g, 420, 230, 423, 238, z); box(g, 406, 238, 412, 240, 3, M.wood, z);
  stairFlight(g, [415, 213, z], [415, 223, z + 7], 3, M.fin); stairFlight(g, [422, 223, z + 7], [422, 213, z + 14], 3, M.fin);
  rl(g, 'Lobby · reception', 318, 211, z, 0); rl(g, 'Brand gallery', 318, 188, z, 0); rl(g, 'Prayer', 308, 236, z, 0); rl(g, 'Dealers’ lounge', 326, 236, z, 0);
  rl(g, 'Meeting', 346, 192, z, 0); rl(g, 'Directors', 371, 192, z, 0); rl(g, 'CEO office', 411, 192, z, 0);
  rl(g, 'Boardroom', 350, 228, z, 0); rl(g, 'Accounts · sales', 378, 230, z, 0); rl(g, 'Residents’ door', 415, 234, z, 0);
}

// 1st floor: the apartment's family + guests floor
function hqFirst(bd) {
  const X = XM(), g = new THREE.Group(); g.name = 'hqFirst'; g.userData.upper = true; bd.add(g); const z = Z1;
  walls(g, [[308, 205, 404, 205], [308, 211, 404, 211], [300, 197, 308, 197], [308, 197, 308, 205], [300, 225, 308, 225], [336, 178, 336, 205], [374, 178, 374, 205], [398, 178, 398, 205],
    [336, 211, 336, 244], [362, 211, 362, 244], [378, 211, 378, 244], [362, 222, 378, 222], [362, 230, 378, 230], [404, 211, 404, 225], [404, 225, 426, 225], [404, 205, 426, 205], [326, 178, 326, 192], [326, 192, 336, 192], [336, 230, 346, 230], [346, 230, 346, 244], [404, 225, 404, 244]], z);
  box(g, 404.2, 211.2, 411, 218, 9.4, M.partition, z);
  stairFlight(g, [415, 213, z], [415, 223, z + 7], 3, M.fin); stairFlight(g, [422, 223, z + 7], [422, 213, z + 14], 3, M.fin);
  // foyer
  box(g, 404.6, 225.6, 425.6, 243.6, 0.1, X.marble, z, false); box(g, 418, 241.5, 424, 243, 3, M.wood, z);
  // drawing room, dining for 12, family lounge
  box(g, 403, 184, 421, 198, 0.06, X.carpet, z, false); sofa(g, 403, 182, 421, 185, z); sofa(g, 403, 197, 421, 200, z); sofa(g, 422, 186, 425, 196, z); box(g, 408, 188, 416, 194, 1.4, M.wood, z);
  table(g, 381, 183, 391, 201, z);
  box(g, 342, 182, 360, 197, 0.06, X.carpet, z, false); sofa(g, 342, 181, 362, 184, z); sofa(g, 359, 184, 362, 197, z); box(g, 346, 188, 354, 192, 1.4, M.wood, z); box(g, 340, 182, 340.6, 196, 6, X.media, z + 2);
  // parents' suite (bed, bath, wardrobe)
  bed(g, 306, 182, 313, 190, z); box(g, 326.5, 178.5, 335.5, 191.5, 0.1, M.tile, z, false); box(g, 316, 198.5, 324, 200.5, 7.5, M.wood, z); sofa(g, 318, 181, 324, 183.5, z);
  // show kitchen with an island + breakfast table; back kitchen, pantry + laundry, maid's room
  box(g, 379, 241, 403.5, 243.6, 3, X.kitchen, z); box(g, 401, 212, 403.6, 241, 3, X.kitchen, z); box(g, 385, 226, 397, 231, 3, X.island, z);
  [387, 390, 393, 396].forEach(x => box(g, x - .6, 223.6, x + .6, 224.8, 2.6, M.cushion, z)); table(g, 382, 213, 390, 218, z);
  box(g, 363, 241, 377.5, 243.6, 3, X.kitchen, z); box(g, 363, 223, 365, 229, 6, M.wood, z); [370, 374].forEach(x => box(g, x - 1.2, 223, x + 1.2, 225.5, 3, M.whitePaint, z));
  bed(g, 364, 213, 369, 219, z);
  // guest suite
  bed(g, 342, 214, 349, 222, z); box(g, 336.5, 230.5, 345.5, 243.5, 0.1, M.tile, z, false); box(g, 352, 241, 361, 243, 7.5, M.wood, z); sofa(g, 354, 213, 360, 215.5, z);
  // games room: table tennis, pool table, foosball, gaming corner, arcade cabinets
  box(g, 312, 223.5, 317, 232.5, 2.5, X.tt, z); box(g, 311.6, 227.9, 317.4, 228.1, 0.6, M.whitePaint, z + 2.5);
  box(g, 325, 215, 329.5, 223, 2.8, X.felt, z); box(g, 324.6, 214.6, 329.9, 223.4, 2.55, M.wood, z);
  box(g, 324.5, 233, 329.5, 236, 3, M.wood, z); box(g, 301, 232, 303.5, 242, 1.5, M.cushion, z); box(g, 306.8, 233, 307.4, 241, 4, X.media, z + 2.5);
  [331, 333.5].forEach(x => box(g, x - 1, 240.5, x + 1, 243, 6, X.play3, z));
  person(g, 314.5, 219, z, M.kurta2); person(g, 314.5, 237, z, M.kurta3); person(g, 393, 228.5, z);
  rl(g, 'Foyer', 415, 234, z, 1); rl(g, 'Drawing room', 412, 191, z, 1); rl(g, 'Dining (12)', 386, 191, z, 1); rl(g, 'Family lounge', 352, 191, z, 1);
  rl(g, 'Parents’ suite', 316, 188, z, 1); rl(g, 'Kitchen', 391, 236, z, 1); rl(g, 'Back kitchen · maid', 370, 236, z, 1); rl(g, 'Guest suite', 350, 226, z, 1); rl(g, 'Games room', 319, 238, z, 1);
}

// 2nd floor: bedrooms, kids, gym, cinema, study
function hqSecond(bd) {
  const X = XM(), g = new THREE.Group(); g.name = 'hqSecond'; g.userData.upper = true; g.userData.upper2 = true; bd.add(g); const z = Z2;
  walls(g, [[308, 205, 404, 205], [308, 211, 404, 211], [300, 197, 308, 197], [308, 197, 308, 205], [300, 225, 308, 225], [336, 184, 336, 205], [360, 184, 360, 205], [384, 184, 384, 205], [396, 184, 396, 205], [384, 198, 396, 198],
    [326, 211, 326, 244], [354, 211, 354, 244], [380, 211, 380, 244], [354, 219, 362, 219], [362, 211, 362, 219], [404, 211, 404, 225], [404, 225, 426, 225], [404, 205, 426, 205], [330, 197, 336, 197], [354, 197, 360, 197], [378, 197, 384, 197], [330, 197, 330, 205], [354, 197, 354, 205], [378, 197, 378, 205], [404, 225, 404, 244]], z);
  box(g, 404.2, 211.2, 411, 218, 9.4, M.partition, z);
  // master suite: bedroom with a sitting corner, bath, walk-in wardrobe; three bedrooms with their own bath
  bed(g, 414, 188, 423, 197, z); sofa(g, 399, 186, 402, 194, z); box(g, 384.5, 184.5, 395.5, 197.5, 0.1, M.tile, z, false); box(g, 385, 202.5, 395.5, 204.5, 7.5, M.wood, z); box(g, 385, 198.5, 386.5, 204, 7.5, M.wood, z);
  [[312, 336], [340, 360], [364, 384]].forEach(([x, e]) => { bed(g, x, 186, x + 6.5, 193.5, z); box(g, e - 5.6, 197.4, e - .4, 204.6, 0.1, M.tile, z, false); box(g, e - 18, 203, e - 7, 204.6, 7.5, M.wood, z); });
  // upper lounge by the stair, home cinema, gym + steam room, kids' play room, study
  sofa(g, 410, 230, 424, 233, z); box(g, 404.6, 225.6, 425.6, 243.6, 0.06, X.carpet, z, false);
  box(g, 380.6, 215, 381.2, 240, 8, X.media, z + 1.5); [389, 395, 401].forEach((x, i) => box(g, x - 1.5, 216, x + 1.5, 239, 1.6 + i * 0.6, M.cushion, z));
  [[358, 241], [364, 241], [370, 241]].forEach(([x, y]) => { box(g, x - 1.2, y - 2.8, x + 1.2, y + 2.8, 0.8, M.darkMetal, z); box(g, x - 1, y + 2.2, x + 1, y + 2.6, 4.5, M.darkMetal, z); });
  box(g, 376, 222, 379, 234, 6, M.darkMetal, z); box(g, 366, 226, 368, 232, 1.5, M.cushion, z); box(g, 354.6, 211.4, 361.6, 218.6, 0.1, M.tile, z, false); box(g, 379.4, 220, 379.8, 238, 7, M.glassRail, z);
  slab(g, [[328, 214], [352, 214], [352, 242], [328, 242]], 0.5, X.play2, z); box(g, 330, 216, 338, 222, 2.5, X.play, z + .5); box(g, 342, 232, 350, 240, 3.5, X.play3, z + .5);
  cyl(g, 345, 220, 3.5, 2, X.play, z + .5, 16); box(g, 331, 236, 334, 241, 5, X.play2, z + .5); table(g, 338, 226, 344, 230, z + .5, false);
  [309, 317].forEach(x => box(g, x - 1, 242, x + 7, 243.6, 8, M.wood, z)); desk(g, 317, 222, z, 'N'); sofa(g, 301, 230, 304, 240, z);
  person(g, 340, 225, z + .5, M.kurta3); person(g, 365, 236, z, M.kurta2);
  rl(g, 'Master suite', 410, 193, z, 2); rl(g, 'Bedroom', 372, 194, z, 2); rl(g, 'Bedroom', 348, 194, z, 2); rl(g, 'Bedroom', 320, 194, z, 2);
  rl(g, 'Upper lounge', 415, 236, z, 2); rl(g, 'Cinema', 392, 228, z, 2); rl(g, 'Gym · steam', 367, 230, z, 2); rl(g, 'Kids’ play room', 340, 230, z, 2); rl(g, 'Study', 315, 232, z, 2);
}

// ---------- v30 flour mill front: the strip the lawn gave up (x 220–440 × y 134–151.5) ----------
function flourFront(parent) {
  const f = new THREE.Group(); f.name = 'flourFront'; parent.add(f);
  const X = XM();
  slab(f, [[220.5, 134], [439.4, 134], [439.4, 151.5], ...ARC.slice().reverse()], 0.32, M.concrete);
  box(f, 236, 151.1, 439.4, 151.6, 0.55, M.stone, 0, false);
  slab(f, [[244, 147.6], [439.4, 147.6], [439.4, 151.1], [244, 151.1]], 0.4, M.slab);                  // footpath along the hedge
  [250, 295, 340, 385].forEach(x => box(f, x - .2, 135.4, x + .2, 147.3, 0.05, M.whitePaint, 0.32, false));
  box(f, 250, 147, 385, 147.4, 0.05, M.whitePaint, 0.32, false);
  truck(f, 272, 141.4, -Math.PI / 2, true); truck(f, 317, 141.4, -Math.PI / 2, false);
  // covered motorcycle stand for the flour mill's workers
  [[393, 136], [415.5, 136], [438, 136], [393, 147], [415.5, 147], [438, 147]].forEach(([x, y]) => cyl(f, x, y, 0.25, 8, M.steel, 0.3, 8));
  box(f, 391.5, 135.2, 439.2, 147.8, 0.3, M.roof, 8.3);
  for (let x = 396; x < 437; x += 3) [139, 144].forEach((y, k) => { if ((x + k * 3) % 9 === 0) return; box(f, x - .35, y - 2.5, x + .35, y + 2.5, 1.9, X.bike, 0.6); box(f, x - .45, y - .8, x + .45, y + .9, 0.7, k ? X.bikeRed : X.bike, 2.4); });
  [262, 302, 342, 382, 430].forEach(x => { cyl(f, x, 150, 0.2, 16, M.steel, 0.4, 8); box(f, x - .6, 147.6, x + .6, 150.3, 0.5, M.whitePaint, 16); });
  person(f, 404, 141, 0.32, M.kurta2); person(f, 296, 149.5, 0.4, M.kurta3);
  tag(f, { x1: 220, y1: 134, x2: 440, y2: 151.5 }, FLOUR_FRONT_CARD);
  label(f, 'Flour mill front · lay-by + bike shed', 330, 141, 12, '', 2);
}

// ---------- v44 (Saad): the paddy godown moves into the compound, onto the drying yard (all the drying goes to the floor behind) ----------
// One godown for both Extended and Super Extended Land, ≈116 × 196 ft inside the yard's rounded rectangle, so the one-way loop round it
// (and the paddy store's doors) stay as they are. Doors: four on the west face, staggered with the paddy store's, onto the shared lane;
// one at each end onto the loop; two on the east face onto the apron by the main road. Bags go to the saila by a short belt into the
// paddy store's intake (→ its belt to the saila).
const GD = { x1: 68, y1: 192, x2: 184, y2: 388 };
function frontGodown(parent) {
  paddyGodownFront(parent, { GD, apron: roundRectPts(SITE.dryingYard, YARD_R), eastDoors: [250, 330], card: FRONT_GODOWN_CARD,
    trucks: [[56.5, 325, Math.PI], [189.5, 290, 0]], title: 'Paddy godown · ≈2,800 t (where the drying yard was)' });
}
// v45: the same godown, placed by its box G: Extended + Super Extended (x 68–184) and Ultra Extended Land (no east doors)
// v57: everything inside follows G (Ultra's is smaller, with 24 ft truck lanes round it): doors, stacks, hopper, belt, labels
export function paddyGodownFront(parent, o) {
  const G = o.GD, x0 = G.x1, W = G.x2 - G.x1, L = G.y2 - G.y1, xm = (G.x1 + G.x2) / 2, ed = o.eastDoors || [];
  const wd = o.westDoors || [G.y1 + 33, G.y1 + 83, G.y1 + 133, G.y1 + 179];
  const g = new THREE.Group(); g.name = 'paddyGodownFront'; parent.add(g);
  slab(g, o.apron, 0.3, M.concrete);                                                               // the old yard's concrete is its apron
  gableShed(g, G, { eave: 24, rise: 9, wall: M.cladWhite, roof: M.roofWhite, trim: M.trimRed, cut: true, frames: 20, axis: 'y' });
  wd.forEach(y => shutter(g, G.x1, y, 'W', 14, 16, true, true));
  shutter(g, xm, G.y2, 'N', 14, 16, true, true); shutter(g, xm, G.y1, 'S', 14, 16, true, true);
  ed.forEach(y => shutter(g, G.x2, y, 'E', 14, 16, true, true));
  // bag stacks on pallets: two lines each side of a central forklift aisle, cross aisles in front of the doors
  const stack = (x1, y1, x2, y2, h) => { box(g, x1, y1, x2, y2, 0.5, M.pallet, 0.3); box(g, x1 + .2, y1 + .2, x2 - .2, y2 - .2, h, M.bags, 0.8); n++; vol += (x2 - x1 - .4) * (y2 - y1 - .4) * h; };
  const hs = [13, 14.5, 12, 14, 15, 13, 14.5, 12.5];
  const free = (y1, y2, doors) => doors.every(d => y2 < d - 9 || y1 > d + 9);
  let k = 0, n = 0, vol = 0;
  for (let y = G.y1 + 4; y + 20 <= G.y2 - 2; y += 24) {
    [[2.5, 21.5], [24.5, 43.5]].forEach(([a, b]) => { if (y > G.y1 + 38 && free(y, y + 20, wd)) stack(x0 + a, y, x0 + b, y + 20, hs[k++ % 8]); });
    [[W - 43.5, W - 24.5], [W - 21.5, W - 2.5]].forEach(([a, b]) => { if (free(y, y + 20, ed)) stack(x0 + a, y, x0 + b, y + 20, hs[k++ % 8]); });
  }
  g.userData.stacks = { n, vol: Math.round(vol) };
  // bag-tipping hopper in the south-west corner → enclosed belt up through the west wall, over the lane at ≈18 ft, into the paddy store's intake
  const hx = x0 + 14, hy = G.y1 + 8.5;
  box(g, hx - 6, G.y1 + 4, hx + 6, G.y1 + 13, 3.5, M.steelGreen, 0.3); hopper(g, hx, hy, 3.8, 10, 7, 2, 2, 0.01, M.steelDark);
  strut(g, [hx, hy - .5, 4], [x0 - 1, G.y1 + 2, 18], 2, M.steelGreen); strut(g, [x0 - 1, G.y1 + 2, 18], [44, 184, 18], 2, M.steelGreen); strut(g, [44, 184, 18], [38.5, 177, 12], 1.6, M.steelGreen);
  person(g, xm, G.y1 + 0.55 * L, 0.3); person(g, xm + 3, G.y1 + 0.25 * L, 0.3, M.kurta2); person(g, xm - 3, G.y1 + 0.86 * L, 0.3, M.kurta3);
  (o.trucks || []).forEach(([x, y, a]) => truck(g, x, y, a, true));
  tag(g, G, o.card);
  label(g, o.title || 'Paddy godown', xm, G.y1 + L / 2, 36, 'major', 1);
  label(g, 'Belt into the paddy store’s intake → saila', (x0 + 44) / 2, Math.min(G.y1, 192) - 3, 21, '', 2);
  return g;
}

// ---------- mill front: lawn (north half) + mosque + drivers' rest area (south half) ----------
function frontLawn(parent) {
  const X = XM();
  // north half: lawn
  const f = new THREE.Group(); f.name = 'frontLawn'; parent.add(f);
  const r = { x1: 111.6, y1: 462, x2: 190, y2: 513 };                     // v37: was x2 194.5 (footpath x 190–195)
  slab(f, [[r.x1, r.y1], [r.x2, r.y1], [r.x2, r.y2], [r.x1, r.y2]], 0.36, M.grass, 0.2);
  [[r.x1, r.y1, 150, r.y1 + 1.2], [156, r.y1, r.x2, r.y1 + 1.2], [r.x1, r.y2 - 1.2, 150, r.y2], [156, r.y2 - 1.2, r.x2, r.y2], [r.x1, r.y1, r.x1 + 1.2, r.y2], [r.x2 - 1.2, r.y1, r.x2, 485], [r.x2 - 1.2, 491, r.x2, r.y2]].forEach(([a, b2, c, d]) => box(f, a, b2, c, d, 2.2, M.hedge, 0.5));
  slab(f, [[150, r.y1], [156, r.y1], [156, r.y2], [150, r.y2]], 0.44, M.slab, 0.2);          // walks (from the visitor parking to the mosque, and from the main road)
  slab(f, [[r.x1 + 1.2, 485], [r.x2, 485], [r.x2, 491], [r.x1 + 1.2, 491]], 0.44, M.slab, 0.2);
  cyl(f, 153, 488, 7, 0.5, M.stoneDark, 0.6, 32); cyl(f, 153, 488, 6.2, 0.15, X.pool, 1.05, 32); cyl(f, 153, 488, 1.2, 3.6, M.stone, 0.6, 16);
  [[120, 468, 140, 474], [166, 468, 186, 474], [120, 500, 140, 506], [166, 500, 186, 506]].forEach(([a, b2, c, d]) => box(f, a, b2, c, d, 0.9, M.flowers, 0.5, false));
  [[140, 496], [166, 496], [140, 480], [166, 480]].forEach(([x, y]) => { box(f, x - 2.5, y - .6, x + 2.5, y + .6, 0.3, M.wood, 2); box(f, x - 2.5, y + .4, x + 2.5, y + .6, 1.3, M.wood, 2.3); });
  [[150, 470], [156, 505], [126, 488], [180, 488]].forEach(([x, y]) => { cyl(f, x, y, 0.2, 13, M.steel, 0.5, 8); box(f, x - .6, y - .6, x + .6, y + .6, 0.6, M.whitePaint, 13.4); });
  trees(f, [[118, 468, 0.48, 0], [118, 506, 0.5, 0], [184, 468, 0.46, 0], [184, 506, 0.5, 0], [132, 494, 0.4, 0], [174, 482, 0.4, 0]], 41);
  person(f, 145, 492, 0.6, M.kurta3);
  tag(f, r, FRONT_LAWN_CARD);
  label(f, 'Mill front lawn', 153, 488, 8, 'major', 1);
  // south half: paving, hedges (gaps to the trolley strip on the west and the main road on the east), divider hedge to the lawn
  const s = new THREE.Group(); s.name = 'frontSouth'; parent.add(s);
  slab(s, [[111.6, 411], [190, 411], [190, 461], [111.6, 461]], 0.36, M.slab, 0.2);
  [[111.6, 411, 190, 412.2], [111.6, 412.2, 112.8, 422], [111.6, 436, 112.8, 461], [188.8, 412.2, 190, 427], [188.8, 441, 190, 461], [111.6, 460.8, 150, 462], [156, 460.8, 190, 462]].forEach(([a, b2, c, d]) => box(s, a, b2, c, d, 2.2, M.hedge, 0.5));
  mosque(parent); restArea(parent);
  // v37 (Saad): footpath along the main road past the lawn and the mosque
  footpath(s, { x1: 190, y1: 411, x2: 195, y2: 513 }, ['E'], FOOTPATH_CARD);
}

export function mosque(parent) {
  const X = XM(), m = new THREE.Group(); m.name = 'mosque'; parent.add(m);
  m.position.x = -5.2;                                                                              // v37: moved 5.2 ft west for the footpath (coordinates below are the v30 ones)
  box(m, 152, 415, 193, 453, 0.5, X.marble, 0.5);                                                 // plinth: hall, verandah, courtyard (sahn)
  const z = 1.0;
  box(m, 154, 417, 178, 451, 13, X.mosque, z); box(m, 153.6, 416.6, 178.4, 451.4, 1, X.dome, z + 13); box(m, 153.8, 416.8, 178.2, 451.2, 1.6, X.mosque, z + 14);
  box(m, 151.5, 430.5, 154, 437.5, 11, X.mosque, z);                                             // mihrab on the west (qibla) wall
  const md = new THREE.Mesh(new THREE.SphereGeometry(1.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), X.dome); md.position.copy(P(152.8, 434, z + 11)); m.add(md);
  [158, 163.5, 169, 174.5].forEach(x => { box(m, x - 1.2, 416.7, x + 1.2, 417.1, 6, M.glass, z + 3.5); box(m, x - 1.2, 450.9, x + 1.2, 451.3, 6, M.glass, z + 3.5); });
  [424, 434, 444].forEach(y => box(m, 177.9, y - 2.2, 178.3, y + 2.2, 8.5, M.darkMetal, z));
  // dome on a drum, four small corner domes, finial
  cyl(m, 166, 434, 8.5, 3, X.mosque, z + 15.6, 32);
  const dm = new THREE.Mesh(new THREE.SphereGeometry(8.5, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), X.dome); dm.position.copy(P(166, 434, z + 18.6)); dm.castShadow = true; m.add(dm);
  cyl(m, 166, 434, 0.25, 4, X.gold, z + 26.8, 8);
  [[156, 419], [176, 419], [156, 449], [176, 449]].forEach(([x, y]) => { cyl(m, x, y, 1.3, 3, X.mosque, z + 15.6, 12); const k = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), X.dome); k.position.copy(P(x, y, z + 18.6)); m.add(k); });
  // arched verandah on the east, marble courtyard, gateway from the main road
  box(m, 178, 416, 183.6, 452, 0.8, X.mosque, z + 10); box(m, 183.2, 416, 183.7, 452, 1, X.dome, z + 9.4);
  [417, 425.5, 434, 442.5, 451].forEach(y => cyl(m, 182.8, y, 0.5, 10, X.mosque, z, 10));
  [[194, 427], [194, 441]].forEach(([x, y]) => { box(m, x - .9, y - .9, x + .9, y + .9, 12, X.mosque, 0.5); box(m, x - 1.1, y - 1.1, x + 1.1, y + 1.1, 0.8, X.dome, 12.5); });
  box(m, 193.3, 427, 194.7, 441, 1.4, X.mosque, 11.2);
  // minaret on the corner by the main road
  cyl(m, 190.3, 415.6, 2.2, 30, X.mosque, 0.5, 16); cyl(m, 190.3, 415.6, 3, 0.8, X.dome, 30.5, 16); cyl(m, 190.3, 415.6, 1.6, 8, X.mosque, 31.3, 16);
  const mc = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5, 16), X.dome); mc.position.copy(P(190.3, 415.6, 41.8)); m.add(mc); cyl(m, 190.3, 415.6, 0.15, 2, X.gold, 44.3, 6);
  // wuzu under a canopy (north side), washrooms
  [[156.5, 459], [168, 459], [179.5, 459]].forEach(([x, y]) => cyl(m, x, y, 0.3, 8.5, M.steel, 0.5, 8));
  box(m, 156, 452.5, 180, 459.6, 0.35, X.dome, 9); box(m, 157, 458.2, 179, 459, 4.5, M.tile, 0.5); box(m, 157, 455.2, 179, 456.2, 1.2, M.stoneDark, 0.5);
  for (let x = 158.5; x < 179; x += 2) box(m, x - .1, 457.9, x + .1, 458.2, 0.3, M.steel, 3.2);
  box(m, 183, 454, 193, 460.5, 9, X.mosque, 0.5); box(m, 182.6, 453.6, 193.4, 460.9, 0.5, M.slab, 9.5); cyl(m, 190, 457, 1.6, 3.5, M.darkMetal, 10, 12);
  person(m, 186, 430, z, M.kurta2); person(m, 165, 455.8, 0.5, M.kurta3); person(m, 188.5, 447, z);
  tag(m, { x1: 151, y1: 411, x2: 195.2, y2: 461 }, MOSQUE_CARD);
  label(m, 'Mosque', 166, 434, 32, 'major', 1);
}

export function restArea(parent) {
  const X = XM(), r = new THREE.Group(); r.name = 'restArea'; parent.add(r);
  const z = 0.56;
  // open-sided shed: charpais, benches, ceiling fans, water cooler
  [[117, 421], [130.5, 421], [144, 421], [117, 451], [130.5, 451], [144, 451]].forEach(([x, y]) => cyl(r, x, y, 0.35, 10, M.steel, z, 8));
  box(r, 116, 420, 145, 452, 0.35, X.restRoof, z + 10); box(r, 115.8, 419.8, 145.2, 420.3, 1, X.restRoof, z + 9.4); box(r, 115.8, 451.7, 145.2, 452.2, 1, X.restRoof, z + 9.4);
  [[121, 427], [121, 436], [121, 445], [128, 427], [128, 436], [128, 445]].forEach(([x, y]) => charpai(r, x, y, false, z));
  [[138, 430], [138, 442]].forEach(([x, y]) => { box(r, x - 1, y - 4, x + 1, y + 4, 0.3, M.wood, z + 1.4); box(r, x + .7, y - 4, x + 1, y + 4, 1.4, M.wood, z + 1.7); [-3.5, 3.5].forEach(d => box(r, x - .8, y + d - .2, x + .8, y + d + .2, 1.4, M.wood, z)); });
  [[124.5, 431.5], [124.5, 441], [137, 436]].forEach(([x, y]) => { cyl(r, x, y, 0.1, 1.2, M.steel, z + 8.8, 6); cyl(r, x, y, 1.6, 0.1, M.whitePaint, z + 8.7, 12); });
  box(r, 140, 448, 143.5, 450.5, 4.5, X.cooler, z); box(r, 139.6, 449, 140, 449.6, 0.4, M.steel, z + 3);
  // chai stall: counter, shelf, stove + kettle, its own roof
  box(r, 116, 414, 130, 416.5, 3.3, M.wood, z); box(r, 116, 412.8, 130, 413.4, 6.5, M.wood, z);
  cyl(r, 120, 415.2, 0.8, 1.2, M.steel, z + 3.3, 10); cyl(r, 124, 415.2, 0.6, 1.4, M.darkMetal, z + 3.3, 10);
  [[115, 419], [131, 419]].forEach(([x, y]) => cyl(r, x, y, 0.25, 8.4, M.steel, z, 8)); box(r, 114.5, 412.4, 131.5, 419.6, 0.3, X.restRoof, z + 8.4);
  [[135, 416.5], [142, 416.5]].forEach(([x, y]) => { cyl(r, x, y, 1.3, 0.12, M.whitePaint, z + 2.4, 12); cyl(r, x, y, 0.12, 2.4, M.whitePaint, z, 6); });
  trees(r, [[142, 457, 0.45, 0], [116, 457, 0.4, 0]], 53);
  person(r, 123, 418, z, M.kurta2); person(r, 133, 436, z, M.kurta3); person(r, 138.5, 417.8, z);
  tag(r, { x1: 111.6, y1: 411, x2: 146, y2: 461 }, REST_CARD);
  label(r, 'Rest area · chai · cold water', 130, 436, 14, '', 1);
}

// ---------- cards ----------
const NOTE = 'Planning estimate at Dec 2026 prices (±40 % until quotations).';
const FRONT_GODOWN_CARD = {
  name: 'Paddy godown · ≈2,800 t (where the drying yard was) · Extended + Super Extended Land', status: 'new', size: '116 × 196 ft · 24 ft eaves · clear span', area: '≈22,700 sq ft', round: 44,
  notes: 'v44 (Saad): “move the paddy godown (2000t or 2900t, now it will be just one) to the drying yard area, and move the entire drying function where the drying floor is … this keeps the front of the compound clean”. One godown for both land modes, on the drying yard beside the paddy store, inside the yard’s rounded outline so the one-way loop round it stays: in at the top from the main road, down the lane between the two stores, east along the bottom. A white PEB shed with red trim, ridge north–south. Doors: four roller shutters on the west face onto the lane, set between the paddy store’s doors so two trucks never stand face to face; one at each end onto the loop; two on the east face onto the apron by the main road. Inside: two lines of stacks each side of a forklift aisle, cross aisles at the doors. A bag-tipping hopper in the south-west corner feeds an enclosed belt that climbs through the west wall, crosses the lane at ≈18 ft and drops into the paddy store’s intake, which has the belt to the saila. Paddy dried on the floor behind is bagged there and trucked up the main road to it (≈350–450 ft).',
  storage: {
    capacity: '≈ 2,600–2,900 t of bags',
    rows: [['Capacity', '≈ 2,600–2,900 t of bagged paddy (with the paddy store’s ≈ 900 t, ≈ 3,500–3,800 t on site)'], ['Bags', '≈ 65,000–72,000 × 40 kg bags'], ['Floor use', '≈ 22,700 sq ft · ≈ 0.115–0.128 t per sq ft (wider aisles for the 8 doors)'], ['Compared with before', 'Extended Land had ≈ 2,000 t at the back, Super Extended ≈ 2,900 t']],
  },
  finance: { rows: [['Build cost', 'Rs 5.05–7.4 cr'], ['— ≈22,700 sq ft PEB @ Rs 2,200–3,200 (frame, cladding, plinth, floor over the old yard, 8 shutters)', 'Rs 5.0–7.3 cr'], ['— bag-tipping hopper + belt into the paddy store’s intake', 'Rs 0.04–0.08 cr'], ['Lost', 'the drying yard (≈27,930 sq ft) — its drying moves to the floor behind']], note: NOTE },
};
const HQ_CARD = {
  name: 'Head office + family apartment · Extended Land', status: 'new', size: '126 × 66 ft · G+2 · 14 ft floors', area: '≈24,200 sq ft built (office ≈8,300 · apartment ≈15,900)', round: ROUND,
  notes: 'v30: one building, two uses. Ground floor: the whole head office. 1st + 2nd floors: one two-floor family apartment with its own door, lift and stair. To fit the office on one floor the building is 22 ft longer than in v29, out towards the forecourt; the island with the fountain is shorter (36 ft instead of 60). Ground (offices): glass lobby with reception and a media wall; brand gallery (display room) with the rice and flour brands, packs, sample jars and a scale model of the compound; dealers’ lounge with a coffee bar; prayer room; meeting room (10); boardroom (≈18, video wall); CEO office with a PA room and private washroom; two directors’ offices; accounts + sales + cashier; pantry, washrooms, server + CCTV room. The residents’ lobby (lift + stair) has its own door on the north side, opposite the family’s parking bays, and is locked off from the office. 1st floor (family + guests): foyer, formal drawing room, dining for 12, family lounge, show kitchen with an island and a breakfast table, back kitchen, pantry + laundry, maid’s room, games room (table tennis, pool table, foosball, gaming corner, arcade), parents’ suite and a guest suite. 2nd floor (private): master suite (bedroom with a sitting corner, bath, walk-in wardrobe), three bedrooms with their own baths, kids’ play room, gym + steam room, home cinema (≈12 seats), study, upper lounge; a terrace along the south. Roof: terrace with a BBQ counter, outdoor dining, pergola, jacuzzi, loungers and planters (west), solar (east). The family’s own stair also rises inside the glass lantern over the entrance, from the 1st floor to the roof terrace. 6 bedrooms in all. Cut-away: once = 2nd floor, twice = 1st floor, three times = ground floor.',
  finance: { rows: [['Build cost', 'Rs 17–25 cr'], ['— office (ground) ≈8,300 sq ft @ Rs 6,000–9,000', 'Rs 5.0–7.5 cr'], ['— apartment (1st + 2nd) ≈15,900 sq ft @ Rs 7,000–10,000 (luxury finish, kitchens, games room, gym, cinema)', 'Rs 11.1–15.9 cr'], ['— lift, building management, access control, CCTV, AV + video rooms', 'Rs 0.7–1.2 cr'], ['— roof terrace + jacuzzi, roof solar ≈60 kWp', 'Rs 0.3–0.5 cr'], ['Smaller option', '2nd floor over the east half only (≈3,800 sq ft less): ≈ Rs 2.7–3.8 cr less'], ['Replaces', 'the v13 head office + owners’ flats (Rs 5.8–7.7 cr), not built']], note: NOTE + ' Guess: one apartment of ≈15,900 sq ft — large for 6 bedrooms, so the spare space went to the games room, gym, cinema, kids’ room and study.' },
};
const CAMPUS_CARD = {
  name: 'Head office grounds · Extended Land', status: 'new', size: '220 × 129 ft (the east block, less the flour mill front)', area: '≈28,400 sq ft', round: ROUND,
  notes: 'The east block cleared for the head office. Entrance from the main road through two gated openings either side of a stone sign wall into a drop-off loop round an island with a fountain and three flagpoles (v30: the island is 36 ft long, was 60, so the building could grow west); the drop-off runs under the porte-cochère at the glass lantern. Executive + VIP parking: 21 bays along the north wall under a parking shed (v33: a white steel canopy cantilevered from posts along the wall, dark metal roof, LED strip; it could carry ≈60 kWp of solar later), the six nearest the entrance marked VIP with EV chargers, the family’s bays at the east end by the apartment’s own door. South of the building: a reflecting pool and timber deck, then the lawn — v30: half as deep as in v29, with a walk, benches and a tree line along the hedge; the strip it gave up is now the flour mill’s front. West of the forecourt: a pergola with seating and flower beds; the corner with the main road is rounded for trucks. Service yard on the east (standby generator, chillers). Gone from here (Extended Land only): the farms move to the smart farms behind the mill, the hens to the solar farm, the farmer and his animals to the farm block behind, the QC lab and flour trucks to the block behind the flour mill, the silo strip to the wheat silos there, and the existing solar shed is taken down and put up again behind the flour mill, over the QC lab (v32).',
  finance: { rows: [['Build cost', 'Rs 1.05–1.9 cr (grounds only; building on its own card)'], ['— forecourt, drive + parking ≈13,500 sq ft paving', 'Rs 0.4–0.7 cr'], ['— parking shed over 21 bays ≈3,900 sq ft (v33)', 'Rs 0.3–0.55 cr'], ['— lawn, pool, deck, pergola, trees, lighting', 'Rs 0.25–0.45 cr'], ['— clearing the block (solar shed taken down, panels re-used)', 'Rs 0.1–0.2 cr']], note: NOTE },
};
const FLOUR_FRONT_CARD = {
  name: 'Flour mill front (lay-by + bike shed) · Extended Land', status: 'new', size: '220 × 17.5 ft (north side of the branch road)', area: '≈3,800 sq ft', round: ROUND,
  notes: 'v30: the head office lawn is half as deep, and the strip it gave up goes to the flour mill’s front. From the mill’s north wall to the new hedge there is now ≈52 ft (north apron 11 ft + branch road 24 ft + this strip 17.5 ft), so a truck can reverse square onto the north doors (needs ≈45 ft) instead of only side-loading, and three 45 ft lay-by bays let trucks wait to load without blocking the road. The corner with the main road is rounded so trucks swing in more easily. At the east end: a covered motorcycle stand (≈25–30 bikes) for the flour mill’s workers. A footpath and street lights along the hedge.',
  finance: { rows: [['Build cost', 'Rs 0.15–0.3 cr'], ['— heavy concrete ≈3,800 sq ft @ Rs 300–550', 'Rs 0.11–0.2 cr'], ['— motorcycle shed ≈600 sq ft', 'Rs 0.03–0.06 cr'], ['— kerb, footpath, markings, street lights', 'Rs 0.01–0.04 cr']], note: NOTE },
};
const FRONT_LAWN_CARD = {
  name: 'Mill front lawn · Extended Land', status: 'new', size: '78.4 × 51 ft', area: '≈4,000 sq ft', round: 37,
  notes: 'v37 (Saad): a 5 ft footpath now runs along the main road past the lawn and the mosque; the lawn is 5 ft narrower (its east hedge at x 190). With the land behind bought, the block between the pump plot and the main road no longer needs stores A + B (the 100 × 240 ft paddy godown behind the mill holds ≈2,900 t) or the staff flats (they move behind the flour mill). v30: half of it stays a lawn — the north half, facing the visitor parking and the shop row — and the south half is a mosque and a drivers’ rest area. The lawn: hedged, a walk from the visitor parking (on through to the mosque) and one from the main road meeting at a fountain, flower beds, benches, lamps and shade trees. Applies to the original layout and to variations 4–6 in place.',
  finance: { rows: [['Build cost', 'Rs 0.07–0.14 cr'], ['— grass, hedges, walks, fountain, benches, lights, trees', 'Rs 0.07–0.14 cr'], ['Not built here', 'stores A + B (Rs 0.9–1.2 cr); the staff flats move behind the flour mill']], note: NOTE },
};
const MOSQUE_CARD = {
  name: 'Mosque (mill front) · Extended Land', status: 'new', size: '24 × 34 ft hall + verandah + courtyard', area: '≈1,000 sq ft covered · courtyard ≈380 sq ft', round: 37,
  notes: 'v37 (Saad): moved 5 ft west so a footpath can run along the main road; the gateway now opens onto the footpath. v30: on the south half of the mill front lawn, by the main road. Prayer hall with the mihrab on the west (qibla) wall, a green dome and four small corner domes, an arched verandah and a marble courtyard (sahn) on the east, a ≈44 ft minaret on the corner by the main road, a gateway from the main road. Wuzu for ≈12 under a canopy on the north side, washrooms with a roof tank. Holds ≈100 in the hall and ≈60 more in the verandah and courtyard for Jummah. For mill workers, drivers, visitors and shop customers; the staff flats behind the flour mill keep their own mosque room.',
  finance: { rows: [['Build cost', 'Rs 0.6–1.0 cr'], ['— hall + verandah + dome ≈1,000 sq ft @ Rs 4,500–7,000', 'Rs 0.45–0.7 cr'], ['— minaret', 'Rs 0.06–0.12 cr'], ['— wuzu, washrooms, courtyard, gateway', 'Rs 0.08–0.18 cr']], note: NOTE },
};
const REST_CARD = {
  name: 'Drivers’ rest area (mill front) · Extended Land', status: 'new', size: '36 × 50 ft', area: '≈1,800 sq ft (shed ≈930)', round: ROUND,
  notes: 'v30: next to the mosque and the trolley strip, for tractor-trolley and truck drivers waiting to unload or weigh, and for visitors. An open-sided shed with six charpais, benches and ceiling fans, a chai stall, a filtered cold-water cooler and shade trees; the mosque’s wuzu and washrooms are next door. A gap in the hedge opens straight onto the trolley strip.',
  finance: { rows: [['Build cost', 'Rs 0.15–0.27 cr'], ['— shed ≈930 sq ft, steel + sheet roof, fans, lights', 'Rs 0.1–0.17 cr'], ['— chai stall, water cooler + filter, charpais, benches', 'Rs 0.03–0.06 cr'], ['— paving, trees', 'Rs 0.02–0.04 cr']], note: NOTE },
};
