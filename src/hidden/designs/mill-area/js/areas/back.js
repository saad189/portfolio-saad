// v28 — the land behind the mill (proposed purchase): the fields south of the compound's south wall, the same width as the
// compound (x 0–440) and ≈608 ft deep, measured on Saad's Google Maps screenshot (50 m scale bar, solar shed checks out at 138 ft).
// The mill's main road runs on to the far end; two existing village streets end at the east edge and become a back gate and a
// residents' / farms' gate. Five blocks: back gate + weighbridge 2 · rice side (paddy godown, drying floor, belt to the saila) ·
// flour side (wheat silos, truck bays, wall, then 6 houses on the second street + a guard post at its gate; v48: a corner garden by the roundabout) · solar farm · smart farms.
// Everything new carries userData.back (menu toggle "Land behind"); today's trees on the land carry userData.backOff (context.js).
// v40 (Saad): three land modes. "Super Extended Land" = all of the above (≈6.1 acres, x 0–440 × y 0..−608). "Extended Land" = the land
// cut at Saad's red line (y −394): no solar farm, a shorter godown (≈2,000 t), the smart farm on the rice side, a roundabout (chowk)
// where the main road meets the second street, a green belt south of that street. Flags: userData.superOnly (Super Extended only),
// userData.extOnly (Extended only); the rest of userData.back shows in both. context.js: today's trees south of the cut carry superOff.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, P, box, slab, slabR, segBox, cyl, boom, label, tag, trees, truck, car, person, tractor, strut, plants, crop, fruits, pick, basin, trough, solarArray, place, decal,
  waterTank, rng, shutter, railRect, elevator, mergeByMaterial, floorsBlock, acUnit, desk, bed, footpath, FOOTPATH_CARD } from '../lib.js';
import { staffFlats } from './front.js';

export const BACK = {
  land: { x1: 0, y1: -608, x2: 440, y2: 0 },
  road: { x1: 195, y1: -608, x2: 220, y2: 0 },               // main road carried on (24 ft + 0.5 ft green each side)
  linkA: { x1: 220, y1: -68, x2: 440, y2: -44 },              // to the existing street that ends at the east edge (centre y ≈ −56)
  linkC: { x1: 220, y1: -358, x2: 440, y2: -334 },            // to the second existing street (centre y ≈ −346)
  gateStrip: { x1: 220, y1: -44, x2: 440, y2: 0 },            // block 1
  rice: { x1: 0, y1: -290, x2: 195, y2: 0 },                  // block 2
  godown: { x1: 8, y1: -265, x2: 108, y2: -25 },
  dryFloor: { x1: 8, y1: -265, x2: 193, y2: -25 },                // v44 (Saad): all the drying here — the old godown + drying floor (godown moved into the compound)
  flourYard: { x1: 220, y1: -230, x2: 440, y2: -68 },         // block 3 (v29: bays moved north, staff flats behind them)
  bays: { x1: 226, y1: -228, x2: 406, y2: -188 },
  qcLab: { x1: 313, y1: -38, x2: 361, y2: -14 },             // v32: under the solar shed in the gate strip (was x 352–398 × y −100..−76)
  solarShed: { x1: 222, y1: -42.5, x2: 362, y2: -2.5 },       // v32: the east block's solar shed, re-erected over the old trolley lane
  trolleys: { x1: 228, y1: -100, x2: 388, y2: -70 },
  roadEndS: -568,                                                   // v45: Super Extended — the main road ends at the packhouse apron (the v35 turning circle is gone)          // v32: trolley waiting lane, south side of link A in front of the silos
  flats: { x1: 220, y1: -276.5, x2: 440, y2: -231 },
  houses: { x1: 220, y1: -329, x2: 412.5, y2: -277 },                // v37: plots start 5 ft back (footpath y −334..−329)
  guard: { x1: 412.5, y1: -329, x2: 440, y2: -277 },                                 // v36: the 8th house plot → guard post
  housesExt: { x1: 247.5, y1: -329, x2: 412.5, y2: -277 },          // v44 (Saad): Extended Land — the house by the roundabout taken out (6 houses)
  corner: { x1: 220, y1: -329, x2: 247.5, y2: -277 },               // v44: its plot → corner garden (Extended Land)
  flatsDX: 20,                                                       // v42: staff flats 20 ft further east in Extended Land
  solar: { x1: 0, y1: -608, x2: 195, y2: -290 },              // block 4
  farms: { x1: 220, y1: -608, x2: 440, y2: -358 },            // block 5 (was the staff colony in the 4 Dec sketch)
  // v40: Extended Land (cut at the red line)
  cut: -394,
  landExt: { x1: 0, y1: -394, x2: 440, y2: 0 },
  godownExt: { x1: 8, y1: -190, x2: 108, y2: -25 },            // ≈2,000 t (165 ft; Super Extended keeps 240 ft ≈2,900 t)
  round: { x: 207.5, y: -358, R: 32, island: 10, apron: 14 },   // roundabout (chowk): main road × second street (v45: all three extended lands)
  farmW: { x1: 0, y1: -394, x2: 195, y2: -214 },               // smart farm on the rice side (v41: behind a hedge south of the godown's truck lane)
  dryFloorExt: { x1: 8, y1: -190, x2: 193, y2: -25 },          // v41: 165 ft long; v44: the old godown's strip too (185 ft wide)
  laneExt: { x1: 0.6, y1: -214, x2: 195, y2: -190 },           // v41: 24 ft truck lane across the godown's south end, off the main road
  belt: { x1: 241, y1: -394, x2: 440, y2: -363 },              // green belt south of the second street
};
const ROUND = 28;
const NOTE = 'Planning estimate at Dec 2026 prices (±40 % until quotations). Land not included (see the card for the whole land).';

let _bm = null;
export function BM() {
  if (_bm) return _bm;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const sign = (l1, l2, bg, fg, w = 1024, h = 160) => std({ map: tex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 56px sans-serif'; x.fillText(l1, w / 2, l2 ? h * 0.36 : h / 2, w - 50); if (l2) { x.font = 'bold 36px sans-serif'; x.fillText(l2, w / 2, h * 0.77, w - 50); } }) });
  _bm = {
    backSign: sign('MASHALLAH RICE MILL  ·  AL-SADIQ FLOUR MILLS', 'BACK GATE  ·  TROLLEYS  ·  WHEAT  ·  STAFF', '#1f4f7a', '#ffffff'),
    farmSign: sign('STAFF HOUSES  ·  SMART FARMS', '', '#2f6b45', '#ffffff', 1024, 110),
    packSign: sign('SMART FARMS  ·  PACKHOUSE', '', '#2f6b45', '#ffffff', 1024, 110),
    fence: new THREE.MeshStandardMaterial({ color: 0x8f989e, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 }),
    pad: std({ color: 0xb48a4f, roughness: 0.95 }),
    fan: std({ color: 0x24282c, metalness: 0.4 }),
    screen: std({ color: 0x0b2a1c, emissive: 0x2bd47a, emissiveIntensity: 0.5 }),
    film: new THREE.MeshStandardMaterial({ color: 0xf4f6f4, transparent: true, opacity: 0.42, roughness: 0.35, side: THREE.DoubleSide, depthWrite: false }),
    jet: new THREE.MeshStandardMaterial({ color: 0xd6eefa, transparent: true, opacity: 0.7, roughness: 0.2 }),   // v40: roundabout fountain
  };
  return _bm;
}

// One material for all plain paints (no picture, solid): each gets a cell of a small colour table (with its metalness and roughness) and the mesh
// points at that cell, so steel, trims, bedding, white paint … merge into one draw per building. Call it before mergeByMaterial.
const PAINTS = { n: 0, cell: new Map(), mat: null };
export function onePaint(group) {
  const K = 16, D = PAINTS, data = () => { const t = new THREE.DataTexture(new Uint8Array(K * K * 4).fill(255), K, K); t.needsUpdate = true; return t; };
  if (!D.mat) { D.mat = new THREE.MeshStandardMaterial({ map: data(), metalnessMap: data(), metalness: 1, roughness: 1 }); D.mat.map.colorSpace = THREE.SRGBColorSpace; D.mat.roughnessMap = D.mat.metalnessMap; }
  group.traverse(o => {
    const m = o.material; if (!o.isMesh || o.isInstancedMesh || !m.isMeshStandardMaterial || m.map || m.normalMap || m.transparent || m.side || m === M.hedge || m === M.flowers || m.emissive.getHex()) return;
    if (!D.cell.has(m)) {
      if (D.n === K * K) return; const i = D.n++, c = m.color.getHex(), t = [c >> 16, c >> 8 & 255, c & 255]; D.cell.set(m, i);
      t.forEach((v, k) => { D.mat.map.image.data[i * 4 + k] = v; }); D.mat.roughnessMap.image.data.set([255, m.roughness * 255, m.metalness * 255], i * 4); D.mat.map.needsUpdate = D.mat.roughnessMap.needsUpdate = true;
    }
    const i = D.cell.get(m), g = o.geometry = o.geometry.clone(), n = g.attributes.position.count, uv = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { uv[k * 2] = (i % K + 0.5) / K; uv[k * 2 + 1] = (Math.floor(i / K) + 0.5) / K; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.material = D.mat;
  });
}
// the see-through panes of one thing (film, fence) as one mesh; they are kept out of mergeByMaterial
function weld(g, mat) {
  const list = g.children.filter(o => o.isMesh && o.material === mat); if (list.length < 2) return;
  const m = new THREE.Mesh(mergeGeometries(list.map(o => { o.updateMatrix(); return (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); })), mat);
  m.renderOrder = list[0].renderOrder; m.userData.keep = true; list.forEach(o => g.remove(o)); g.add(m);
}
const face = (x, y, tx, ty) => Math.atan2(x - tx, ty - y);                                  // heading at (x, y) to look at (tx, ty)
// two people talking, a at (x, y), b at (x2, y2)
function chat(g, x, y, x2, y2, z, o = {}) {
  person(g, x, y, z, M.kurta, false, { variant: 'talking', heading: face(x, y, x2, y2), seed: 1, ...o }); person(g, x2, y2, z, M.kurta, false, { variant: 'standing', heading: face(x2, y2, x, y), seed: 2, ...o });
}
const roses = (g, list, z, scale = 1) => list.forEach(([x, y], i) => place(g, 'shrub', x, y, z, { variant: 'roses', heading: i * 2.4, scale: scale * (0.9 + (i % 3) * 0.1) }));

// 9 ft brick wall with plaster coping and pilasters every ~20 ft (same as the compound wall)
export function wall(parent, a, b, h = 9) {
  segBox(parent, a, b, 1.1, h, M.brick); segBox(parent, a, b, 1.5, 0.6, M.plaster, h);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.floor(L / 20));
  for (let i = 1; i < k; i++) { const t = i / k, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; box(parent, x - 0.9, y - 0.9, x + 0.9, y + 0.9, h + 0.8, M.brick); }
}
export function lamp(parent, x, y, face = 'E', h = 22) { place(parent, 'lamp', x, y, 0, { height: h + 0.4, heading: { E: -Math.PI / 2, W: Math.PI / 2, N: 0, S: Math.PI }[face] }); }
// v32: motorised sliding gate — one leaf on a ground track, shown open, parked behind the wall beside the opening (nothing swings
// into the road). axis 'x': the wall runs along x at y = c; 'y': along y at x = c. s1–s2 = clear opening between the pillar faces;
// off = signed offset of the track from the wall line; park = −1 / +1 = the side the leaf parks on.
export function slidingGate(parent, axis, c, s1, s2, off, park, h = 8) {
  const g = new THREE.Group(); g.name = 'slidingGate'; parent.add(g);
  const L = s2 - s1 + 1.5, a = park < 0 ? s1 - L + 0.6 : s2 - 0.6, b = a + L, t = c + off, sd = Math.sign(off) || 1;
  const B = (u1, u2, v1, v2, hh, m, z) => axis === 'x' ? box(g, u1, Math.min(v1, v2), u2, Math.max(v1, v2), hh, m, z) : box(g, Math.min(v1, v2), u1, Math.max(v1, v2), u2, hh, m, z);
  B(Math.min(a, s1) - 0.5, Math.max(b, s2) + 0.5, t - 0.15, t + 0.15, 0.12, M.steelDark, 0.2);                  // ground track
  B(a, b, t - 0.2, t + 0.2, 0.4, M.steelGreen, 0.9); B(a, b, t - 0.2, t + 0.2, 0.4, M.steelGreen, h + 0.5); B(a, b, t - 0.12, t + 0.12, 0.25, M.steelGreen, 0.9 + h * 0.45);
  B(a, a + 0.4, t - 0.2, t + 0.2, h, M.steelGreen, 0.9); B(b - 0.4, b, t - 0.2, t + 0.2, h, M.steelGreen, 0.9);
  for (let u = a + 1; u < b - 0.5; u += 0.8) B(u - 0.06, u + 0.06, t - 0.06, t + 0.06, h - 0.2, M.steelGreen, 1.1);   // pickets
  [a + 2, b - 2].forEach(u => B(u - 0.6, u + 0.6, t - 0.22, t + 0.22, 0.75, M.steelDark, 0.15));                       // rollers
  const gp = park < 0 ? s1 - 1.6 : s2 + 1.6;                                                                       // guide posts + roller cap
  [-1, 1].forEach(k => B(gp - 0.2, gp + 0.2, t + k * 0.45, t + k * 0.85, h + 1.4, M.steelDark, 0));
  B(gp - 0.4, gp + 0.4, t - 0.85, t + 0.85, 0.3, M.steelDark, h + 1.1);
  B(gp + (park < 0 ? -2.6 : 1.1), gp + (park < 0 ? -1.1 : 2.6), t + sd * 0.6, t + sd * 1.8, 2.2, M.cabin, 0.2);      // motor
  const cp = park < 0 ? s2 - 0.2 : s1 + 0.2; B(cp - 0.3, cp + 0.3, t - 0.5, t + 0.5, h + 0.6, M.steelDark, 0);        // catch post
  return g;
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
  const on = new THREE.Group(); on.name = 'backLandNew'; on.userData.back = true; on.userData.ultraOff = true; g.add(on);
  // v43: the parts Ultra Extended Land keeps as they are (smart farms south of the second street, the houses + farms gate)
  const onK = new THREE.Group(); onK.name = 'backLandKept'; onK.userData.back = true; g.add(onK);
  const ctx = new THREE.Group(); ctx.name = 'backContext'; g.add(ctx);              // existing streets + houses east of the land (there today)
  existingSurroundings(ctx);

  // ground + whole-land card
  const ground = new THREE.Group(); ground.userData.superOnly = true; on.add(ground);
  slabR(ground, BACK.land, 0.1, M.soil, -0.1);
  tag(ground, BACK.land, LAND_CARD);
  const groundX = new THREE.Group(); groundX.userData.extOnly = true; on.add(groundX);             // v40: Extended Land stops at the red line
  slabR(groundX, BACK.landExt, 0.1, M.soil, -0.1);
  tag(groundX, BACK.landExt, LAND_EXT_CARD);

  // perimeter wall with the two gates on the existing streets; opening in the compound's south wall
  const walls = new THREE.Group(); walls.name = 'backWalls'; on.add(walls);
  const C = BACK.cut;
  wall(walls, [0, -0.6], [0, C]); wall(walls, [440, C], [440, -358]); wall(walls, [440, -334], [440, -68]); wall(walls, [440, -44], [440, -0.6]);
  const wS = new THREE.Group(); wS.userData.superOnly = true; walls.add(wS);
  wall(wS, [0, C], [0, -608]); wall(wS, [0, -608], [440, -608]); wall(wS, [440, -608], [440, C]);
  const wE = new THREE.Group(); wE.userData.extOnly = true; walls.add(wE);
  wall(wE, [0, C], [440, C]);                                                                       // v40: south wall on the red line
  southOpening(walls);
  roadsAndLinks(on);
  backGate(on);
  riceBlock(on);
  flourBlock(on);
  housesRow(on);
  guardPost(on);
  farmsGate(onK);
  solarFarm(on);
  smartFarms(onK);
  smartFarmWest(on);
  greenBelt(on);
  onePaint(on); onePaint(onK); mergeByMaterial(on); mergeByMaterial(onK);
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
    place(ctx, 'house', (x1 + x2) / 2, (y1 + y2) / 2, 0, { variant: h > 15 ? 'two storey' : 'one storey', heading: Math.PI, scale: Math.min(0.95, (x2 - x1 + 2) / 38.5), tint: [0xffffff, 0xf4e8d6, 0xe8eee8][i % 3] });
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
  // v33 (Saad): the wall on the rice side (x 0–195) comes down too (context.js, backOff), so there is nothing to gate here: only the
  // pillar at x 220 stays, ending the wall behind the flour mill
  box(og, 220 - 1.4, -1.4, 220 + 1.4, 1.4, 13, M.brick); box(og, 220 - 1.7, -1.7, 220 + 1.7, 1.7, 0.8, M.plaster, 13);
  tag(og, null, { name: 'South wall opened (rice side + main road) · Extended Land', status: 'new', size: '≈220 ft of wall taken down (x 0–220)', round: 33,
    notes: 'v28 opened the compound’s south wall where the main road meets it, so the main road carries straight on into the land behind. v33 (Saad): the wall between the rice mill and the paddy godown + drying floor comes down too, from the west corner to the main road, so the rice mill’s back lane and the godown’s north lane become one wide yard between the rice mill hall and the godown, and paddy moves straight across. The wall behind the flour mill (x 220–440) stays and ends in a pillar at the main road; the land behind has its own wall on its west, south and east sides, so the whole site stays closed. The old weighbridge at the end of the main road is removed (it would block the road), so weighbridge 2 at the back gate does all the weighing. Traffic: loads from the back gate are weighed on the way in and come north into the one-way back lane behind the rice mill hall as before; trucks and trolleys from the front gate drive down the main road, east along the link, round through the flour yard and back west over weighbridge 2.',
    finance: { rows: [['Build cost', 'Rs 0.08–0.15 cr'], ['— take down ≈220 ft of wall, make good the ends, pave the strip', 'Rs 0.05–0.1 cr'], ['— fill the old weighbridge pit and pave the road over it', 'Rs 0.03–0.05 cr']], note: NOTE } });
}

// ---------- roads ----------
function roadsAndLinks(on) {
  const rg = new THREE.Group(); rg.name = 'backRoads'; on.add(rg);
  const RT = BACK.round, yTop = RT.y + RT.R, yBot = RT.y - RT.R;                                    // v40: the main road runs into the roundabout
  road(rg, { x1: 195, y1: yTop - 4, x2: 220, y2: 0 }, true);
  // v45 (Saad): Super Extended Land has the roundabout where Extended Land has it; the main road carries on south of it to the
  // solar farm's gate and the packhouse, and ends at the packhouse apron (made longer as a turning bay; the v35 turning circle is gone)
  const rS = new THREE.Group(); rS.userData.superOnly = true; rg.add(rS);
  road(rS, { x1: 195, y1: BACK.roadEndS, x2: 220, y2: yBot + 4 }, true);
  slab(rS, [[220, -568], [246, -568], [246, -556], [220, -556]], 0.28, M.concrete);                 // packhouse apron carried to the main road
  slab(rS, [[190, -607.4], [220, -607.4], [220, -568], [190, -568]], 0.2, M.grass);                   // where the turning circle was
  road(rg, BACK.linkA, false); road(rg, BACK.linkC, false);
  for (let y = -40; y > -600; y -= 80) { if (y > yTop) lamp(rg, 194.2, y, 'E'); else if (y < yBot - 6 && y > BACK.roadEndS) lamp(rS, 194.2, y, 'E'); }
  [300, 400].forEach(x => { lamp(rg, x, -43.4, 'S'); lamp(rg, x, -333.4, 'S'); });
  const ag = new THREE.ShapeGeometry(new THREE.Shape([[-1.2, -4], [1.2, -4], [1.2, 0], [3, 0], [0, 4.5], [-3, 0], [-1.2, 0]].map(([a, b]) => new THREE.Vector2(a, b)))); ag.rotateX(-Math.PI / 2);
  [[330, -62, 'W'], [250, -62, 'W'], [290, -50, 'E'], [213.5, -20, 'N'], [201.5, -20, 'S'], [186, 8, 'W']].forEach(([x, y, d]) => { const a = new THREE.Mesh(ag, M.whitePaint); a.position.copy(P(x, y, 0.28)); a.rotation.y = { N: 0, W: Math.PI / 2, S: Math.PI, E: -Math.PI / 2 }[d]; rg.add(a); });
  roundabout(rg);
  [[201.5, -34], [213.6, -52], [201.7, -150], [213.4, -238]].forEach(([x, y]) => decal(rg, x, y, 8, 44, 'tracks', 0, 0.25)); [[262, -50.4], [334, -340.5]].forEach(([x, y]) => decal(rg, x, y, 8, 44, 'tracks', Math.PI / 2, 0.25));
  decal(rg, 213.4, -84, 12, 8, 'paddy', 0.3, 0.25); decal(rg, 199.5, -29, 14, 9, 'paddy', 1.2, 0.25);     // spilt where trolleys turn
  // v37 (Saad): footpaths on both sides of the second street (houses side to the guard post + gate, farms side to the gate);
  // v40: they start where the roundabout ends
  footpath(rg, { x1: 232, y1: -334, x2: 438.5, y2: -329 }, ['S'], FOOTPATH_CARD);
  footpath(rg, { x1: 242, y1: -363, x2: 436.6, y2: -358 }, ['N'], FOOTPATH_CARD);
  label(rg, 'Main road carried on · 24 ft', 207.5, -200, 1, 'road', 2);
  label(rg, 'Link to the existing street', 300, -56, 1, 'road', 2);
  label(rg, 'Second street (houses + farms)', 300, -346, 1, 'road', 2);
  tag(rg, null, { name: 'Roads + walls on the land behind (v28)', status: 'infra', size: 'Main road 24 ft × ≈570 ft (Super Extended, through the roundabout to the packhouse) or ≈330 ft to the roundabout (Extended) · 2 links 24 ft × 220 ft', round: 40,
    notes: 'v40: in Extended Land (cut at the red line) the main road ends in the roundabout where it meets the second street, and the land’s south wall stands on the red line (y −394); perimeter wall ≈1,180 ft instead of ≈1,610, roads ≈21,900 sq ft instead of ≈25,800 → ≈ Rs 1.7–3.0 cr. The figures below are for Super Extended Land. v37: 5 ft footpaths on both sides of the second street and along the solar farm’s side of the main road (see the footpath card). The mill’s main road (x 195–220) runs straight on from the south wall to the far end of the land. Its line falls almost on an old field edge, so little crop land is lost. Two links run east from it to the two village streets that already end at the east edge: the first (≈56 ft behind the wall) is the back gate, the second (≈346 ft behind) is the gate for the houses and the smart farms. A 9 ft brick wall with pilasters closes the west, south and east sides (≈1,610 ft), plus a 220 ft wall behind the flour truck bays. Street lights every 80 ft. Concrete roads like the rest of the compound.',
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
  [[[440, -66.2], [468, -66.2], [474, -62], [440, -62]], [[440, -50], [474, -50], [464, -45.8], [440, -45.8]]].forEach(p => slab(bg, p, 0.15, M.gravel, -0.05));   // the street is as wide as the gate in front of it: trucks turn there
  slidingGate(bg, 'y', 440, -66.2, -45.8, -2.6, 1);                                                             // v32: sliding gate, parks inside along the wall towards the guard room
  box(bg, 424, -40, 436, -30, 9, M.house); box(bg, 423.6, -40.4, 436.4, -29.6, 0.6, M.slab, 9); box(bg, 430, -40.2, 434, -40, 4, M.glass, 3.5);
  box(bg, 435.5, -67.5, 436.8, -66.2, 4, M.yellow); boom(bg, -66, -55.6, 436.05, 4, true);
  // weighbridge 2: 80 t pit-type platform in the inbound (south) lane, cabin on the flour-yard side
  place(bg, 'weighbridge', 390, -62, -0.7, { variant: 'cabin to the right' });                                                         // sunk: its deck is 1.1 ft high, this one is a pit type
  truck(bg, 390, -62, Math.PI / 2, true, { z: 0.39, idle: 'riceE' });
  // v32: trolley waiting lane moved to the south side of the link, in front of the silos (10 bays, nose-out onto the link)
  const TL = BACK.trolleys;
  for (let i = 0; i <= 10; i++) { const x = TL.x1 + i * 16; box(bg, x - .2, TL.y1, x + .2, TL.y2, 0.05, M.whitePaint, 0.25, false); }
  [0, 1, 2, 4, 5, 7, 8, 9].forEach(i => tractor(bg, TL.x1 + 8 + i * 16, -76.5, 0, true, 0, { z: 0.22 }));
  chat(bg, 282.6, -74, 285.4, -75, 0.22); chat(bg, 333.4, -79, 331, -77, 0.22);                              // farmers waiting their turn, in the two empty bays
  [[284, -86], [332, -90], [316, -73]].forEach(([x, y], i) => decal(bg, x, y, 5, 5, 'oil', i, 0.22)); decal(bg, 300, -93, 12, 7, 'paddy', 0.4, 0.22);
  decal(bg, 428, -61, 8, 24, 'tracks', Math.PI / 2, 0.25); decal(bg, 345, -61.5, 8, 30, 'tracks', Math.PI / 2, 0.25); decal(bg, 353, -55, 14, 10, 'dust', 0, 0.25);
  // v32: the east block's solar shed re-erected over the old trolley lane, the QC lab under it
  solarShedQc(bg);
  // drivers' shed (charpais, tea), washrooms
  [[368, -20], [383, -20], [398, -20], [368, -4], [383, -4], [398, -4]].forEach(([x, y]) => box(bg, x - .3, y - .3, x + .3, y + .3, 10, M.steel));
  const rf = box(bg, 366, -22, 400, -2, 0.4, M.roof, 10.3); rf.rotation.x = -0.04;
  [[372, -12], [380, -12], [389, -12]].forEach(([x, y], i) => place(bg, 'charpai', x, y, 0.22, { variant: i === 1 ? 'with bedding' : 'plain', heading: Math.PI / 2 }));
  box(bg, 394, -18, 399, -8, 3.2, M.wood); cyl(bg, 396.5, -10, 0.8, 1.2, M.steel, 3.2, 10);
  box(bg, 368, -40, 382, -28, 9, M.brick); box(bg, 367.6, -40.4, 382.4, -27.6, 0.5, M.slab, 9);
  // two drivers sit facing each other, the tea man stands behind his counter, the guard watches the street
  person(bg, 372.8, -13, 0.22, M.kurta, false, { variant: 'sitting', heading: -Math.PI / 2, near: true, seed: 2 }); person(bg, 379.2, -11, 0.22, M.kurta, false, { variant: 'sitting', heading: Math.PI / 2, near: true, seed: 3 });
  person(bg, 396.5, -6, 0.22, M.kurta, false, { variant: 'standing', heading: Math.PI, near: true, seed: 1 });
  person(bg, 431, -46.5, 0.25, M.kurta, false, { model: 'guard', variant: 'standing', heading: -Math.PI / 2, idle: 'gateE' });
  label(bg, 'Back gate', 440, -56, 22, 'major', 1);
  label(bg, 'Weighbridge 2', 390, -62, 14, '', 2);
  label(bg, 'Trolley waiting lane · 10', 308, -86, 12, '', 2);
  tag(bg, { x1: 220, y1: -68, x2: 442, y2: 0 }, { name: 'Back gate + weighbridge 2 (v28)', status: 'new', size: 'Gate 24 ft on the existing street · strip 220 × 44 ft', area: 'Gate strip ≈9,700 sq ft + trolley lane ≈4,800 sq ft', round: 32,
    notes: 'The back gate stands where the existing village street ends at the east edge of the land, ≈56 ft behind the south wall. Farmers’ tractor-trolleys and wheat trucks come in from the village side and Jokalian Road instead of queuing on the Sargodha–Gujrat Road. Weighbridge 2: the compound’s only weighbridge once the land is built (the old one at the end of the main road would block the road, so its scale moves here). Pit-type, in the westbound lane just inside the gate, with its cabin on the flour-yard side. Loads from the back are weighed on the way in, then go west along the link and north through the opening in the south wall into the one-way loop, or straight to the paddy godown or the wheat intake. Loads from the front gate come down the main road, east along the link’s other lane, turn round through the flour yard and cross the scale westbound. v32: the gate is a motorised sliding gate (one leaf on a ground track that parks inside along the wall towards the guard room), so nothing swings into the lane. Trolley waiting lane (v32): 10 bays on the south side of the link, in front of the silos, tractor-trolleys parked nose-out onto the link; the strip along the south wall where they used to wait now has the solar shed (moved from the east block) with the QC lab under it. Drivers’ shed with charpais and a tea counter, washrooms, guard room at the gate. To check: the street runs past houses and looks ≈12–15 ft wide, fine for trolleys and staff; loaded 20–40 t trucks may need it widened, or keep heavy trucks on the front gate.',
    finance: { rows: [['Build cost', 'Rs 0.6–1.1 cr (moving the existing scale)'], ['— pit + approach slabs, lift + re-install the existing scale, recalibration', 'Rs 0.11–0.22 cr'], ['— a new 80 t scale instead (if the old load cells are tired)', '+ Rs 0.35–0.45 cr'], ['— gate pillars, motorised sliding gate, name board, guard room, boom', 'Rs 0.14–0.24 cr'], ['— gate-strip paving ≈9,700 sq ft @ Rs 300–550 (now under the solar shed; the trolley lane is in the flour-yard paving)', 'Rs 0.29–0.53 cr'], ['— drivers’ shed + washrooms', 'Rs 0.06–0.1 cr']], note: NOTE } });
}

// ---------- v32: the east block's solar shed, re-erected over the old trolley lane in the gate strip; the QC lab under it ----------
function solarShedQc(parent) {
  const S = BACK.solarShed;
  const so = new THREE.Group(); so.name = 'solarShedBack'; parent.add(so);
  const colX = [223, 241, 259, 277, 295, 313, 337, 361], colY = [-41.5, -29, -16, -3.5];
  colX.forEach(x => colY.forEach(y => box(so, x - .4, y - .4, x + .4, y + .4, 12.5 + (y - S.y1) * 0.12, M.steel)));
  for (let i = 0; i < 4; i++) {                                                                  // the same 4 panel rows, a little closer together (hidden in Cut-away)
    const yc = S.y1 + 5.5 + i * 10.2, len = S.x2 - S.x1 - 2;
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 11), M.solar);
    const uv = pnl.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len, uv.getY(k) * 11);
    pnl.position.copy(P((S.x1 + S.x2) / 2, yc, 15 + i * 1.6)); pnl.rotation.x = 0.33; pnl.castShadow = true; pnl.receiveShadow = true; pnl.userData.cut = true; so.add(pnl);
  }
  box(so, 224, -41, 360, -40.4, 0.4, M.steelDark, 11.6);                                          // cable tray
  box(so, 223.5, -11, 233.5, -3, 9, M.brick); box(so, 223.1, -11.4, 233.9, -2.6, 0.5, M.slab, 9);  // inverter room
  // shaded parking for the gate, weighbridge and lab staff: 7 car bays against the wall, motorbikes at the west end
  for (let i = 0; i <= 7; i++) { const x = 236 + i * 9.5; box(so, x - .2, -21, x + .2, -3.5, 0.05, M.whitePaint, 0.25, false); }
  [[299, 0xffffff], [250.25, 0x2b2f36], [269.25, 0x9aa3a8], [288.25, 0x7a1f1f]].forEach(([x, c]) => car(so, x, -12, 0, c, { z: 0.22 }));   // bays without a post in them
  for (let i = 0; i < 5; i++) place(so, 'motorbike', 228, -37.5 + i * 2.9, 0.22, { heading: Math.PI / 2 + (i % 2) * 0.08, seed: i });
  decal(so, 276, -28, 9, 30, 'tracks', Math.PI / 2, 0.22); decal(so, 259.5, -11, 4, 4, 'oil', 0, 0.22);
  // QC lab: single storey under the panels, door + canopy on the south towards weighbridge 2, grain probe reaching over the scale
  const ql = new THREE.Group(); ql.name = 'qcLabBack'; so.add(ql);
  const L = BACK.qcLab;
  floorsBlock(ql, L, 1, 11, M.lab, { parapet: 1.2, colSpacing: 12 });
  box(ql, 331, -41.6, 343, -38, 0.4, M.steelBlue, 9);
  box(ql, 334, -38.2, 340, -37.8, 7.5, M.glass, 0.2).userData.cut = true;
  box(ql, 314, -17, 360, -14.6, 3, M.labBench, 0.2);
  [318, 324, 330, 342, 348, 354].forEach(x => box(ql, x, -16.6, x + 2.2, -15, 1.4, M.machine, 3.2));
  box(ql, 314, -35, 316.5, -20, 3, M.labBench, 0.2); box(ql, 356, -32, 360, -22, 6.5, M.steel, 0.2);
  box(ql, 331, -30, 339, -26, 2.6, M.wood, 0.2); person(ql, 335, -32, 0.8, M.kurta, false, { variant: 'standing', heading: 0, near: true, seed: 2 }); person(ql, 325, -18.4, 0.8, M.kurta, false, { variant: 'standing', heading: 0, near: true, seed: 3 });
  [-34, -29].forEach(y => acUnit(ql, 362.2, y, 0.22, { heading: -Math.PI / 2 }));                    // AC units at its east wall
  cyl(ql, 365, -43.2, 0.6, 16, M.steelBlue, 0, 10); strut(ql, [365, -43.2, 15.4], [372, -62, 15.4], 0.6, M.steelBlue); strut(ql, [372, -62, 15], [372, -62, 13.6], 0.25, M.steel); strut(idle(ql, 'riceE'), [372, -62, 13.6], [372, -62, 6], 0.25, M.steel);   // drawn up when trucks pass
  tag(ql, L, QC_CARD);
  label(ql, 'QC lab (under the solar shed)', 337, -26, 14, '', 1);
  person(so, 262, -26, 0.22, M.kurta, false, { variant: 'walking', heading: -Math.PI / 2, walk: { a: [240, -26], b: [306, -26], speed: 4 } });
  tag(so, S, SOLAR_SHED_CARD);
  label(so, 'Solar shed (from the east block)', 280, -22, 24, '', 1);
}

// ---------- block 2: rice side — v44 (Saad): all the drying (the godown moved into the compound, where the drying yard was) + belt to the saila ----------
function riceBlock(on) {
  const D = BACK.dryFloor;
  const rb = new THREE.Group(); rb.name = 'backRice'; on.add(rb);
  slab(rb, [[0, -25], [195, -25], [195, -0.6], [0, -0.6]], 0.22, M.concrete);                 // north lane (along the drying floor's north edge + the belt)
  // v40: the south lane, the west grass strip and the drying floor's length differ between the two land modes
  const rS = new THREE.Group(); rS.userData.superOnly = true; rb.add(rS);
  slab(rS, [[0, -290], [195, -290], [195, -265], [0, -265]], 0.22, M.concrete);                // south lane
  slab(rS, [[0, -265], [8, -265], [8, -25], [0, -25]], 0.25, M.grass);
  const rE = new THREE.Group(); rE.userData.extOnly = true; rb.add(rE);
  slab(rE, [[0, BACK.dryFloorExt.y1], [8, BACK.dryFloorExt.y1], [8, -25], [0, -25]], 0.25, M.grass);
  // ---- drying floor (v44: 185 ft wide, the old godown's strip + the old floor; 240 ft long in Super Extended Land, 165 ft in Extended Land)
  dryingFloor(rS, D, DRY_CARD);
  dryingFloor(rE, BACK.dryFloorExt, DRY_EXT_CARD);
  // ---- v41 (Extended Land): 24 ft lane across the south end, from the main road (v44: trolleys reach the drying floor from the south)
  const L = BACK.laneExt, ln = new THREE.Group(); ln.name = 'dryingSouthLane'; rE.add(ln);
  slabR(ln, L, 0.24, M.concrete);
  box(ln, L.x1, L.y1 - 0.4, L.x2, L.y1, 0.6, M.stone, 0, false);                                      // kerb on the farm side
  tractor(idle(ln, 'trolleyE'), 64, -202, Math.PI / 2, true, 0, { z: 0.24 }); decal(ln, 120, -201.5, 8, 44, 'tracks', Math.PI / 2, 0.24); decal(ln, 150, -198, 14, 8, 'paddy', 0.2, 0.24);
  tag(ln, L, LANE_EXT_CARD);
  label(ln, 'Lane along the drying floor’s south edge', 120, -202, 2, 'road', 2);
  // ---- belt: tipping pit on the drying floor's north edge → screw → bucket elevator → enclosed gallery at 25 ft over the back lane and up the
  //      west lane → chute into the saila's intake elevator (v44: dried paddy straight to the saila; the rest is bagged for the godown in the compound)
  const bl = new THREE.Group(); bl.name = 'paddyBelt'; rb.add(bl);
  box(bl, 39, -38, 53, -28, 0.38, M.steelDark, 0, false);                                      // tipping pit + grate
  for (let x = 40; x < 53; x += 1.5) box(bl, x - .1, -37.5, x + .1, -28.5, 0.42, M.steel, 0, false);
  [[39.5, -37.5], [52.5, -37.5], [39.5, -28.5], [52.5, -28.5]].forEach(([x, y]) => box(bl, x - .3, y - .3, x + .3, y + .3, 12, M.steel));
  box(bl, 38, -39, 54, -27, 0.35, M.roof, 12.1);                                                 // canopy over the pit
  box(bl, 45.5, -28, 46.5, -16, 1, M.steelDark, 0.6);                                          // screw from the pit to the elevator
  elevator(bl, 46, -14, 30);
  place(bl, 'paddyheap', 46, -33, 0.38, { scale: [0.55, 0.45, 0.5] }); decal(bl, 46, -41, 16, 8, 'paddy', 0, 0.3); decal(bl, 56, -32, 7, 12, 'paddy', 0.3, 0.3);   // dried paddy pushed onto the grate
  person(bl, 43.6, -41.2, 0.3, M.kurta, true, { variant: 'shovelling', heading: 0, idle: 'beltE' }); person(bl, 50, -42, 0.3, M.kurta, true, { variant: 'raking', heading: 0.2, seed: 2, idle: 'beltE' });
  box(bl, 45.6, -14, 47.4, 84, 2.4, M.steelGreen, 25);
  [-4, 24, 54].forEach(y => { box(bl, 43.6, y - .4, 44.4, y + .4, 24.4, M.steelDark); box(bl, 43.6, y - .35, 47.4, y + .35, 0.6, M.steelDark, 24.4); });
  strut(bl, [46.5, 83.5, 25.5], [40, 91.5, 6], 1.3, M.steelGreen);
  tag(bl, null, BELT_CARD);
  label(bl, 'Belt to the saila intake', 46, 40, 30, '', 2);
}

// ---- drying floor: concrete, drains on both long edges. North to south: strips of paddy drying (some raked into rows), then a band along the
// south edge where trolleys tip wet paddy in heaps; dried paddy is bagged at the north-east corner (v44: laid out from D, any width)
// a group that is hidden while one of these is at work (js/work.js)
const idle = (parent, ids) => { const g = new THREE.Group(); g.userData.idle = ids; parent.add(g); return g; };

export function dryingFloor(parent, D, card, text = 'Drying floor · all the drying') {
  const df = new THREE.Group(); df.name = 'dryingFloor'; parent.add(df);
  slabR(df, D, 0.3, M.concrete);
  box(df, D.x1, D.y1, D.x1 + 1, D.y2, 0.35, M.steelDark, 0, false); box(df, D.x2 - 1, D.y1, D.x2, D.y2, 0.35, M.steelDark, 0, false);   // drains
  const r = rng(44), top = D.y2 - 16, bot = D.y1 + 34, strips = [], heap = (x, y, k, i) => place(df, 'paddyheap', x, y, 0.3, { heading: i * 1.9, seed: i, scale: [k, k * 0.95, k] });   // (top clear of the tipping pit)
  for (let x = D.x1 + 10, k = 0; x + 5 < D.x2 - 12; x += 14, k++) {                              // the last 16 ft on the east stay free as the trolley lane
    const y1 = k % 3 === 1 ? bot + (top - bot) * (0.1 + r() * 0.25) : bot, rows = k % 5 === 2, y2 = k % 4 === 3 ? top - (top - bot) * (0.1 + r() * 0.2) : rows ? top - 5 : top, n = Math.max(1, Math.round((y2 - y1) / 12)), d = (y2 - y1) / n;
    for (let i = 0; i < n; i++) {
      const y = y1 + (i + 0.5) * d;
      if (rows) [-2.6, 2.6].forEach((dx, q) => place(df, 'paddyheap', x + dx, y, 0.3, { variant: 'windrow', heading: Math.PI / 2, seed: i + q, scale: [d / 12.2, 0.9, 0.95] }));
      else place(df, 'paddyheap', x, y, 0.3, { variant: 'spread', heading: i % 2 ? Math.PI : 0, seed: 1 + i % 2, scale: [0.88, 1, d / 11.8], tint: [0xffffff, 0xf6ecd8, 0xfff8ea][k % 3] });
    }
    strips.push([x, y1, y2, rows]);
  }
  const mid = D.y1 + 15, W = D.x2 - D.x1, xt = D.x1 + W * 0.3;                                    // the tipping band
  const tip = idle(df, 'trolleyE trolleyS'); tractor(tip, xt, mid, Math.PI / 2, true, 0.35); heap(xt + 21.5, mid, 0.72, 1);
  heap(xt + 42, mid + 5, 0.85, 2); heap(xt + 53, mid - 4, 0.7, 3); decal(df, xt + 32, mid, 40, 20, 'paddy', 0, 0.3);
  person(df, xt + 36.5, mid + 9, 0.3, M.kurta, true, { variant: 'shovelling', heading: face(0, 4, 5.5, 0), idle: 'spreadE spreadS' });
  tractor(tip, D.x2 - 9, D.y1 + (D.y2 - D.y1) * 0.5, Math.PI, true, 0); decal(df, D.x2 - 9, (D.y1 + D.y2) / 2 + 34, 8, 44, 'tracks', 0, 0.3); decal(df, D.x2 - 30, D.y1 + 9, 8, 40, 'tracks', Math.PI / 2, 0.3);
  // people turn the paddy, each in the middle of a strip, looking along it
  [[1, 0.35, 0], [4, 0.6, 1], [6, 0.3, 0], [7, 0.75, 1]].forEach(([k, f, back], i) => { const t = strips[k]; if (t && !t[3]) person(df, t[0], t[1] + (t[2] - t[1]) * f, 0.42, M.kurta, true, { heading: back ? Math.PI : 0, seed: i, idle: 'rakersE rakersS' }); });
  if (strips[2]) person(df, strips[2][0], strips[2][1] + (strips[2][2] - strips[2][1]) * 0.45, 0.3, M.kurta, true, { heading: Math.PI, seed: 2, idle: 'rakersE rakersS' });   // between the two rows
  // bagging corner
  const bx = D.x2 - 22, by = D.y2 - 7; heap(bx - 9, by, 0.5, 4); decal(df, bx - 6, by - 1, 18, 11, 'paddy', 0, 0.3);
  [[0, 0], [6, 1], [12, 0]].forEach(([dx, dy], i) => place(df, 'sacks', bx + dx, by + dy, 0.3, { variant: i < 2 ? 'jute pallet stack' : 'jute small pile', seed: i }));
  person(df, bx - 3.4, by - 3.4, 0.3, M.kurta, true, { variant: 'carrying', heading: face(-3.4, -3.4, 0, 0), idle: 'loadE' });
  tag(df, D, card);
  label(df, text, (D.x1 + D.x2) / 2, (D.y1 + D.y2) / 2, 4, 'major', 1);
}

// ---------- block 3: flour side — 4 wheat silos, intake, bridge conveyor to the mill, truck bays, wall behind them ----------
function flourBlock(on) {
  const Y = BACK.flourYard;
  const fb = new THREE.Group(); fb.name = 'backFlour'; on.add(fb);
  slabR(fb, Y, 0.22, M.concrete);
  // ---- silos
  const sg = new THREE.Group(); sg.name = 'wheatSilos'; fb.add(sg);
  const XS = [252, 299, 346, 393], SY = -126;                                       // v32: 4 ft further south (was −122) for the trolley lane
  XS.forEach(x => place(sg, 'silo', x, SY, 0.2, { heading: Math.PI, scale: [1.111, 1.262, 1.111] }));      // cap just under the gallery at 57 ft, door + ladder to the south
  box(sg, 234, SY - 1.3, 430, SY + 1.3, 2.6, M.steelGreen, 57);                                   // top conveyor gallery
  railRect(sg, 234, SY - 1.3, 430, SY + 1.3, 59.6, M.railGreen, 'SN');
  elevator(sg, 430, SY, 66, { platform: 2.5 });
  box(sg, 432, SY - 14, 438, SY - 6, 7, M.machineBlue);                                               // pre-cleaner
  // intake pit + canopy, truck tipping
  slab(sg, [[412, -160], [428, -160], [428, -148], [412, -148]], 0.3, M.steelDark);
  for (let x = 413; x < 428; x += 1.5) box(sg, x - .1, -159.5, x + .1, -148.5, 0.32, M.steel, 0, false);
  [[410, -166], [430, -166], [410, -142], [430, -142]].forEach(([x, y]) => box(sg, x - .35, y - .35, x + .35, y + .35, 18, M.steel));
  const cr = box(sg, 408, -168, 432, -140, 0.4, M.roof, 18.2); cr.rotation.z = 0.03;
  truck(sg, 420, -176, Math.PI, true, { z: 0.22, idle: 'wheatE' });
  place(sg, 'paddyheap', 420, -153.5, 0.3, { scale: [0.6, 0.35, 0.5], idle: 'wheatE' }); decal(sg, 420, -146, 18, 9, 'paddy', 0, 0.22); decal(sg, 407, -157, 8, 14, 'paddy', 0.4, 0.22); decal(sg, 420, -188, 8, 26, 'tracks', 0, 0.22);
  person(sg, 411.4, -152, 0.22, M.kurta, true, { variant: 'shovelling', heading: -Math.PI / 2, idle: 'wheatE' }); person(sg, 427, -163.5, 0.22, M.kurta, false, { variant: 'standing', heading: face(427, -163.5, 420, -155), idle: 'wheatE' });   // one at the grate, one watching the load run out
  // bridge conveyor from the elevator head over the link road and the bran store into the mill's cleaning floor
  strut(sg, [430, SY + 4, 64], [410, 29, 56], 3, M.steelGreen);
  [-74, -22].forEach(y => { const t = (y - SY - 4) / (29 - SY - 4), x = 430 - 20 * t, z = 64 - 8 * t; box(sg, x - .6, y - .6, x + .6, y + .6, z - 1.5, M.steelGreen); });
  tag(sg, { x1: 234, y1: -180, x2: 438, y2: -108 }, SILO_CARD);
  label(sg, 'Wheat silos · 4 × ≈950 t', 322, SY, 66, 'major', 1);
  // ---- truck bays, moved north (12 bays, the intake lane stays clear on the east) + wall behind them
  const tb = new THREE.Group(); tb.name = 'flourBays'; fb.add(tb);
  const BY = BACK.bays;
  for (let i = 0; i <= 12; i++) { const x = BY.x1 + i * 15; box(tb, x - .25, BY.y1, x + .25, BY.y2, 0.05, M.whitePaint, 0.22, false); }
  box(tb, BY.x1, BY.y1 + 0.5, BY.x2, BY.y1 + 1.2, 0.6, M.yellow, 0.22);                         // wheel stops
  [1, 2, 4, 7, 9, 10].forEach(i => truck(tb, BY.x1 + i * 15 + 7.5, -208, 0, i % 3 === 0, { z: 0.22 }));
  [[278.5, -206], [323.5, -214], [308.5, -204], [399, -210]].forEach(([x, y], i) => decal(tb, x, y, 4.5, 4.5, 'oil', i, 0.22)); [263.5, 338.5, 278.5].forEach((x, i) => decal(tb, x, -183 + i, 8, 30, 'tracks', 0.05 * i, 0.22));
  wall(tb, [220.4, -230.5], [439.4, -230.5]);
  chat(tb, 306, -196, 308.6, -194.6, 0.22); person(tb, 344.6, -198, 0.22, M.kurta2, false, { heading: face(344.6, -198, 338.5, -197) });   // drivers in an empty bay, a helper by his truck
  tag(tb, { x1: 220, y1: -231, x2: 440, y2: -140 }, BAYS_CARD);
  label(tb, 'Flour truck bays · 12', 316, -208, 16, 'major', 1);
  label(tb, 'Wall behind the bays', 330, -230.5, 11, '', 2);
  // ---- staff flats (moved from the mill front), gallery south over a courtyard, play area, gate on the main road
  const fl = new THREE.Group(); fl.name = 'flatsBack'; fb.add(fl);
  slab(fl, [[220.4, -276.5], [439.4, -276.5], [439.4, -231], [220.4, -231]], 0.24, M.slab);
  segBox(fl, [220.4, -231], [220.4, -250], 0.9, 6, M.brick); segBox(fl, [220.4, -262], [220.4, -276.5], 0.9, 6, M.brick);
  [-250, -262].forEach(y => box(fl, 219.6, y - 0.9, 221.2, y + 0.9, 8, M.brick));
  segBox(fl, [220.4, -276.8], [439.4, -276.8], 0.9, 7, M.brick); segBox(fl, [220.4, -276.8], [439.4, -276.8], 1.3, 0.5, M.plaster, 7);
  trees(fl, [[428, -240, 0.42, 0], [428, -268, 0.4, 0], [412, -250, 0.36, 0], [240, -270, 0.34, 0]], 53);
  flatsBlock(fl, 0, 'superOnly');
  flatsBlock(fl, BACK.flatsDX, 'extOnly');                                                           // v42 (Saad): Extended Land — flats 20 ft east, play area shorter
}

// the staff flats building + its play area, shifted D ft east (v42: 20 ft in Extended Land, 0 in Super Extended Land)
export function flatsBlock(parent, D, flag, sx = D ? 418 : 396, info = FLATS_CARD) {
  const fl = new THREE.Group(); fl.name = 'flatsBlock' + (D ? 'Ext' : ''); fl.userData[flag] = true; parent.add(fl);
  staffFlats(fl, { S: { x0: 230 + D, y0: -233, len: 99 }, map: 'ews', info });
  slab(fl, [[344 + D, -274], [436, -274], [436, -234], [344 + D, -234]], 0.34, M.grass);
  [[356 + D, -262], [368 + D, -262]].forEach(([x, y]) => { strut(fl, [x, y - 3, 0.3], [x, y, 9], 0.25, M.steelBlue); strut(fl, [x, y + 3, 0.3], [x, y, 9], 0.25, M.steelBlue); });
  strut(fl, [356 + D, -262, 9], [368 + D, -262, 9], 0.3, M.steelBlue);
  [359 + D, 365 + D].forEach(x => { box(fl, x - .05, -262.1, x + .05, -261.9, 6, M.steel, 3); box(fl, x - .9, -262.6, x + .9, -261.4, 0.2, M.trimRed, 2.8); });
  box(fl, 380 + D, -252, 384 + D, -248, 6, M.yellow, 0.3); strut(fl, [382 + D, -252, 6.3], [382 + D, -264, 0.8], 1.6, M.trimRed);
  box(fl, sx, -262, sx + 1, -261, 1.2, M.steel, 0.3); const ss = box(fl, sx - 6, -261.8, sx + 7, -261.2, 0.3, M.tarpGreen, 1.5); ss.rotation.z = 0.12;
  [[254 + D, -268], [290 + D, -268], [416, -268]].forEach(([x, y]) => { box(fl, x - 2.5, y - .6, x + 2.5, y + .6, 0.3, M.wood, 1.5); box(fl, x - 2.5, y - .6, x + 2.5, y - .4, 1.3, M.wood, 1.8); [-2, 2].forEach(d => box(fl, x + d - .15, y - .5, x + d + .15, y + .5, 1.3, M.steelDark, 0.2)); });
  trees(fl, [[350 + D, -240, 0.4, 0], [320 + D, -270, 0.34, 0]], 53 + D);
  // two mothers by the swings and the slide, a man on the bench, one off shift on his charpai
  person(fl, 362 + D, -255, 0.34, M.kurta, false, { model: 'woman', variant: 'standing', heading: Math.PI, seed: 1 }); person(fl, 387.5 + D, -257, 0.34, M.kurta, false, { model: 'woman', variant: 'standing', heading: Math.PI / 2, seed: 2 });
  person(fl, 291 + D, -267.13, 0.1, M.kurta, false, { variant: 'sitting', heading: 0, seed: 3 }); person(fl, 312 + D, -263, 0.24, M.kurta, false, { variant: 'walking', heading: Math.PI / 2 });
  place(fl, 'charpai', 268 + D, -271.5, 0.24, { variant: 'with bedding' }); person(fl, 269 + D, -271, 0.24, M.kurta, false, { variant: 'sitting', heading: 0, seed: 1 });
  label(fl, 'moved from the mill front', 284 + D, -246, 32, '', 2);
  label(fl, 'Play area', 390 + D / 2, -256, 8, '', 2);
}

// ---------- 6 houses on the second street (v48), backing onto the wall behind the truck bays (v36: the 8th plot = guard post) ----------
// v44 (Saad): in Extended Land the house that goes is the one by the main road + roundabout (v42 took out the one by the guard post)
function housesRow(on) {
  const hg = new THREE.Group(); hg.name = 'staffHouses'; on.add(hg);
  const N = 7, PW = 27.5, YF = -329, YB = -277.1;     // front wall · back wall (v37: 5 ft north, back gap ≈3 ft)
  // v48 (Saad): Super Extended Land loses the house by the roundabout too (as Extended Land since v44) → 6 houses + the corner garden
  for (let i = 1; i < N; i++) {
    const x0 = 220 + i * PW;
    segBox(hg, [x0, YF], [x0, YB], 0.75, 6, M.brick);
    houseUnit(hg, x0, i);
  }
  person(hg, 290, -330.8, 0.5, M.kurta, false, { variant: 'walking', heading: Math.PI / 2, walk: { a: [398, -330.8], b: [250, -330.8], speed: 4 } });
  person(hg, 352, -332, 0.5, M.kurta, false, { model: 'woman', variant: 'walking', heading: -Math.PI / 2, idle: 'streetE' });
  tag(hg, BACK.housesExt, HOUSES_CARD);
  label(hg, 'Houses · 6 (on the second street)', 330, -302, 36, 'major', 1);
  cornerGarden(hg, 0);
}

// the corner plot by the roundabout → a small garden (keeps the corner open so drivers see round it); dx moves it (Ultra: 18 ft east)
export function cornerGarden(parent, dx = 0, card = CORNER_CARD) {
  const YF = -329, YB = -277.1;
  const cg = new THREE.Group(); cg.name = 'cornerGarden'; cg.position.x = dx; parent.add(cg);
  const C = BACK.corner;
  slab(cg, [[C.x1 + .4, YF], [C.x2 - .4, YF], [C.x2 - .4, YB], [C.x1 + .4, YB]], 0.3, M.grass);
  slab(cg, [[231.5, YF], [235.5, YF], [235.5, -296], [231.5, -296]], 0.36, M.slab);                         // path from the footpath to a bench
  slab(cg, [[225, -300], [242, -300], [242, -292], [225, -292]], 0.36, M.slab);
  [[C.x1 + .4, YF, 231.5, YF + 1.2], [235.5, YF, C.x2 - .4, YF + 1.2], [C.x1 + .4, YF, C.x1 + 1.6, YB]].forEach(([a, b, c, d]) => box(cg, a, b, c, d, 2.4, M.hedge, 0.3));   // low hedges, street + main road
  box(cg, 228, -298.6, 234, -297.4, 0.3, M.wood, 1.5); box(cg, 228, -297.6, 234, -297.4, 1.3, M.wood, 1.8); [228.6, 233.4].forEach(x => box(cg, x - .15, -298.5, x + .15, -297.5, 1.3, M.steelDark, 0.2));   // bench
  box(cg, 237, -318, 245, -312, 0.3, M.bedSoil, 0.3, false); box(cg, 223, -318, 229, -312, 0.3, M.bedSoil, 0.3, false);
  roses(cg, [[238.6, -316.6], [241, -313.4], [243.4, -316.4], [224.4, -316.4], [227.4, -315.6], [225.6, -313.2]], 0.5, 0.75);
  trees(cg, [[227, -287, 0.5, 0], [241, -284, 0.42, 0]], 72);
  person(cg, 230, -298.87, 0.2, M.kurta, false, { variant: 'sitting', heading: Math.PI, seed: 2 });
  tag(cg, C, card);
  label(cg, 'Corner garden (was house 1)', 233.75, -308, 10, '', 2);
  return cg;
}

// v43: one house of the row on the second street (plot x0 … x0 + 27.5), i picks its facade + car
export function houseUnit(hg, x0, i) {
  const PW = 27.5, YF = -329, YH = -314, YR = -280, YB = -277.1, x1 = x0 + PW;
  const faces = [M.plaster, M.brickFace, M.plasterBeige, M.plaster, M.brickFace, M.plasterBeige, M.plaster, M.brickFace], fm = faces[i % faces.length];
  const colors = [0xd8d4cc, 0x9aa3a8, 0x9a2a2a, 0xffffff, 0x6d7a86, 0xd8d4cc, 0x1f3a5f, 0xe2e2e2];
    slab(hg, [[x0 + .5, YF], [x0 + 12, YF], [x0 + 12, YH], [x0 + .5, YH]], 0.3, M.concrete);            // driveway under the car porch
    slab(hg, [[x0 + 12, YF], [x1 - .5, YF], [x1 - .5, YH], [x0 + 12, YH]], 0.3, M.grass);                // front lawn
    slab(hg, [[x0 + .5, YR], [x1 - .5, YR], [x1 - .5, YB], [x0 + .5, YB]], 0.3, M.concrete);             // back courtyard
    // front boundary wall with a car gate
    box(hg, x0 + 12, YF, x1 - .4, YF + .75, 4.5, M.plaster); box(hg, x0 + 12, YF - .1, x1 - .4, YF + .85, 0.4, M.slab, 4.5);
    box(hg, x0 + .4, YF, x0 + 1.4, YF + 1, 6.5, M.plaster); box(hg, x0 + 11, YF, x0 + 12, YF + 1, 6.5, M.plaster);
    // two sheet-steel leaves: frames, raised bars, a rail along the middle, handles
    const gm = [M.steelBlue, M.steel, M.machineGreen][i % 3], gb = (a, b, z, h, d, m = gm) => box(hg, x0 + a, YF + .37 - d, x0 + b, YF + .37 + d, h, m, z);
    [1.4, 6.25].forEach(a => { const b = a + 4.75; gb(a, b, .5, 5.8, .07); [[a, a + .3], [b - .3, b]].forEach(([p, q]) => gb(p, q, .4, 6, .22)); [.4, 3.5, 6.1].forEach(z => gb(a, b, z, .3, .22)); for (let u = a + .85; u < b - .5; u += .62) gb(u - .08, u + .08, .6, 5.6, .16); });
    gb(5.7, 5.85, 2.9, 1.3, .36, M.steelDark); gb(6.5, 6.65, 2.9, 1.3, .36, M.steelDark);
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
    box(hg, x1 - 9.5, -292, x1 - 1.5, -282, 8, M.plaster, 21.9); box(hg, x1 - 9.8, -292.3, x1 - 1.2, -281.7, 0.4, M.slab, 29.9);
    waterTank(hg, x1 - 5.5, -287, 30.3);
    solarArray(hg, x0 + 8.5, -301, 23.6, 13, 7.5, 0.2, 0);
    acUnit(hg, x0 + 4.6, -284.3, 21.9);
    if (i % 3 !== 2) car(hg, x0 + 6.2, -321.2, 0, colors[i], { variant: 'hatchback' });                 // a sedan is too long for the porch
    place(hg, 'shrub', x1 - 3.4, YF + 3.4, 0.3, { variant: i % 2 ? 'bougainvillea' : 'roses', heading: i, scale: 0.8 }); place(hg, 'shrub', x0 + 18.2, YH - 1.6, 0.3, { variant: 'potted plant', heading: i * 2, scale: 0.7 });
}

// ---------- v36: guard post on the 8th house plot, by the houses + farms gate (room + washroom), boom barrier on the link ----------
export function guardPost(on, W = 412.5) {
  const gq = new THREE.Group(); gq.name = 'farmsGuard'; on.add(gq);
  const G = BACK.guard, YF = -329, YB = -277.1, X1 = 421, X2 = 439.4, Y1 = -327.4, Y2 = -316.4, Z0 = 0.9, WH = 9.5, WT = 0.75, XP = 426.5;
  segBox(gq, [W, YF], [W, YB], 0.75, 6, M.brick);                                                           // wall to house 7 (v43: W)
  // yard: grass, paving behind the room, path from the small gate, neem tree + charpai, the guard's motorbike, tap
  slab(gq, [[W + .4, YF + .75], [439.4, YF + .75], [439.4, YB], [W + .4, YB]], 0.3, M.grass);
  slab(gq, [[W + .4, Y2], [439.4, Y2], [439.4, Y2 + 5], [W + .4, Y2 + 5]], 0.34, M.concrete);
  slab(gq, [[414, YF + .75], [418, YF + .75], [418, Y2], [414, Y2]], 0.34, M.concrete);
  [[W + .4, 414], [418, X1]].forEach(([a, b]) => { box(gq, a, YF, b, YF + .75, 6, M.plaster); box(gq, a, YF - .1, b, YF + .85, 0.4, M.slab, 6); });   // front wall, gap for the small gate
  box(gq, 414, YF + .2, 418, YF + .55, 5.4, M.steelDark, 0.4);                                             // small steel gate (shut)
  place(gq, 'motorbike', 419.4, -321.6, 0.3, { seed: 2 });
  trees(gq, [[421, -297, 0.45, 0]], 36);
  place(gq, 'charpai', 427.5, -299.5, 0.3, { heading: 0.15 });
  cyl(gq, 436.5, -313, 0.12, 2.6, M.steel, 0.3, 6); box(gq, 435.8, -313.6, 437.2, -312.4, 0.1, M.concrete, 0.3); // tap
  // room + washroom: brick + plaster on a raised plinth, flat RCC roof
  box(gq, X1 - .3, Y1 - .3, X2, Y2 + .3, Z0, M.stone || M.slab);
  box(gq, X1 + WT, Y1 + WT, X2 - WT, Y2 - WT, 0.05, M.tile, Z0, false);
  [[X1, Y1, X2, Y1 + WT], [X1, Y2 - WT, X2, Y2], [X1, Y1, X1 + WT, Y2], [X2 - WT, Y1, X2, Y2], [XP, Y1, XP + .5, Y2]].forEach(([a, b, c, d]) => box(gq, a, b, c, d, WH, M.plaster, Z0));
  // openings (drawn on the wall faces): door + window to the road (south), window through the boundary wall to the street (east),
  // door + window to the yard (north), washroom ventilator + exhaust, washroom door in the partition
  box(gq, 428.6, Y1 - .25, 431.6, Y1, 7, M.wood, Z0);
  box(gq, 432.6, Y1 - .25, 438, Y1, 4, M.glass, Z0 + 2.8); for (let x = 433.2; x < 438; x += 0.9) box(gq, x - .05, Y1 - .35, x + .05, Y1 - .25, 4, M.steelDark, Z0 + 2.8);
  box(gq, 440.55, -324.5, 440.75, -320, 3, M.glass, Z0 + 3.4); box(gq, X2 - WT - .2, -324.5, X2 - WT, -320, 3, M.glass, Z0 + 3.4);
  box(gq, 428.2, Y2, 431, Y2 + .25, 7, M.wood, Z0); box(gq, 432.5, Y2, 437.5, Y2 + .25, 4, M.glass, Z0 + 2.8);
  box(gq, 422.6, Y1 - .25, 425.4, Y1, 1.4, M.glass, Z0 + 6.2); box(gq, 425.6, Y1 - .3, 426.3, Y1, 0.7, M.darkMetal, Z0 + 6.4);
  box(gq, XP + .5, -324.6, XP + .65, -322, 6.8, M.wood, Z0);
  box(gq, 427.2, Y1 - 2.2, X2 - .8, Y1, 0.35, M.slab, Z0 + 7.7);                                               // sunshade over door + window
  box(gq, X2 - 1, Y1 - .9, X2 - .2, Y1 - .2, 0.6, M.whitePaint, Z0 + 8.6); box(gq, X2 - 1, Y1 - .5, X2 - .2, Y1, 0.2, M.steelDark, Z0 + 8.8);   // CCTV camera on the gate
  box(gq, 420.2, Y1 + 1, 420.6, Y1 + 3, 0.9, M.lamp || M.whitePaint, Z0 + 8.2);                                 // floodlight on the yard side
  // inside: bed, desk with the CCTV monitor facing the road window, locker, fan; washroom WC, basin, geyser
  bed(gq, 431.6, -320.1, X2 - WT - .2, Y2 - WT - .2, Z0);
  desk(gq, 435.2, -325.2, Z0, 'S');
  box(gq, 427.2, -319.6, 429.2, Y2 - WT - .1, 6, M.cabin, Z0);
  cyl(gq, 433.5, -321.8, 0.35, 0.9, M.whitePaint, Z0 + 8.3, 8); box(gq, 431.3, -322, 435.7, -321.6, 0.08, M.whitePaint, Z0 + 8.4); box(gq, 433.3, -324, 433.7, -319.6, 0.08, M.whitePaint, Z0 + 8.4);   // ceiling fan
  box(gq, 422.2, -319.3, 423.6, Y2 - WT, 1.4, M.whitePaint, Z0); box(gq, 422.2, Y2 - WT - .8, 423.6, Y2 - WT, 2.4, M.whitePaint, Z0 + .6);   // WC + cistern
  box(gq, 424.6, Y1 + WT, 426.2, Y1 + WT + 1.3, 0.4, M.whitePaint, Z0 + 2.6); cyl(gq, 425.4, Y1 + WT + .2, 0.2, 2.6, M.steel, Z0, 6);         // basin
  cyl(gq, X1 + WT + .8, -321.5, 0.7, 2.2, M.whitePaint, Z0 + 5.6, 10);                                         // geyser
  // roof (hidden by Cut-away): slab, parapet, water tank over the washroom, 2 solar panels, AC unit
  const rg = new THREE.Group(); rg.name = 'guardRoof'; rg.userData.cut = true; gq.add(rg);
  const ZR = Z0 + WH;
  box(rg, X1 - .3, Y1 - .3, X2, Y2 + .3, 0.6, M.slab, ZR);
  [[X1 - .3, Y1 - .3, X2, Y1 + .3], [X1 - .3, Y2 - .3, X2, Y2 + .3], [X1 - .3, Y1 - .3, X1 + .3, Y2 + .3], [X2 - .6, Y1 - .3, X2, Y2 + .3]].forEach(([a, b, c, d]) => box(rg, a, b, c, d, 1.8, M.plaster, ZR + .6));
  waterTank(rg, 423.8, -321.9, ZR + .6, 0x1e1f22);
  solarArray(rg, 432.4, -322.4, ZR + 2.2, 7.2, 4.2, 0.2, 0);
  acUnit(rg, 436.8, -318.4, ZR + .6);
  // boom barrier across the link road in front of his window (shown down), painted stop line, speed breaker
  box(gq, 433.4, -335.6, 434.6, -334.4, 3.6, M.yellow, 0.25);
  boom(gq, -335.6, -356.6, 434, 7, true);
  box(gq, 433.6, -357.9, 434.4, -357.1, 3.3, M.steelDark, 0.25);
  box(gq, 431.4, -357.6, 432, -334.3, 0.04, M.whitePaint, 0.26, false);
  for (let i = 0; i < 6; i++) box(gq, 423.5, -357.6 + i * 3.9, 425.5, -355.65 + i * 3.9, 0.18, i % 2 ? M.yellow : M.steelDark, 0.25);
  person(gq, 431, -331.6, 0.5, M.kurta, false, { model: 'guard', variant: 'saluting', heading: Math.PI });
  tag(gq, { ...G, x1: W }, GUARD_CARD);
  label(gq, 'Guard post · room + washroom', 430, -327, 15, '', 2);
  return gq;
}

// ---------- v40 (Extended Land): roundabout / chowk where the main road meets the second street ----------
// The road now ends here (the land stops at the red line), so the circle also lets anything turn round. Clockwise (traffic keeps
// left); arms north (main road to the compound) and east (second street to the houses + farms gate); a planted island with a small
// fountain, a cobbled mountable apron for the rear wheels of long vehicles, hedges where it borders the smart farm.
export function roundabout(parent, card = ROUND_CARD, T = BACK.round) {
  const rb = new THREE.Group(); rb.name = 'roundabout'; parent.add(rb);
  const ring = (r, n = 64) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [T.x + r * Math.cos(a), T.y + r * Math.sin(a)]; });
  slab(rb, ring(T.R), 0.36, M.road);
  slab(rb, ring(T.apron), 0.45, M.slab);
  slab(rb, ring(T.island), 0.9, M.grass);
  [[T.R, 0.55, 0.6], [T.island, 0.5, 1.0]].forEach(([r, w, h]) => { const p = ring(r, 48); p.forEach((a, i) => segBox(rb, a, p[(i + 1) % p.length], w, h, M.stone, 0)); });
  // chowk centrepiece: round fountain basin, flower ring
  basin(rb, T.x, T.y, 4.6, 2, M.stone, M.water, 0.9, 24);
  cyl(rb, T.x, T.y, 0.9, 2.4, M.stone, 2.7, 12); cyl(rb, T.x, T.y, 0.35, 2.2, BM().jet, 5.1, 8);
  roses(rb, Array.from({ length: 16 }, (_, k) => { const a = k / 16 * Math.PI * 2; return [T.x + 7.4 * Math.cos(a), T.y + 7.4 * Math.sin(a)]; }), 0.9, 0.55);
  const ag = new THREE.ShapeGeometry(new THREE.Shape([[-1.2, -4], [1.2, -4], [1.2, 0], [3, 0], [0, 4.5], [-3, 0], [-1.2, 0]].map(([a, b]) => new THREE.Vector2(a, b)))); ag.rotateX(-Math.PI / 2);
  [45, 135, 225, 315].forEach(d => {                                                              // clockwise (traffic keeps left)
    const a = d * Math.PI / 180, x = T.x + 23 * Math.cos(a), y = T.y + 23 * Math.sin(a), dx = Math.sin(a), dy = -Math.cos(a);
    const m = new THREE.Mesh(ag, M.whitePaint); m.position.copy(P(x, y, 0.38)); m.rotation.y = Math.atan2(-dx, dy); rb.add(m);
  });
  // v42 (Saad): the hedge that ran round the farm side (west + south) is taken out — it looked like it blocked the way round
  lamp(rb, T.x - 23.7, T.y + 23.7, 'E'); lamp(rb, T.x + 23.7, T.y - 23.7, 'W');                     // v45: on the verge, clear of the solar fence
  tag(rb, { x1: T.x - T.R, y1: T.y - T.R, x2: T.x + T.R, y2: T.y + T.R }, card);
  label(rb, 'Roundabout (chowk) · 64 ft', T.x, T.y, 10, '', 1);
}

// ---------- v40 (Extended Land): smart farm on the rice side — the strip the shorter godown frees + the north of the old solar block ----------
export function smartFarmWest(on, card = FARM_W_CARD) {                                                // v53: also in Ultra Extended Land (Ultra's card)
  const sw = new THREE.Group(); sw.name = 'smartFarmWest'; sw.userData.extOnly = true; on.add(sw);
  const C = BACK.cut, Gy = BACK.godownExt.y1;
  slab(sw, [[0.6, C + 0.6], [195, C + 0.6], [195, -214.4], [0.6, -214.4]], 0.18, M.grass, -0.05);   // v41: stops 4 ft short of the godown's truck lane
  [[0.6, 112], [124, 195]].forEach(([a, b]) => segBox(sw, [a, -217.6], [b, -217.6], 1.2, 3.2, M.hedge, 0.2));   // hedge, gate gap x 112–124
  [112, 124].forEach(x => box(sw, x - .6, -218.2, x + .6, -217, 4.5, M.brick));
  slab(sw, [[0.6, -275], [195, -275], [195, -265], [0.6, -265]], 0.28, M.concrete);              // farm road off the main road (vans, trolleys)
  [[106, -352, 112, -275], [0.6, -360, 106, -353]].forEach(([a, b, c, d]) => slab(sw, [[a, b], [c, b], [c, d], [a, d]], 0.24, M.gravel));
  // v41: 5 high tunnels (24 × 40 ft, ridges north–south) between the hedge and the farm road (were 3 × 70 ft up against the godown)
  ['capsicum', 'cucumber', 'strawberry', 'chilli', 'capsicum'].forEach((crop, i) => highTunnel(sw, 20 + i * 34, -262, -222, crop));
  // one smart greenhouse (gutter-connected, 4 spans, fan + pad)
  greenhouse(sw, { x1: 6, y1: -349, x2: 106, y2: -278 }, 4, 'tomato');
  // packhouse + cold room on the farm road (vans load from the road), control room + RO / fertigation skid, reservoir, weather mast
  slab(sw, [[114, -280], [172, -280], [172, -275], [114, -275]], 0.3, M.concrete);
  box(sw, 116, -312, 170, -280, 14, M.cladWhite); box(sw, 115.5, -312.5, 170.5, -279.5, 0.6, M.slab, 14);
  shutter(sw, 130, -280, 'N', 10, 10, true); box(sw, 150, -279.75, 156, -279.5, 8, M.steelDark, 0.3);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), BM().packSign); ps.position.copy(P(143, -279.2, 12)); sw.add(ps);
  solarArray(sw, 143, -297, 15.6, 48, 22, 0.15, 0);
  for (let k = 0; k < 3; k++) box(sw, 160 + k * 3, -313.5, 162 + k * 3, -312, 3, M.whitePaint, 4);
  box(sw, 116, -340, 134, -318, 10, M.brick); box(sw, 115.6, -340.4, 134.4, -317.6, 0.5, M.slab, 10);
  box(sw, 118, -318, 132, -317.8, 5, M.glass, 3); box(sw, 122, -317.8, 128, -317.7, 2.4, BM().screen, 4.5);
  box(sw, 136, -326, 143, -319, 5, M.steelBlue); [[137.5, -330], [140.2, -330], [142.9, -330]].forEach(([x, y], k) => cyl(sw, x, y, 1.1, 4, [M.whitePaint, M.tarpGreen, M.steelBlue][k], 0, 12));
  basin(sw, 158, -334, 11, 6, M.concrete, M.water, 0, 36);
  cyl(sw, 172, -318, 0.25, 18, M.steel, 0, 8); box(sw, 169, -318.2, 175, -317.8, 0.2, M.steel, 16); cyl(sw, 169, -318, 0.6, 0.6, M.whitePaint, 16.2, 8);
  // compost beds, then the cow + buffalo shed and the farmer's house along the south wall (same buildings as in Super Extended, moved)
  for (let k = 0; k < 4; k++) { box(sw, 3 + k * 7.5, -391, 9 + k * 7.5, -364, 2.5, M.wood, 0.2); box(sw, 3.4 + k * 7.5, -390.6, 8.6 + k * 7.5, -364.4, 0.4, M.bedSoil, 2.4); }
  const cw = new THREE.Group(); cw.position.set(-332, 0, -155); sw.add(cw); cowShed(cw);          // 368–437 × −548..−506 → 36–105 × −393..−351
  const fh = new THREE.Group(); fh.position.set(-274, 0, -109); sw.add(fh); farmerHome(fh);       // 390–437 × −502..−466 → 116–163 × −393..−357
  person(sw, 60, -270, 0.28, M.kurta, false, { variant: 'walking', heading: -Math.PI / 2, walk: { a: [20, -270], b: [104, -270], speed: 4 } });
  car(sw, 143, -270.5, Math.PI / 2, 0xffffff, { variant: 'pickup', z: 0.28 }); person(sw, 153.6, -273.4, 0.28, M.kurta, true, { variant: 'carrying', heading: face(153.6, -273.4, 151, -270.5) });   // loading the pickup
  tag(sw, BACK.farmW, card);
  label(sw, 'Smart farm (rice side)', 60, -315, 28, 'major', 1);
  label(sw, 'High tunnels · 5', 88, -242, 16, '', 2);
  label(sw, 'Packhouse + cold room', 143, -296, 22, '', 2);
  label(sw, 'Control room · fertigation', 125, -329, 14, '', 2);
}

// ---------- v40 (Extended Land): green belt between the second street's footpath and the south wall ----------
export function greenBelt(on, B = BACK.belt, card = GREEN_BELT_CARD) {                                    // v53: also in Ultra Extended Land (from x 260)
  const gb = new THREE.Group(); gb.name = 'greenBelt'; gb.userData.extOnly = true; on.add(gb);
  slab(gb, [[B.x1, B.y1 + 0.6], [434, B.y1 + 0.6], [434, B.y2], [B.x1, B.y2]], 0.22, M.grass);
  slab(gb, [[B.x1, -376], [434, -376], [434, -372], [B.x1, -372]], 0.26, M.paver || M.slab);          // walking path
  const tl = []; for (let x = B.x1 + 11; x < 432; x += 22) tl.push([x, -386, 0.5, (x / 22 | 0) % 3 === 0 ? 1 : 0]);
  trees(gb, tl, 52);
  [[284, -370.4], [350, -370.4], [416, -370.4]].forEach(([x, y]) => { box(gb, x - 3, y - .6, x + 3, y + .6, 0.3, M.wood, 1.4); box(gb, x - 3, y + .4, x + 3, y + .6, 1.4, M.wood, 1.7); [x - 2.6, x + 2.6].forEach(bx => box(gb, bx - .2, y - .5, bx + .2, y + .5, 1.4, M.steelDark)); });
  person(gb, 320, -374.8, 0.26, M.kurta, false, { variant: 'walking', heading: -Math.PI / 2, walk: { a: [264, -374.8], b: [430, -374.8], speed: 4 } }); person(gb, 395, -373.2, 0.26, M.kurta, false, { model: 'woman', variant: 'walking', heading: Math.PI / 2 });
  person(gb, 349, -371.27, 0.1, M.kurta, false, { variant: 'sitting', heading: Math.PI, seed: 1 });
  tag(gb, B, card);
  label(gb, 'Green belt', 340, -382, 6, '', 2);
}

// ---------- block 4: ground-mount solar farm (≈640 kWp), fenced ----------
function solarFarm(on) {
  const S = BACK.solar;
  const sf = new THREE.Group(); sf.name = 'solarFarm'; sf.userData.superOnly = true; on.add(sf);
  slabR(sf, S, 0.12, M.gravel, -0.02);
  // v45: the roundabout (main road × second street) takes a bite out of the north-east corner — rows 9 + 10 end short, the fence
  // follows the roundabout 3 ft off its edge; the v35 turning circle is gone, so the south-east corner is square again (rows 1–3 full)
  const T = BACK.round, FR = T.R + 3, rowEnd = { 8: 172, 9: 171 };
  for (let i = 0; i < 11; i++) {
    const yc = -585 + i * 26.5, x2 = rowEnd[i] || 183, len = x2 - 12;
    solarArray(sf, 12 + len / 2, yc, 6.9, len, 15.6, 0.35, 0);                                     // v29: raised (front edge ≈4 ft) so staff can tend the hens underneath
    for (let x = 14; x <= x2 - 1; x += 14) { box(sf, x - .2, yc - 6.6, x + .2, yc - 6.2, 4.4, M.steel); box(sf, x - .2, yc + 6.2, x + .2, yc + 6.6, 9.6, M.steel); }
  }
  const XE = 189.4, dA = Math.sqrt(FR * FR - (T.x - XE) ** 2);                                     // v37: east fence x 191 → 189.4 (footpath)
  const arcPts = []; const a0 = Math.atan2(-dA, XE - T.x), a1 = Math.atan2(dA, XE - T.x);           // from the bottom crossing, west round to the top crossing
  for (let k = 0; k <= 16; k++) { const a = a0 - (a0 + 2 * Math.PI - a1) * k / 16; arcPts.push([T.x + FR * Math.cos(a), T.y + FR * Math.sin(a)]); }
  const fl = [[4, -294], [4, -604], [XE, -604], [XE, -410]];
  for (let k = 0; k < fl.length - 1; k++) fenceRun(sf, fl[k], fl[k + 1]);
  fenceRun(sf, [XE, -398], arcPts[0]); for (let k = 0; k < arcPts.length - 1; k++) fenceRun(sf, arcPts[k], arcPts[k + 1]);   // gate onto the main road at y −410..−398
  fenceRun(sf, arcPts[arcPts.length - 1], [XE, -294]); fenceRun(sf, [XE, -294], [4, -294]);
  [-410, -398].forEach(y => box(sf, XE - .5, y - .5, XE + .5, y + .5, 8, M.steelDark));
  box(sf, 166, -307, 186, -297, 10, M.brick); box(sf, 165.6, -307.4, 186.4, -296.6, 0.5, M.slab, 10);   // inverter room
  box(sf, 150, -306, 160, -298, 7, M.steelDark); for (let x = 151; x < 160; x += 1.5) box(sf, x - .2, -306.6, x + .2, -297.4, 6, M.steel);   // transformer
  cyl(sf, 140, -299, 3, 6, M.tarpGreen, 0, 14);                                                     // washing-water tank
  // v29: free-range hens under the panels — mobile A-frame coops between the rows, feeders + drinkers, poultry house with an egg room
  const rh = rng(91);
  [[40, 1], [100, 3], [160, 5], [70, 7], [130, 9]].forEach(([x, i]) => {
    const y = -585 + i * 26.5 + 13.25;
    box(sf, x - 5, y - 3.6, x + 5, y + 3.6, 0.5, M.wood, 0); box(sf, x - 4.6, y - 3.2, x + 4.6, y + 3.2, 3, M.wood, 0.5);
    const rs = 3.9, rh2 = 2.1, ra = Math.atan2(rh2, rs), rl = Math.hypot(rs, rh2) + .15;                // two sheets that meet at the ridge, boarded gables under them
    [-1, 1].forEach(k => { const s = box(sf, x - 5.3, y - rl / 2, x + 5.3, y + rl / 2, 0.12, M.roof, 0); s.position.set(x, 3.5 + rh2 / 2, -(y + k * rs / 2)); s.rotation.x = -k * ra; }); box(sf, x - 5.4, y - .25, x + 5.4, y + .25, 0.14, M.steelDark, 3.5 + rh2);
    [-4.6, 4.4].forEach(d => { const G = new THREE.Shape([new THREE.Vector2(-3.2, 0), new THREE.Vector2(3.2, 0), new THREE.Vector2(0, 1.72)]), t = new THREE.Mesh(new THREE.ExtrudeGeometry(G, { depth: 0.2, bevelEnabled: false }), M.wood); t.position.set(x + d, 3.5, -y); t.rotation.y = Math.PI / 2; t.castShadow = true; sf.add(t); });
    box(sf, x + 4.55, y - .7, x + 4.68, y + .7, 1.7, M.darkMetal, 1.5); box(sf, x + 4.6, y + .75, x + 4.75, y + 2.1, 1.7, M.wood, 1.5);                    // the hatch, its door slid open
    strut(sf, [x + 4.7, y, 1.5], [x + 8, y, 0.15], 0.14, M.wood).scale.z = 9; for (let k = 1; k < 6; k++) box(sf, x + 4.7 + k * .55, y - .6, x + 4.8 + k * .55, y + .6, 0.1, M.steelDark, 1.52 - k * .225);   // ramp with cleats
    cyl(sf, x - 12, y, 0.8, 1.6, M.steelBlue, 0, 10); cyl(sf, x + 13, y + 1, 0.75, 0.18, M.trimRed, 0.05, 14); cyl(sf, x + 13, y + 1, 0.42, 0.95, M.whitePaint, 0.2, 12, 0.36); cyl(sf, x + 13, y + 1, 0.2, 0.2, M.trimRed, 1.15, 8);   // feeder; drinker: a jar on its tray
    for (let k = 0; k < 14; k++) { const a = rh() * Math.PI * 2, d = k < 7 ? 1.6 + rh() * 2.6 : 7 + rh() * 8, cx = k < 7 ? x - 12 : x; place(sf, 'hen', cx + d * Math.cos(a), y + d * Math.sin(a), 0.1, { variant: k === 13 ? 'rooster' : k % 3 ? 'pecking' : 'hen', heading: rh() * 6.3 }); }   // half of them round the feeder
  });
  box(sf, 10, -309, 56, -297, 9, M.cladWhite); box(sf, 9.5, -309.5, 56.5, -296.5, 0.5, M.roof, 9); box(sf, 28, -309.2, 34, -308.9, 7, M.steelDark, 0.2);
  person(sf, 86.4, -488, 0.1, M.kurta, false, { model: 'woman', variant: 'carrying', heading: face(86.4, -488, 88, -492) }); person(sf, 31, -312.4, 0.1, M.kurta, false, { model: 'woman', variant: 'walking', heading: 0, seed: 2, idle: 'hensS' });   // one brings feed, one goes for the eggs
  person(sf, 143.8, -302, 0.1, M.kurta2, false, { heading: face(143.8, -302, 140, -299) });
  label(sf, 'Free-range hens under the panels', 97.5, -520, 10, '', 2);
  label(sf, 'Poultry house · egg room', 33, -303, 12, '', 2);
  footpath(sf, { x1: 190, y1: BACK.roadEndS, x2: 195, y2: T.y - T.R - 2 }, ['E'], FOOTPATH_CARD); footpath(sf, { x1: 190, y1: T.y + T.R + 2, x2: 195, y2: -290 }, ['E'], FOOTPATH_CARD);   // v45: broken by the roundabout                     // v37 (Saad): along the main road to the turning circle
  weld(sf, BM().fence);
  tag(sf, S, SOLAR_CARD);
  label(sf, 'Solar farm · ≈630 kWp + hens', 97.5, -450, 15, 'major', 1);
}
export function fenceRun(parent, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const pg = new THREE.PlaneGeometry(L, 7); const m = new THREE.Mesh(pg, BM().fence); m.position.set((a[0] + b[0]) / 2, 3.5, -(a[1] + b[1]) / 2); m.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); m.userData.keep = true; parent.add(m);
  const n = Math.max(1, Math.round(L / 10));
  for (let i = 0; i <= n; i++) { const t = i / n; const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; box(parent, x - .2, y - .2, x + .2, y + .2, 7.5, M.steelDark); }
}

// ---------- gate on the second street (houses + farms), with its sign; v40: in both land modes (was part of the smart farms) ----------
function farmsGate(on) {
  const gg = new THREE.Group(); gg.name = 'farmsGate'; on.add(gg);
  [-358, -334].forEach(y => { box(gg, 438.6, y - 1.4, 441.4, y + 1.4, 11, M.brick); box(gg, 438.3, y - 1.7, 441.7, y + 1.7, 0.7, M.plaster, 11); });
  const fs = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.2), BM().farmSign); fs.position.copy(P(440.8, -346, 9.6)); fs.rotation.y = Math.PI / 2; gg.add(fs);
  box(gg, 439.3, -357, 440.7, -335, 1.2, M.plaster, 8.4);
  slidingGate(gg, 'y', 440, -356.6, -335.4, -2.0, -1);                                                           // v32: sliding gate, parks inside along the wall to the south
  tag(gg, null, GATE2_CARD);
}

// ---------- block 5: smart farms (replaces the staff colony of the 4 Dec sketch) ----------
function smartFarms(on) {
  const F = BACK.farms;
  const sm = new THREE.Group(); sm.name = 'smartFarms'; sm.userData.superOnly = true; on.add(sm);
  slabR(sm, F, 0.18, M.grass, -0.05);
  [[326, -604, 336, -358], [222, -464, 438, -452], [222, -556, 438, -548]].forEach(([a, b, c, d]) => slab(sm, [[a, b], [c, b], [c, d], [a, d]], 0.25, M.gravel));
  // two smart greenhouses (gutter-connected, 4 spans each, fan-pad cooled), 6 high tunnels, packhouse + cold room, control room, water
  // v45: greenhouse A shortened at its west end to clear the roundabout; v48: in Ultra the roundabout sits 18.5 ft further east (on its
  // main road), so there greenhouse A is 3 spans (x 262–326)
  const sA = new THREE.Group(); sA.name = 'greenhouseA'; sA.userData.ultraOff = true; sm.add(sA);
  const uA = new THREE.Group(); uA.name = 'greenhouseAUltra'; uA.userData.ultraOnly = true; sm.add(uA);
  slab(sA, [[242, -372], [438, -372], [438, -363.4], [242, -363.4]], 0.25, M.gravel); slab(uA, [[260, -372], [438, -372], [438, -363.4], [260, -363.4]], 0.25, M.gravel);
  const gA = greenhouse(sA, { x1: 244, y1: -452, x2: 326, y2: -372 }, 4, 'tomato');
  greenhouse(uA, { x1: 262, y1: -452, x2: 326, y2: -372 }, 3, 'tomato');
  const gB = greenhouse(sm, { x1: 336, y1: -452, x2: 434, y2: -372 }, 4, 'mixed');
  for (let i = 0; i < 4; i++) highTunnel(sm, 233 + i * 34.5 + 12, -536, -464 - 2, ['capsicum', 'cucumber', 'strawberry', 'chilli'][i]);   // v29: 4 (was 6); v35: 70 ft (south ends 10 ft back for the turning circle)
  farmerHome(sm); cowShed(sm);
  // packhouse + cold room
  // v35: packhouse + control room moved east so the turning circle fits at the end of the main road; loading apron off the circle
  slab(sm, [[246, -568], [305, -568], [305, -556], [246, -556]], 0.28, M.concrete);
  box(sm, 250, -600, 304, -568, 14, M.cladWhite); box(sm, 249.5, -600.5, 304.5, -567.5, 0.6, M.slab, 14);
  shutter(sm, 264, -568, 'N', 10, 10, true); box(sm, 284, -568, 290, -567.75, 8, M.steelDark, 0.3);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), BM().packSign); ps.position.copy(P(277, -567.7, 12)); sm.add(ps);
  solarArray(sm, 277, -584, 15.6, 48, 22, 0.15, 0);
  for (let k = 0; k < 3; k++) box(sm, 294 + k * 3, -601.5, 296 + k * 3, -600, 3, M.whitePaint, 4);     // cold-room condensers
  // control room (climate + fertigation computer) with the RO + fertigation skid on its north side; reservoir, weather station, compost
  box(sm, 307, -598, 325, -576, 10, M.brick); box(sm, 306.6, -598.4, 325.4, -575.6, 0.5, M.slab, 10);
  box(sm, 309, -576, 323, -575.8, 5, M.glass, 3); box(sm, 313, -575.8, 319, -575.7, 2.4, BM().screen, 4.5);
  cyl(sm, 322, -587, 0.2, 9, M.steel, 10.5, 6);
  box(sm, 308, -573.5, 316, -567, 5, M.steelBlue); [[318.5, -570], [321.2, -570], [323.9, -570]].forEach(([x, y], k) => cyl(sm, x, y, 1.1, 4, [M.whitePaint, M.tarpGreen, M.steelBlue][k], 0, 12));
  basin(sm, 352, -584, 14, 6, M.concrete, M.water, 0, 40);
  cyl(sm, 378, -580, 0.25, 18, M.steel, 0, 8); box(sm, 375, -580.2, 381, -579.8, 0.2, M.steel, 16); box(sm, 380.4, -581, 381.6, -579, 1.2, M.whitePaint, 14);
  cyl(sm, 375, -580, 0.6, 0.6, M.whitePaint, 16.2, 8); box(sm, 377.2, -579.2, 378.8, -578.2, 1.8, M.solar, 10);
  for (let k = 0; k < 4; k++) { box(sm, 394 + k * 11, -600, 403 + k * 11, -576, 2.5, M.wood, 0.2); box(sm, 394.4 + k * 11, -599.6, 402.6 + k * 11, -576.4, 0.4, M.bedSoil, 2.4); }
  person(sm, 331, -500, 0.25, M.kurta, false, { variant: 'walking', heading: 0, walk: { a: [331, -540], b: [331, -468], speed: 4 } });
  car(sm, 280, -562, Math.PI / 2, 0xffffff, { variant: 'pickup' }); person(sm, 291.4, -562.6, 0.28, M.kurta, true, { variant: 'carrying', heading: Math.PI / 2 }); chat(sm, 262, -560, 259.4, -561, 0.28);   // loading the pickup
  decal(sm, 236, -562, 8, 30, 'tracks', Math.PI / 2, 0.28); decal(sm, 300, -560, 10, 8, 'dust', 0, 0.28);
  tag(sm, F, FARMS_CARD);
  label(sm, 'Smart farms', 330, -412, 28, 'major', 1);
  label(sm, 'Smart greenhouse A · tomatoes', 290, -440, 22, '', 2);
  label(sm, 'Smart greenhouse B · cucumber + lettuce', 385, -440, 22, '', 2);
  label(sm, 'High tunnels · 4', 300, -506, 16, '', 2);
  label(sm, 'Packhouse + cold room', 277, -584, 22, '', 2);
  label(sm, 'Control room · fertigation', 316, -587, 14, '', 2);
  return [gA, gB];
}

// v29: the farmer's house, moved here from the east block (walled rural house, rooms facing south over a courtyard)
export function farmerHome(sm) {
  const h = new THREE.Group(); h.name = 'farmerHome'; sm.add(h);
  const R = { x1: 390, y1: -502, x2: 437, y2: -466 };
  slab(h, [[R.x1, R.y1], [R.x2, R.y1], [R.x2, R.y2], [R.x1, R.y2]], 0.3, M.soil);
  [[[390, -502], [437, -502]], [[437, -502], [437, -466]], [[390, -466], [437, -466]], [[390, -466], [390, -480]], [[390, -490], [390, -502]]].forEach(([a, b]) => { segBox(h, a, b, 0.9, 7, M.brick); segBox(h, a, b, 1.2, 0.4, M.plaster, 7); });
  const gl = box(h, 389.6, -490, 390.2, -480, 6, M.steelGreen, 0.2); gl.rotation.y = 0.0;
  box(h, 398, -480, 436, -467, 11, M.plaster); box(h, 397.5, -486.5, 436.5, -466.6, 0.6, M.slab, 11);
  [400, 412, 424, 435].forEach(x => box(h, x - .4, -486.2, x + .4, -485.4, 11, M.plaster));
  [[402, 406], [416, 420], [428, 432]].forEach(([a, b]) => box(h, a, -480.25, b, -480, 7, M.wood, 0.3));
  waterTank(h, 430, -473, 11.6);
  box(h, 392, -500, 399, -493, 8, M.brick); box(h, 391.7, -500.3, 399.3, -492.7, 0.4, M.slab, 8); cyl(h, 393.5, -498.5, 0.7, 5, M.brick, 8.4, 8);   // kitchen + chulha chimney
  cyl(h, 404, -497, 1.5, 3, M.brick, 0.3, 14); cyl(h, 404, -497, 1.1, 0.1, M.steelDark, 3.3, 14);                                              // tandoor
  place(h, 'charpai', 416, -496, 0.3, { variant: 'with bedding', heading: Math.PI / 2 }); place(h, 'motorbike', 394.6, -473.5, 0.3, { variant: 'with milk cans' });
  [[400, -487.6], [424, -487.6]].forEach(([x, y], i) => place(h, 'shrub', x, y, 0.3, { variant: 'potted plant', heading: i * 2, scale: 0.7 })); [[409, -500], [411, -498.6], [427, -499], [402, -491]].forEach(([x, y], i) => place(h, 'hen', x, y, 0.3, { variant: i % 2 ? 'hen' : 'pecking', heading: i * 1.7 }));
  cyl(h, 433, -496, 0.25, 4, M.steelGreen, 0.3, 8); box(h, 432.4, -496.6, 435.6, -495.4, 0.3, M.steelGreen, 3.8);                         // hand pump
  trees(h, [[422, -494, 0.42, 0]], 61);
  person(h, 406.2, -494.4, 0.3, M.kurta, false, { model: 'woman', variant: 'standing', heading: face(406.2, -494.4, 404, -497) }); person(h, 415.2, -496, 0.3, M.kurta, false, { variant: 'sitting', heading: Math.PI / 2, seed: 2 });   // she bakes, he keeps her company
  tag(h, R, FARMER_CARD);
  label(h, 'Farmer residence', 414, -484, 15, '', 1);
}
// v29: cow + buffalo shed (moved here with the farmer): open-fronted, back wall on the north, fenced dry lot, goat pen
export function cowShed(sm) {
  const c = new THREE.Group(); c.name = 'cowShed'; sm.add(c);
  const R = { x1: 368, y1: -548, x2: 437, y2: -506 };
  slab(c, [[R.x1, R.y1], [R.x2, R.y1], [R.x2, R.y2], [R.x1, R.y2]], 0.3, M.soil);
  slab(c, [[370, -526], [436, -526], [436, -508], [370, -508]], 0.4, M.concrete);
  box(c, 370, -509, 436, -508, 9, M.brick);
  [371, 382, 393, 404, 415, 426, 435].forEach(x => box(c, x - .3, -526.3, x + .3, -525.7, 9.5, M.steel));
  const rf = box(c, 369, -527, 437, -507.5, 0.35, M.roof, 9.8); rf.rotation.x = -0.05;
  box(c, 372, -511.5, 420, -509.5, 2.2, M.concrete, 0.4);                                                   // manger
  box(c, 421.6, -526, 422.2, -509, 4, M.brick, 0.4); box(c, 424, -520, 435, -512, 2, M.wood, 0.4);             // goat pen + raised platform
  // fenced dry lot with a gate onto the path
  [[[369, -546], [437, -546]], [[369, -546], [369, -526]], [[437, -546], [437, -526]]].forEach(([a, b]) => { segBox(c, a, b, 0.25, 0.3, M.wood, 2.2); segBox(c, a, b, 0.25, 0.3, M.wood, 3.6); });
  for (let x = 369; x <= 437; x += 8) { if (x > 395 && x < 410) continue; box(c, x - .2, -546.2, x + .2, -545.8, 4.2, M.wood); }
  trough(c, 380, -541, 392, -538.6, 1.8, M.concrete, M.water, 0.3);    // water trough
  box(c, 426, -544, 435, -533, 4, M.straw, 0.3); box(c, 371, -545, 378, -539, 2, M.bedSoil, 0.3);              // toori heap, dung heap
  // four at the manger, one drinking, one lying in the lot; the goats have the pen and its platform
  [['buffalo', 'standing', 378, -517, 0.4, 0], ['cow', 'standing', 389, -516.6, 0.4, 0.06], ['cow', 'standing', 400, -516.8, 0.4, -0.05, 2], ['buffalo', 'standing', 411, -517.2, 0.4, 0.08], ['cow', 'standing', 387, -534.9, 0.3, Math.PI], ['buffalo', 'lying', 407, -537, 0.3, 2.2],
    ['goat', 'standing', 427, -516, 2.4, 0.4], ['goat', 'standing', 432, -513.6, 2.4, 2.6], ['goat', 'kid', 429, -523.4, 0.4, 1.8], ['goat', 'kid', 432, -522.6, 0.4, 0.6]].forEach(([m, variant, x, y, z, heading, seed]) => place(c, m, x, y, z, { variant, heading, seed }));
  person(c, 374.5, -535.6, 0.3, M.kurta, true, { variant: 'shovelling', heading: Math.PI });
  tag(c, R, COWSHED_CARD);
  label(c, 'Cow + buffalo shed', 403, -527, 14, '', 1);
}

// gutter-connected multi-span greenhouse: arched film roofs (ridges north–south), film walls, steel posts + gutters, cooling pads on
// the north end, exhaust fans on the south end, crops inside
export function greenhouse(parent, r, spans, crop) {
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
  // crops: catalogue patches, 4 rows each, stretched to the rows (4.2 ft apart) and to the height of plants on strings
  const Y1 = r.y1 + 6, Y2 = r.y2 - 7, CY = (Y1 + Y2) / 2, half = crop === 'mixed', xE = half ? (r.x1 + r.x2) / 2 : r.x2 - 1, benches = [], rnd = rng(6);
  const nx = Math.round((xE - r.x1 - 1) / 16.8), ny = Math.round((Y2 - Y1) / 15), dx = (xE - r.x1 - 1) / nx, dy = (Y2 - Y1) / ny;
  for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) place(g, 'vegetables', r.x1 + 1 + (i + 0.5) * dx, Y1 + (k + 0.5) * dy, 0.15, { variant: half ? 'okra' : 'tomato', heading: (i + k) % 2 ? Math.PI : 0, scale: [dx / 10, 1.6, dy / 10] });
  if (crop === 'mixed') {                                                                           // NFT hydroponic lettuce benches in the east half
    const xm = (r.x1 + r.x2) / 2 + 2;
    for (let bx = xm; bx + 7 < r.x2 - 1; bx += 9.5) {
      box(g, bx, Y1, bx + 7, Y2, 0.3, M.steel, 2.6);
      for (let c = 0; c < 6; c++) { const x = bx + 0.6 + c * 1.15; box(g, x - .25, Y1, x + .25, Y2, 0.35, M.whitePaint, 2.9, false); for (let y = Y1 + .5; y < Y2; y += 1.25) benches.push([x, y, 3.3, 0.42, 0.3, 0.42, rnd() < .5 ? '#8cc152' : '#6fae45']); }
      [Y1 + 2, CY, Y2 - 2].forEach(y => box(g, bx + 0.5, y - .2, bx + 6.5, y + .2, 2.6, M.steelDark, 0));
    }
  }
  plants(g, benches, 'ball');
  // sensors (temperature / humidity / CO2 boxes on posts) + a worker
  [[r.x1 + w * 0.5, cy + 15], [r.x1 + w * 2.5, cy - 15], [r.x2 - w * 0.5, cy + 5]].forEach(([x, y]) => { box(g, x - .1, y - .1, x + .1, y + .1, 6, M.steel); box(g, x - .5, y - .3, x + .5, y + .3, 0.8, M.whitePaint, 6); });
  person(g, r.x1 + 1 + dx, cy, 0.3, M.kurta, false, { model: 'woman', variant: 'standing', heading: Math.PI / 2, near: true });
  weld(g, film);
  return g;
}

// walk-in high tunnel (24 ft wide, 12 ft high), ridge north–south, mulched beds inside
export function highTunnel(parent, cx, y1, y2, name) {
  const g = new THREE.Group(); parent.add(g);
  const L = y2 - y1, cy = (y1 + y2) / 2, film = BM().film;
  const tg = new THREE.CylinderGeometry(12, 12, L, 18, 1, true, -Math.PI / 2, Math.PI); tg.rotateX(-Math.PI / 2);
  const t = new THREE.Mesh(tg, film); t.position.copy(P(cx, cy, 0.2)); t.renderOrder = 4; t.userData.keep = true; g.add(t);
  const hg = new THREE.CircleGeometry(12, 18, 0, Math.PI);
  [y1, y2].forEach(y => { const e = new THREE.Mesh(hg, film); e.position.copy(P(cx, y, 0.2)); e.renderOrder = 4; e.userData.keep = true; g.add(e); });
  for (let y = y1; y <= y2 + 0.1; y += 12) { const h = new THREE.Mesh(new THREE.TorusGeometry(12, 0.1, 4, 14, Math.PI), M.steel); h.position.copy(P(cx, y, 0.2)); g.add(h); }
  box(g, cx - 2, y2 - 0.1, cx + 2, y2 + 0.1, 7, M.steelGreen, 0.2);                                   // door (north end)
  const n = Math.round((L - 5) / 10), d = (L - 5) / n, fruit = fruits();
  for (let i = 0; i < n; i++) [-5, 5].forEach(dx => crop(g, name, cx + dx, y1 + 2.5 + (i + 0.5) * d, 0.15, d, fruit, { turn: i % 2 }));
  pick(g, fruit);
  weld(g, film);
  return g;
}

// ---------- v40: Extended Land (cut at the red line) ----------
const LAND_EXT_CARD = {
  name: 'Land behind the mill · Extended Land (to the red line)', status: 'review', size: '440 × 394 ft', area: '≈173,400 sq ft ≈ 4.0 acres (≈32 kanal)', round: 40,
  notes: 'v40 (Saad): the land behind cut at the red line, ≈394 ft deep instead of 608 (the full plot is now “Super Extended Land”). Same as Super Extended Land from the compound down to the second street: south wall opened, back gate + weighbridge 2, solar shed + QC lab, trolley lane, wheat silos, flour truck bays, staff flats, the houses + guard post, footpaths on the second street. Different: no solar farm (and so no hens); the drying floor is 165 ft long (v44: 185 ft wide, all the drying, with the paddy godown in the compound where the drying yard was), with a 24 ft lane across its south end (v41); south of that lane, behind a hedge, the old solar block’s north part becomes the smart farm (1 greenhouse, 5 high tunnels, packhouse + cold room, control room + fertigation, reservoir, compost, the cow shed + farmer’s house); the main road ends in a roundabout (chowk) where it meets the second street, which also lets vehicles turn round; south of the second street, a green belt along the wall. A new south wall stands on the red line. v42 (Saad): the staff flats sit 20 ft further east (shorter play area); no hedge at the roundabout. v44 (Saad): 6 houses — the one by the main road and the roundabout is taken out (corner garden), the one by the guard post stays.',
  finance: {
    rows: [
      ['Land value (FBR 2024, Mangowal Gharbi)', 'Rs 11–14.7 cr at the residential rate (Rs 634–846 per sq ft) · ≈ Rs 29 cr at the industrial rate (Rs 1,691)'],
      ['— farmland price', 'usually below these; get local quotes'],
      ['Build cost on the land behind', 'Rs 20–31 cr over several years, plus the land'],
      ['— roads, walls (south wall on the red line), south wall taken down on the rice side', 'Rs 1.7–3.0 cr'],
      ['— roundabout (chowk) with fountain', 'Rs 0.12–0.25 cr'],
      ['— back gate + weighbridge 2', 'Rs 0.6–1.05 cr'],
      ['— drying floor 185 × 165 ft (all the drying, v44) + lane along its south end + belt to the saila', 'Rs 1.2–2.25 cr'],
      ['— wheat silos + intake + bridge conveyor', 'Rs 5–8 cr'],
      ['— QC lab + solar shed moved from the east block', 'Rs 0.6–1.1 cr'],
      ['— flour truck bays + yard', 'Rs 1.1–2.0 cr'],
      ['— staff flats + courtyard', 'Rs 3.6–4.65 cr'],
      ['— 6 houses + corner garden by the roundabout + guard post at their gate (v44)', 'Rs 4.4–6.2 cr'],
      ['— footpaths on the second street', 'Rs 0.06–0.1 cr'],
      ['— smart farm on the rice side', 'Rs 1.05–1.9 cr'],
      ['— farmer residence + cow shed', 'Rs 0.3–0.55 cr'],
      ['— green belt', 'Rs 0.03–0.06 cr'],
      ['Compared with Super Extended Land', '≈ 2.1 acres less land (≈ Rs 6–8 cr less at the residential rate) and ≈ Rs 5.8–8 cr less to build; no solar farm (≈ Rs 2.2–3.0 cr a year of power it would have saved), ≈13,900 sq ft less drying floor (v44: the same ≈2,800 t godown in the compound in both), one greenhouse and one high tunnel fewer (v48: the same 6 houses + corner garden in both)'],
      ['Returns that can be counted', 'smart farm ≈ Rs 0.15–0.35 cr/yr · storage lets you buy more at harvest prices'],
    ],
    note: 'Planning estimates at Dec 2026 prices (±40 % until quotations). Inside the compound, Extended Land is the same as Super Extended Land (head office + family apartment, flour mill front, mill front lawn + mosque, and since v44 the ≈2,800 t paddy godown where the drying yard was).',
  },
};

const DRY_EXT_CARD = {
  name: 'Drying floor · all the drying (Extended Land)', status: 'new', size: '185 × 165 ft', area: '≈30,500 sq ft', round: 44,
  notes: 'v44 (Saad): all the drying moves here and the paddy godown moves into the compound, where the drying yard was, “this keeps the front of the compound clean”. The floor takes the old godown’s strip as well as the old floor, from the grass strip by the west wall to the main road, 165 ft long (v41) with the lane along its south end. Concrete, drains on both long edges. Trolleys tip from the main road, the north lane and the south lane; dried paddy goes into the tipping pit at the north edge and up the belt straight to the saila, or is bagged and trucked up the main road to the godown in the compound. Less drying than before (the yard by the paddy store was ≈27,930 sq ft): ≈30,500 sq ft instead of ≈41,000; Super Extended Land has ≈44,400.',
  storage: { capacity: '≈ 50–80 t of wet paddy a day', rows: [['Drying capacity', '≈ 50–80 t of wet paddy per sunny day (spread 3–5 cm deep)'], ['Before v44', '≈ 41,000 sq ft of drying (yard + floor)']] },
  finance: { rows: [['Build cost', 'Rs 0.92–1.68 cr'], ['— ≈30,500 sq ft heavy concrete @ Rs 300–550, drains', 'Rs 0.92–1.68 cr']], note: NOTE } };
const LANE_EXT_CARD = {
  name: 'Lane along the drying floor’s south edge (Extended Land)', status: 'new', size: '24 × 195 ft', area: '≈4,700 sq ft', round: 44,
  notes: 'v41 (Saad): a 24 ft concrete lane from the main road across the south end, first so trucks could reach the godown’s south door. v44: the godown moved into the compound, so the lane now lets trolleys reach the drying floor from the south and tip along its whole width, and lets trucks loop round the floor. The smart farm starts behind a hedge 4 ft south of the lane, with a gate onto it.',
  finance: { rows: [['Build cost', 'Rs 0.14–0.26 cr'], ['— ≈4,700 sq ft heavy concrete @ Rs 300–550, kerb', 'Rs 0.14–0.26 cr']], note: NOTE } };
const ROUND_CARD = {
  name: 'Roundabout (chowk) · main road × second street', status: 'new', size: '64 ft across (32 ft outer radius) · island 20 ft', area: '≈3,200 sq ft of paving', round: 45,
  notes: 'v40 (Saad): in Extended Land the turning circle moved up to where the main road meets the second street and became a roundabout (chowk) joining the two: traffic from the main gate and from the houses + farms gate goes round it clockwise (keep left), and anything that drove down the main road can turn back. v45 (Saad): Super Extended Land has it in the same place — the v35 turning circle at the end of the main road is gone; the main road carries on south of the roundabout to the solar farm’s gate and the packhouse and ends at the packhouse apron (made longer as a turning bay); the solar fence follows the roundabout 3 ft off its edge and greenhouse A is 18 ft shorter. 32 ft outer radius (fits vans, tractor-trolleys and the flour and rice trucks using the cobbled apron); a planted island with a small fountain and a ring of flowers; two street lights. v42 (Saad): no hedge round it, so it reads as open road all round. The footpaths on the second street start where it ends.',
  finance: { rows: [['Build cost', 'Rs 0.12–0.25 cr'], ['— paving ≈3,200 sq ft @ Rs 300–550', 'Rs 0.1–0.18 cr'], ['— kerbs, island, fountain + pump, flowers, 2 lights', 'Rs 0.02–0.06 cr']], note: NOTE } };
const FARM_W_CARD = {
  name: 'Smart farm on the rice side · Extended Land', status: 'new', size: '195 × ≈176 ft (behind a hedge south of the godown’s truck lane)', area: '≈33,000 sq ft (≈0.76 acre)', round: 41,
  notes: 'v40 (Saad): with no solar farm and a shorter godown in Extended Land, the strip the godown gives up and the north part of the old solar block become the smart farm (the farm south of the second street is beyond the red line). v41 (Saad): it no longer runs up to the godown — it starts behind a hedge (gate onto the truck lane) 4 ft south of the 24 ft lane across the godown’s south end. North of a 10 ft farm road off the main road: 5 high tunnels (capsicum, cucumber, strawberries, chillies; 24 × 40 ft; were 3 × 70 ft against the godown). South of it: one smart greenhouse (4 spans, 100 × 71 ft, fan + pad cooling, tomatoes on coco slabs, sensors), the packhouse + cold room on the farm road (vans load from the road; panels on its roof), the control room with the RO + fertigation skid, a reservoir and a weather mast; along the south wall, compost beds, the cow + buffalo shed and the farmer’s house. v42 (Saad): no hedge where it meets the roundabout.',
  finance: { rows: [['Build cost', 'Rs 1.05–1.9 cr'], ['— smart greenhouse ≈7,100 sq ft', 'Rs 0.4–0.67 cr'], ['— 5 high tunnels (24 × 40 ft)', 'Rs 0.11–0.23 cr'], ['— packhouse + cold room', 'Rs 0.3–0.55 cr'], ['— control room, RO + fertigation, sensors', 'Rs 0.15–0.25 cr'], ['— reservoir, weather mast, compost, farm road', 'Rs 0.1–0.18 cr'], ['Farmer’s house + cow shed', 'on their own cards (Rs 0.3–0.55 cr)'], ['Returns', '≈ Rs 0.15–0.35 cr a year (one greenhouse + 3 tunnels)']], note: NOTE } };
const GREEN_BELT_CARD = {
  name: 'Green belt (south of the second street) · Extended Land', status: 'option', size: '≈193 × 30 ft', area: '≈5,800 sq ft', round: 40,
  notes: 'v40: in Extended Land the land stops at the red line, so south of the second street there is only a ≈30 ft strip left before the wall. Guess: a green belt — grass, a row of trees along the wall, a walking path and benches facing the houses. It could instead take ≈15 visitors’ cars for the houses (nose-in off the street), or the farmer’s house if the rice-side farm needs the room.',
  finance: { rows: [['Build cost', 'Rs 0.03–0.06 cr'], ['— grass, trees, path, 3 benches', 'Rs 0.03–0.06 cr']], note: NOTE } };
const GATE2_CARD = {
  name: 'Houses + farms gate (second street)', status: 'new', size: '24 ft sliding gate between brick pillars', round: 40,
  notes: 'The gate where the second street meets the existing village street: a motorised sliding gate that parks inside along the wall, brick pillars with a “STAFF HOUSES · SMART FARMS” board. The guard post and the boom barrier stand just inside (v36). Same in Extended and Super Extended Land.',
  finance: { rows: [['Build cost', 'in “Roads + walls” and the guard post’s card']], note: NOTE } };

// ---------- cards ----------
const LAND_CARD = {
  name: 'Land behind the mill · Super Extended Land', status: 'review', size: '440 × 608 ft', area: '≈267,500 sq ft ≈ 6.1 acres (≈49 kanal)', round: 40,
  notes: 'v40 (Saad): this was “Extended Land”; it is now “Super Extended Land”, and “Extended Land” is the same land cut at the red line (≈394 ft deep, no solar farm, ≈2,000 t godown, smart farm on the rice side, a roundabout). Super Extended Land: the fields directly behind (south of) the compound’s south wall, the same width as the compound, measured on the Google Maps screenshot against its 50 m scale bar (the solar shed checks out at 138 ft). Today: about 10 separate fields, so probably several owners. Farmland on the west and south, a street grid with houses on the east. Switch between “Current Land” (the original vision), “Extended Land” and “Super Extended Land” at the top of the menu. Access: the main road carries on from the south wall to the far end (the old weighbridge at its end is removed and weighing moves to weighbridge 2 at the back gate), and two links join the village streets that already end at the east edge. Blocks: (0) the compound’s south wall taken down from the west corner to the main road (v33), so the rice mill and the godown share one yard; (1) back gate (sliding gate) + weighbridge 2, the solar shed moved from the east block with the QC lab under it, the trolley waiting lane in front of the silos; (2) rice side: the drying floor (v44: all the drying, on the old godown’s strip + the old floor; the paddy godown now stands in the compound where the drying yard was) + belt to the saila; (3) flour side: 4 wheat silos, 12 truck bays, a wall, the staff flats (moved from the mill front) with a courtyard and play area, then 6 houses on the second street (v48: the one by the roundabout is a corner garden, as in Extended Land) with a guard post and boom at their gate (v36), footpaths on both sides of that street (v37); (4) solar farm ≈630 kWp with free-range hens; v45 (Saad): the roundabout (chowk) where the main road meets the second street, as in Extended Land, instead of the v35 turning circle at the end of the main road — the main road carries on past it to the solar gate and ends at the packhouse apron, made longer as a turning bay; (5) smart farms (greenhouses + high tunnels) with the farmer’s house and a cow + buffalo shed. Inside the compound, Extended Land also turns the east block into a head office with the family apartment above it, a lawn and executive / VIP parking (v30: the lawn half as deep, the strip it gave up a lay-by in front of the flour mill), and the stores + flats block on the mill front into a lawn with a mosque and a drivers’ rest area. To check before buying: owners (fard / shajra), whether the eastern streets are public and wide enough for loaded trucks, and the district’s change-of-use approval for building on farmland.',
  finance: {
    rows: [
      ['Land value (FBR 2024, Mangowal Gharbi)', 'Rs 17–23 cr at the residential rate (Rs 634–846 per sq ft) · ≈ Rs 45 cr at the industrial rate (Rs 1,691)'],
      ['— farmland price', 'usually below these; get local quotes'],
      ['Build cost on the land behind', 'Rs 25.8–39 cr over several years, plus the land'],
      ['— roads, walls, south wall taken down on the rice side (old weighbridge pit filled)', 'Rs 2.1–3.6 cr'],
      ['— back gate + weighbridge 2 (the existing scale moved here)', 'Rs 0.6–1.05 cr'],
      ['— drying floor 185 × 240 ft (all the drying, v44) + belt to the saila', 'Rs 1.5–2.75 cr'],
      ['— wheat silos + intake + bridge conveyor', 'Rs 5–8 cr'],
      ['— QC lab (moved from the east block)', 'Rs 0.35–0.65 cr'],
      ['— solar shed moved from the east block, over the QC lab (v32)', 'Rs 0.25–0.45 cr'],
      ['— roundabout (chowk) at the second street, as in Extended Land (v45; was the turning circle at the end of the road)', 'Rs 0.12–0.25 cr'],
      ['— flour truck bays + yard', 'Rs 1.1–2.0 cr'],
      ['— staff flats (moved from the mill front) + courtyard', 'Rs 3.6–4.65 cr'],
      ['— 6 houses + corner garden by the roundabout (v48)', 'Rs 4.27–5.95 cr'],
      ['— footpaths: both sides of the second street + along the solar farm (v37)', 'Rs 0.1–0.16 cr'],
      ['— guard post + boom barrier at the houses + farms gate (v36)', 'Rs 0.14–0.23 cr'],
      ['— solar farm ≈630 kWp + hens', 'Rs 4.6–6.0 cr'],
      ['— smart farms', 'Rs 1.6–2.75 cr'],
      ['— farmer residence + cow shed', 'Rs 0.3–0.55 cr'],
      ['Inside the compound (Extended Land)', 'head office + family apartment Rs 17–25 cr + its grounds Rs 0.75–1.35 cr + flour mill front Rs 0.15–0.3 cr + mill front lawn Rs 0.07–0.14 cr + mosque Rs 0.6–1.0 cr + drivers’ rest area Rs 0.15–0.27 cr + paddy godown ≈2,800 t where the drying yard was, with its belt to the paddy store Rs 5.05–7.4 cr (v44) (≈ Rs 23.8–35.5 cr in all)'],
      ['Returns that can be counted', 'solar ≈ Rs 2.2–3.0 cr/yr if the mills use the power by day · smart farms ≈ Rs 0.25–0.55 cr/yr · eggs · storage lets you buy more at harvest prices'],
    ],
    note: 'Planning estimates at Dec 2026 prices (±40 % until quotations). Not built in Extended Land: the v13 head office + owners’ flats (Rs 5.8–7.7 cr), stores A + B (Rs 0.9–1.2 cr). Phase it: land + wall + road + back gate first, then the godown and drying floor before a paddy season, the silos before a wheat harvest, the solar after checking the bills, the head office, houses and farms after.',
  },
};

const DRY_CARD = {
  name: 'Drying floor · all the drying (Super Extended Land)', status: 'new', size: '185 × 240 ft', area: '≈44,400 sq ft', round: 44,
  notes: 'v44 (Saad): all the drying moves here and the paddy godown moves into the compound, where the drying yard was, so the front of the compound stays clean; “for super extended the drying floor would just increase more”. The floor takes the old godown’s strip as well as the old floor: 185 × 240 ft from the grass strip by the west wall to the main road, between the north and south lanes. Concrete, drains on both long edges. Trolleys tip from the main road and both lanes; dried paddy goes into the tipping pit at the north edge and up the belt straight to the saila, or is bagged and trucked up the main road to the godown in the compound. Off-season it is truck and trolley standing. ≈44,400 sq ft — about the same as the yard + floor before (≈46,900).',
  storage: { capacity: '≈ 70–115 t of wet paddy a day', rows: [['Drying capacity', '≈ 70–115 t of wet paddy per sunny day (spread 3–5 cm deep)'], ['Before v44', '≈ 46,900 sq ft of drying (yard + floor)']] },
  finance: { rows: [['Build cost', 'Rs 1.33–2.44 cr'], ['— ≈44,400 sq ft heavy concrete @ Rs 300–550, drains', 'Rs 1.33–2.44 cr']], note: NOTE } };
const BELT_CARD = {
  name: 'Paddy belt to the saila intake (v28)', status: 'new', size: '≈110 ft enclosed belt at 25 ft', round: 44,
  notes: 'v44: it now starts at a covered tipping pit on the drying floor’s north edge (the godown that fed it moved into the compound): dried paddy is pushed into the pit, a screw takes it to a 30 ft bucket elevator, and an enclosed belt gallery at 25 ft runs north over the back lane and up the west edge of the west lane (trucks pass under it), then drops by a chute into the saila plant’s short intake elevator. Trestles stand on the lane’s west edge, against the boiler house and the free saila strip. The paddy store’s belt (with the new godown’s cross belt) reaches the same elevator from the north.',
  finance: { rows: [['Build cost', 'Rs 0.15–0.3 cr'], ['— pit + canopy, screw, 30 ft elevator', 'Rs 0.05–0.1 cr'], ['— ≈110 ft enclosed belt on 3 trestles + chute', 'Rs 0.08–0.16 cr'], ['— motors, starters, wiring', 'Rs 0.02–0.04 cr']], note: NOTE } };
const SILO_CARD = {
  name: 'Wheat silos (land behind, v28)', status: 'new', size: '4 × 36 ft dia × 46 ft', area: '≈1,020 sq ft footprint each', round: ROUND,
  notes: 'Four galvanised steel silos in a row behind the flour mill, on ring foundations, with a top conveyor gallery at 57 ft and a 66 ft bucket elevator at the east end. Wheat trucks tip into a covered intake pit (with a grid) next to the elevator; a pre-cleaner cleans the wheat before it goes up. A conveyor bridge runs from the elevator head over the link road and the bran store into the flour mill’s cleaning floor. They replace the cramped 3-silo option in the strip by the branch road (≈3.75 ft side clearance there), which can stay a truck and storage strip. v32: moved 4 ft south so the trolley waiting lane fits in front of them, along the link road.',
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
  name: 'Flour truck bays + wall (land behind)', status: 'new', size: '12 bays · 15 × 40 ft', area: 'Yard + bays ≈31,000 sq ft', round: 29,
  notes: 'v29 (Extended Land): moved north, closer to the silos, so the staff flats fit behind them. Twelve bays (four today, in the strip by the branch road, which Extended Land clears) along the south of the flour yard, trucks reversed in so they drive out forwards; the yard in front (≈43 ft since v32, when the silos moved 4 ft south) is the turning space. The east edge stays clear as the lane to the wheat intake pit. A 9 ft brick wall stands right behind the bays; beyond it the staff flats and their courtyard, then the houses. Trucks reach the yard from the link road (back gate or the opening in the south wall).',
  finance: { rows: [['Build cost', 'Rs 1.1–2.0 cr'], ['— yard + bays ≈31,000 sq ft of heavy concrete @ Rs 300–550', 'Rs 0.95–1.7 cr'], ['— wheel stops, markings, lights', 'Rs 0.1–0.3 cr'], ['— wall behind the bays', 'in “Roads + walls”']], note: NOTE } };
const SOLAR_SHED_CARD = {
  name: 'Solar shed (moved from the east block) + QC lab under it · Extended Land', status: 'relocated', size: '140 × 40 ft', area: '≈5,600 sq ft', round: 32,
  notes: 'v32 (Saad): the existing solar shed that stood in the east block (taken down for the head office in Extended Land) is put up again here, over the old trolley lane in the gate strip, between the compound’s south wall and the link road. Same panels, 4 rows facing south; the rows sit a little closer than before (the strip is ≈44 ft deep, the old shed 54) so every panel fits. Underneath: the QC lab at the east end, right across the lane from weighbridge 2; shaded parking for 7 cars and the motorbikes of the gate, weighbridge and lab staff; the inverter room at the west end. The power feeds the flour mill next door. The trolleys now wait on the other side of the link, in front of the silos. Watch: in mid-winter (≈ Dec–Jan) the silos’ midday shadows reach the front rows, so output dips in those weeks; the wall and the flour mill are to the north and do not shade it. Capacity: as it is today (not recorded in the model; read it off the inverter plate).',
  finance: { rows: [['Build cost', 'Rs 0.25–0.45 cr (the panels are re-used)'], ['— new steel frame + foundations', 'Rs 0.15–0.25 cr'], ['— taking the panels down, moving, re-fixing, cabling, inverter room', 'Rs 0.08–0.16 cr'], ['— parking markings, lights', 'Rs 0.02–0.04 cr'], ['QC lab', 'on its own card (Rs 0.35–0.65 cr)']], note: NOTE } };
const QC_CARD = {
  name: 'Flour QC lab (under the solar shed, by weighbridge 2) · Extended Land', status: 'new', size: '48 × 24 ft', area: '≈1,150 sq ft', round: 32,
  notes: 'Moved from the east block (cleared for the head office). v32 (Saad): under the solar shed in the gate strip, on the north side of the link road where the trolleys used to wait, right across the lane from weighbridge 2. A grain probe on a post at the lane’s edge reaches over the scale, so every wheat (and paddy) load is sampled while it is weighed, before it is tipped. The panels shade its roof, so the lab stays cooler and the AC works less. Inside (Cut-away): instrument bench along the north wall (moisture, gluten, falling number, NIR, ash), wet bench with a sink, sample cabinet and oven, analyst desk. Door and canopy on the south, towards the weighbridge.',
  finance: { rows: [['Build cost', 'Rs 0.35–0.65 cr'], ['— building ≈1,150 sq ft', 'Rs 0.2–0.35 cr'], ['— grain probe over the weighbridge', 'Rs 0.05–0.1 cr'], ['— benches, fume hood, services (instruments moved from the old lab)', 'Rs 0.1–0.2 cr']], note: NOTE } };
const FLATS_CARD = {
  name: 'Staff flats (moved behind the flour mill) · Extended Land', status: 'new', size: '≈25.5 × 108.5 ft incl. stair core · G + 2 · long side east–west', area: '≈8,300 sq ft built (3 floors × ≈2,760)', round: 29,
  notes: 'Extended Land moves the staff flats here from the mill front (that block becomes a lawn, a mosque and a drivers’ rest area). Same building and rooms. Between the wall behind the flour truck bays (north) and the back wall of the houses on the second street (south); the gallery and every door face south onto a paved courtyard with benches and trees. Entrance from the main road through a gate in the west wall; the stair and the mosque room are at the east end, next to a play area with swings, a slide and a see-saw. v42 (Saad): in Extended Land the building sits 20 ft further east, so the play area is ≈72 ft long instead of ≈92 and the courtyard by the gate on the main road is wider (Super Extended Land unchanged). Ground: 4 bachelor rooms (16 beds), kitchen + eating, bathrooms + wuzu, mosque room (≈40–50, mihrab on its west wall). 1st floor: 7 staff rooms (14 beds) + bathrooms. 2nd floor: 4 family flats with their own kitchen and bath. Use Cut-away to look inside.',
  finance: { rows: [['Units', 'Ground: 4 bachelor rooms (16 beds), kitchen, bathrooms + wuzu, mosque room · 1st: 7 staff rooms (14 beds) · 2nd: 4 family flats'], ['Build cost', 'Rs 3.6–4.65 cr'], ['— the building (as at the mill front)', 'Rs 3.5–4.5 cr'], ['— courtyard paving, play area, gate', 'Rs 0.08–0.15 cr']], note: NOTE } };
const FARMER_CARD = {
  name: 'Farmer residence (moved to the farm block) · Extended Land', status: 'new', size: '47 × 36 ft walled plot', round: 40,
  notes: 'v40: the same house in both land modes — in the smart farm south of the second street (Super Extended Land), or along the south wall of the rice-side smart farm, next to the cow shed (Extended Land). The farmer’s house moves here with the farm (Extended Land clears the east block). A walled rural house: two rooms with a verandah facing south over the courtyard, a kitchen with a chulha and chimney, a tandoor, a hand pump, a charpai under a neem tree, a water tank on the roof. The gate opens onto the farm path; the cow + buffalo shed and the compost beds are next door, the smart farms and the high tunnels a few steps away.',
  finance: { rows: [['Build cost', 'Rs 0.15–0.3 cr'], ['— two rooms, verandah, kitchen, bath, boundary wall', 'Rs 0.15–0.3 cr']], note: NOTE } };
const COWSHED_CARD = {
  name: 'Cow + buffalo shed (farm block) · Extended Land', status: 'new', size: '69 × 42 ft incl. the dry lot', round: 40,
  notes: 'v40: the same shed in both land modes — next to the farmer’s house south of the second street (Super Extended Land), or along the south wall of the rice-side smart farm (Extended Land). The animals move here with the farmer. Open-fronted shed, ≈66 × 18 ft under a mono-pitch roof on steel posts, the 9 ft back wall on the north and the open side south for winter sun; concrete floor, a manger along the back wall. Room for ≈6 cows / buffaloes with calves, and ≈8–10 goats in a pen with a raised platform at the east end. A fenced dry lot in front with a water trough, the toori (wheat straw) heap and the dung heap; the dung goes to the compost beds next door and back onto the greenhouses and tunnels. Milk for the farmer and the staff flats.',
  finance: { rows: [['Build cost', 'Rs 0.15–0.25 cr'], ['— shed, floor, manger, pen, fence, trough', 'Rs 0.15–0.25 cr']], note: NOTE } };
const HOUSES_CARD = {
  name: 'Houses on the second street · 6 + corner garden', status: 'new', size: 'Plots of 27.5 × 52 ft (≈6.4 marla each)', area: '≈1,720 sq ft covered each (G+1)', round: 44,
  notes: 'A row of double-storey houses between the staff flats’ courtyard (behind their back wall) and the second street, facing south onto the street. Six, from the corner garden to the guard post: in Extended Land (v44, Saad) the house by the main road and the roundabout was taken out (its plot is a small corner garden) and the one next to the guard post stays (v42 had taken out the wrong end); v48 (Saad): Super Extended Land the same (it had seven). v36: there were eight; the plot at the east end, by the houses + farms gate, has the guard post. v37: a 5 ft footpath runs along their front, so the row moved 5 ft north; the back courtyard is a ≈3 ft light-and-air gap. Each: a 15 ft deep car porch and a small lawn behind a front wall and gate, drawing room, kitchen, lounge and one bedroom downstairs, two bedrooms and a front balcony upstairs, a stair room, water tank and a few solar panels on the roof. For staff families (managers, supervisors, engineers), or to rent out. Residents come in through the gate on the existing street, past the guard post and its boom.',
  finance: { rows: [['Build cost (6)', 'Rs 4.25–5.9 cr'], ['— 6 houses × ≈1,720 sq ft @ Rs 4,000–5,500', 'Rs 4.1–5.65 cr'], ['— plot walls, gates, street lights', 'Rs 0.15–0.25 cr']], note: NOTE } };
const CORNER_CARD = {
  name: 'Corner garden by the roundabout (was house 1)', status: 'new', size: '27.5 × 52 ft plot', area: '≈1,430 sq ft', round: 44,
  notes: 'v44 (Saad): in Extended Land the house by the main road and the roundabout is taken out; v48 (Saad): in Super Extended and Ultra Extended Land too. Guess for its plot: a small garden — lawn, two shade trees, a bench, flower beds — behind low hedges, so the corner stays open and drivers can see round the roundabout; a path from the footpath. It could take two or three visitors’ cars instead (they would back out right by the roundabout, so the garden is the safer guess). v42’s visitors’ parking by the guard post is gone: that plot has its house back.',
  finance: { rows: [['Build cost', 'Rs 0.01–0.03 cr'], ['— lawn, hedges, trees, bench, path, flower beds', 'Rs 0.01–0.03 cr']], note: NOTE } };
const GUARD_CARD = {
  name: 'Guard post at the houses + farms gate (v36)', status: 'new', size: 'Room + washroom 18 × 11 ft · on the old 8th house plot (27.5 × 52 ft since v37)', area: '≈200 sq ft covered', round: 36,
  notes: 'v36 (Saad): the 8th house, at the east end of the row next to the gate on the second street, is taken out; its plot is now a guard post, for the security guard only. A single-storey room (≈12 × 10 ft inside) and a washroom on a raised plinth, flat roof. Room: a bed, a desk with the CCTV monitor and the intercom to the houses, a steel locker, a ceiling fan and an AC point; a barred window and the door look onto the link road and the gate (sunshade over both), a small window through the boundary wall onto the village street so he sees who is outside before he opens, and a door + window to his yard behind. The motorised sliding gate is worked from the room. Washroom: WC, basin, geyser, ventilator with an exhaust fan. On the roof: water tank, 2 solar panels with a battery for the fan and lights in load-shedding, the AC unit. CCTV camera and a light on the gate corner. Just inside the gate, in front of his window, a boom barrier across the link road (shown down) with a painted stop line and a speed breaker, so every vehicle for the houses or the farms stops and is logged. v37: moved 5 ft north with the houses, behind the new footpath. The rest of the plot is his yard: grass, a neem tree with a charpai under it, his motorbike, a tap, a small steel gate in the front wall. Guess: the yard could later take 3–4 visitors’ cars instead, with a car gate in the front wall. v42: in Extended Land the plot west of it (house 7) is now visitors’ parking.',
  finance: { rows: [['Build cost', 'Rs 0.14–0.23 cr'], ['— room + washroom ≈200 sq ft (brick, RCC roof, tiles, fan, AC point, geyser, tank)', 'Rs 0.09–0.13 cr'], ['— motorised boom barrier, stop line, speed breaker', 'Rs 0.03–0.05 cr'], ['— 2 CCTV cameras + monitor, intercom to the houses, gate light, 2 panels + battery', 'Rs 0.01–0.03 cr'], ['— yard: front wall, small gate, paving, grass, tree', 'Rs 0.01–0.02 cr'], ['Compared with the 8th house', '≈ Rs 0.75–1.0 cr not spent']], note: NOTE } };
const SOLAR_CARD = {
  name: 'Solar farm + free-range hens · Super Extended Land', status: 'new', size: '195 × 318 ft · 11 rows', area: '≈62,000 sq ft (1.4 acres)', round: 29,
  notes: 'Ground-mounted solar on the south-west block, away from anything that shades it. v37: a 5 ft footpath runs along its main-road side; the fence on that side moved 1.6 ft in (no panels lost). 11 rows facing south at about 20°, two panels high (portrait), ≈990 × 650 W ≈ 640 kWp. v45 (Saad): the roundabout where the main road meets the second street takes the north-east corner — the fence follows it 3 ft off its edge, rows 9 + 10 end ≈11 ft short, and the gate moves to the main road south of the roundabout; the v35 turning circle at the south-east corner is gone, so those rows run full length again: ≈630 kWp. On a gravel bed inside a chain-link fence. Inverter room and transformer at the north end, a water tank for washing the panels. v29 (Extended Land, the farm in front is gone): free-range hens live under the panels — ≈1,000–1,200 laying hens, five mobile A-frame coops between the rows, feeders and drinkers, a poultry house with an egg room and feed store at the north end. The panels are raised (front edge ≈4 ft) so staff can walk under them; the hens keep the grass down, so no mowing; the panels shade them in the summer heat; the fence keeps dogs and foxes out; the manure goes to the compost beds. Solar only pays back fast if the mills use the power during the day: exports under net billing earn ≈ Rs 8–11 a unit against ≈ Rs 26–32 saved for a unit used. Size it against the mills’ electricity bills first.',
  finance: { rows: [['Build cost', 'Rs 4.65–6.1 cr'], ['— ≈630 kWp turnkey @ Rs 70–90 per W (raised mounting)', 'Rs 4.45–5.7 cr'], ['— poultry: coops, poultry house + egg room, feeders, drinkers, birds', 'Rs 0.15–0.3 cr'], ['Output', '≈ 850–920 MWh a year · ≈ 800–1,000 eggs a day'], ['Saving if used in the mills', '≈ Rs 2.2–3.0 cr a year'], ['Payback', '≈ 1.5–2.5 years (longer if part is exported)']], note: NOTE } };
const FARMS_CARD = {
  name: 'Smart farms (south of the second street) · Super Extended Land', status: 'new', size: '220 × 250 ft', area: '≈55,000 sq ft (1.26 acres)', round: ROUND,
  notes: 'Replaces the staff colony of the first sketch. Two smart greenhouses (gutter-connected, 4 arched spans each, ≈14,400 sq ft under film; v45: greenhouse A 18 ft shorter at its west end, 82 × 80 ft, to clear the roundabout at the second street): fan-and-pad cooling (pads on the north end, exhaust fans on the south), roof vents, drip fertigation in coco-peat bags, and sensors for temperature, humidity, CO2 and root-zone moisture, all run from the control room. Greenhouse A grows high-wire tomatoes; greenhouse B cucumbers in the west half and NFT hydroponic lettuce benches in the east half. Four walk-in high tunnels (24 × 70 ft since v35) for off-season capsicum, cucumber, chillies and strawberries (v29: down from six, to make room for the farmer’s house and the cow + buffalo shed on the east side). Service strip: packhouse with a cold room (solar on its roof), control room with the climate and fertigation computer, RO + fertigation skid, a lined water reservoir, a weather station and compost beds. Gate on the second street; a gravel path joins the main road. Produce can go straight to shops, hotels and restaurants (including a karahi house, if one of the front-zone variations is built).',
  finance: { rows: [['Build cost', 'Rs 1.6–2.75 cr'], ['— 2 smart greenhouses ≈14,400 sq ft @ Rs 350–650', 'Rs 0.5–0.94 cr'], ['— climate controller, sensors, cameras, weather station', 'Rs 0.12–0.25 cr'], ['— NFT hydroponic benches', 'Rs 0.05–0.1 cr'], ['— 4 high tunnels (GI hoops, film, drip)', 'Rs 0.02–0.05 cr'], ['— packhouse + cold room ≈1,730 sq ft', 'Rs 0.55–0.85 cr'], ['— control room, RO + fertigation, reservoir, pumps', 'Rs 0.2–0.35 cr'], ['— paths, compost, fencing', 'Rs 0.05–0.1 cr'], ['Net return', '≈ Rs 0.25–0.55 cr a year if sold direct (tomatoes ≈ 15–22 t a year from greenhouse A)'], ['Payback', '≈ 5–8 years']], note: 'Planning estimate at Dec 2026 prices (±40 % until quotations). Tunnel figures follow published Pakistani ranges (GI high tunnels ≈ Rs 1.2–3 million per acre); greenhouse yields assume 100–150 t of tomatoes per acre per year under cover.' } };
