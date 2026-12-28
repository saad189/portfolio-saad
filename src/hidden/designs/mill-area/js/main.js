// Mill compound 3D — scene, camera, UI. Areas live in js/areas/*.js and get replaced one per round.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { initTextures, initMaterials, mergeByMaterial, M, LABELS, PICK, FREE } from './lib.js';
import { props } from './props.js';
import * as surfaces from './surfaces.js';
import * as ground from './ground.js';
import * as look from './look.js';
import * as labels from './labels.js';
import * as motion from './motion.js';
const HWS = [], CUTS = [], OPTS = [], OPTS_OFF = [], UPPERS = [], UPPERS2 = [], FRONTS = [], MILLS = [], BACKS = [], BACKS_OFF = [], SUPERS = [], EXTS = [], SUPER_OFF = [], ULTRA_OFF = [], ULTRA_ONLY = [], DXS = [];
import { BUILD_COSTS, STORAGE } from './costs.js';
import * as context from './areas/context.js';
import * as storage from './areas/storage.js';
import * as rice from './areas/rice.js';
import * as east from './areas/east.js';
import * as flour from './areas/flour.js';
import * as front from './areas/front.js';
import * as flow from './flow.js';
import * as variants from './areas/variants.js';
import * as highway from './areas/highway.js';
import * as back from './areas/back.js';
import * as extended from './areas/extended.js';
import * as ultra from './areas/ultra.js';

const wrap = document.getElementById('view');
// quality: ?q=high|medium|low, else what the Quality menu saved, else low on phones and small screens, else medium
const LEVELS = ['high', 'medium', 'low'], level = (() => {
  let saved = null; try { saved = localStorage.getItem('gx3d.quality'); } catch (err) { /* storage unavailable */ }
  const asked = [new URLSearchParams(location.search).get('q'), saved].find(q => LEVELS.includes(q));
  return asked || (matchMedia('(pointer: coarse)').matches || window.innerWidth < 800 ? 'low' : 'medium');
})();
const renderer = look.create(wrap, level);
const css = new CSS2DRenderer();
css.setSize(wrap.clientWidth, wrap.clientHeight);
css.domElement.className = 'css2d';
wrap.appendChild(css.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, wrap.clientWidth / wrap.clientHeight, 2, 9000);
const controls = new OrbitControls(camera, css.domElement); camera.userData.target = controls.target;
look.init(scene, camera, level);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 25; controls.maxDistance = 2600;
controls.screenSpacePanning = false;
// v60 (Saad): Ultra land → turn the view with the mouse → pick a highway design → WASD → the next mouse drag showed the red “no entry”
// cursor and the view no longer followed the mouse. That cursor is the browser’s own drag-and-drop: the press went to dragging a stray
// text selection instead of to the camera, and a press whose release goes missing (let go over a menu, outside the frame, or eaten by
// that browser drag) leaves the camera controls thinking the button is still down, so they ignore every later press. Both are closed off:
// the view cannot be selected or dragged, any stray selection is cleared when the view is pressed, and a stale press is let go first.
{
  const ov = css.domElement;
  ov.style.userSelect = 'none'; ov.style.webkitUserSelect = 'none';
  ['dragstart', 'selectstart'].forEach(t => ov.addEventListener(t, (e) => e.preventDefault()));
  const letGo = () => {
    const ids = [...(controls._pointers || [])];
    ids.forEach(id => { try { controls._onPointerUp({ pointerId: id, pointerType: 'mouse' }); } catch (err) { controls._pointers = []; controls.state = -1; } });
  };
  ov.addEventListener('pointerdown', (e) => {
    const s = window.getSelection(); if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges();
    const a = document.activeElement; if (a && a !== document.body && typeof a.blur === 'function') a.blur();     // keys back to the view
    if (e.pointerType !== 'touch' && (controls._pointers || []).length) letGo();     // a second finger is not a stale press
  }, { capture: true });
  window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch' && !e.buttons && (controls._pointers || []).length) letGo(); });
  window.addEventListener('blur', letGo); document.addEventListener('dragend', letGo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
}
// v60: a dropdown gives the keys back to the view after a choice — again a moment later, as macOS can hand focus back to the menu
function unfocus(el) { el.blur(); setTimeout(() => { if (document.activeElement === el) el.blur(); }, 60); }

initTextures(); initMaterials();
surfaces.apply(level, renderer); ground.apply(level);
await Promise.all([props.load(), look.load(level), motion.load(level)]);                                   // the catalogue models; one that fails falls back to its old block shape
context.build(scene); storage.build(scene); rice.build(scene); east.build(scene); flour.build(scene); front.build(scene);
variants.build(scene);
highway.build(scene);                                                                            // v55: the Ultra lands' highway block designs
{ const vw = new THREE.Group(); vw.name = 'variantsInPlace'; vw.userData.ultraOff = true; scene.add(vw);          // v43: the front-zone variations stood in place (applyFront sets their own visibility)
  scene.children.filter(o => /^variant\d+InPlace$/.test(o.name)).forEach(o => vw.add(o)); }
back.build(scene);                                                                     // v28: the land behind the mill
extended.build(scene);                                                                 // v29: Extended Land changes inside the compound
ultra.build(scene);                                                                    // v43: Ultra Extended Land (Option A, three gates)
motion.build(scene, level);                                                             // the trucks and people at work (js/work.js)
mergeByMaterial(scene);                                                                 // everything outside the areas' own merges; each flagged group stays apart
props.init(scene, { level, moving: motion.canMove() }); motion.init(scene, camera, level, renderer);
const flowG = flow.build(scene);
scene.traverse(o => { if (o.userData.cut) CUTS.push(o); if (o.userData.option) OPTS.push(o); if (o.userData.optionOff) OPTS_OFF.push(o); if (o.userData.upper && !o.isCSS2DObject) UPPERS.push(o); if (o.userData.upper2 && !o.isCSS2DObject) UPPERS2.push(o); // v25: front-zone states 0 (original) … 5; userData.fronts lists the states an object shows in (frontOrig / frontVar kept for older code)
  if (o.userData.frontOrig) o.userData.fronts = [0]; if (o.userData.frontVar) o.userData.fronts = [o.userData.frontVar]; if (o.userData.fronts) FRONTS.push(o); if (o.userData.mills) MILLS.push(o);   // v27: mill-front options
  if (o.userData.back) BACKS.push(o); if (o.userData.backOff) BACKS_OFF.push(o);                // v28: the land behind (menu toggle)
  if (o.userData.superOnly) SUPERS.push(o); if (o.userData.extOnly) EXTS.push(o); if (o.userData.superOff) SUPER_OFF.push(o);   // v40: Extended vs Super Extended
  if (o.userData.ultraOff) ULTRA_OFF.push(o); if (o.userData.ultraOnly) ULTRA_ONLY.push(o); if (o.userData.hw) HWS.push(o); if (o.userData.dx) DXS.push(o);   // v61: the Ultra drying-floor option   // v54: highway block options                              // v43: Ultra Extended Land
  const d = o.userData.info; if (d && !d.finance && BUILD_COSTS[d.name]) d.finance = BUILD_COSTS[d.name];   // v25: build cost on every new build
  if (d && !d.storage && STORAGE[d.name]) d.storage = STORAGE[d.name];                                    // v26: storage capacity on every store
});

// ---------- views ----------
const VIEWS = {
  overview: { pos: [700, 520, 260], tgt: [205, 0, -300], cut: 0 },
  top: { pos: [220, 1050, -293], tgt: [220, 0, -294], cut: 0 },
  gate: { pos: [232, 22, -660], tgt: [150, 10, -380], cut: 0 },
  front: { pos: [40, 120, -720], tgt: [110, 0, -500] },
  staff: { pos: [262, 105, -590], tgt: [146, 14, -466], front: 0, back: false },
  staffIn: { pos: [205, 96, -470], tgt: [146, 0, -465], cut: 3, front: 0, back: false },
  holding: { pos: [150, 85, -505], tgt: [55, 6, -425], cut: 0, front: 0 },
  holdingIn: { pos: [109, 12, -425.5], tgt: [30, 7, -425], cut: 0, front: 0 },
  pump: { pos: [150, 150, -640], tgt: [50, 0, -470], cut: 0, front: 0 },
  plot4: { pos: [150, 130, -640], tgt: [50, 0, -478], cut: 0, front: 4 }, plot5: { pos: [150, 130, -640], tgt: [50, 0, -478], cut: 0, front: 5 },   // v25: the pump plot with 4 / 5 in place
  rice: { pos: [300, 170, 120], tgt: [95, 10, -90] },
  saila: { pos: [140, 95, -40], tgt: [24, 32, -126], cut: true },
  hall: { pos: [150, 140, 72], tgt: [112, 0, -62], cut: true },
  riceYard: { pos: [168, 128, -196], tgt: [68, 6, -112], cut: 0 },
  drying: { pos: [-170, 210, -230], tgt: [90, 0, -290], back: false },                               // v44: the yard is only in Current Land
  xGodown: { pos: [300, 170, -180], tgt: [120, 4, -290], back: true, cut: 0 },                         // v44: the paddy godown where the drying yard was
  xGodownIn: { pos: [250, 160, -230], tgt: [126, 0, -290], back: true, cut: 1 },
  east: { pos: [560, 200, 70], tgt: [330, 10, -150], back: false },
  hq: { pos: [168, 74, -322], tgt: [250, 15, -230], back: false },
  hqBack: { pos: [326, 66, -146], tgt: [258, 12, -214], back: false },
  hqIn: { pos: [300, 95, -175], tgt: [250, 8, -230], cut: 1, back: false },
  ops: { pos: [238, 100, -58], tgt: [158, 8, -142] },
  backLane: { pos: [218, 80, 50], tgt: [146, 4, -14], cut: 0 },
  weighbridge: { pos: [292, 92, 38], tgt: [196, 4, -58], cut: 0, back: false },   // v28: only stands when the land behind is hidden
  frontStore: { pos: [168, 165, -610], tgt: [150, 0, -455], cut: 0, front: 0, back: false },
  mill1: { pos: [168, 165, -610], tgt: [150, 0, -455], cut: 0, front: 0, mill: 1, back: false }, mill2: { pos: [168, 165, -610], tgt: [150, 0, -455], cut: 0, front: 0, mill: 2, back: false },   // v27
  plot6: { pos: [150, 130, -640], tgt: [50, 0, -478], cut: 0, front: 6 },
  junction: { pos: [206, 175, -32], tgt: [208, 0, -142], cut: 0 },
  farm: { pos: [292, 175, -70], tgt: [330, 0, -192], back: false },
  farmer: { pos: [492, 96, -108], tgt: [417, 2, -200], back: false },
  underSolar: { pos: [338, 13, -206], tgt: [352, 6, -262], cut: 0, back: false },
  underSolarTop: { pos: [362, 118, -168], tgt: [350, 0, -254], cut: 1, back: false },
  storeRoof: { pos: [150, 120, -175], tgt: [22, 16, -290] },
  flour: { pos: [250, 120, -250], tgt: [345, 20, -50] },
  flourIn: { pos: [530, 46, -40], tgt: [398, 30, -62], cut: 1 },
  // v28: the land behind the mill (turns the land on if it is hidden)
  backAll: { pos: [700, 470, 830], tgt: [215, 0, 250], back: true, cut: 0 },
  backTop: { pos: [120, 1960, 11], tgt: [120, 0, 10], back: true, cut: 0 },
  extAll: { pos: [690, 440, 700], tgt: [215, 0, 180], back: true, cut: 0 },                             // v40: Extended Land (cut at the red line)
  extTop: { pos: [120, 1800, -96], tgt: [120, 0, -97], back: true, cut: 0 },
  backGate: { pos: [540, 62, 40], tgt: [405, 8, 52], back: true, cut: 0 },
  backRice: { pos: [310, 200, 20], tgt: [100, 4, 145], back: true, cut: 0 },
  backGodownIn: { pos: [250, 160, -230], tgt: [126, 0, -290], back: true, cut: 1 },                    // v44: the godown moved into the compound
  backBelt: { pos: [-70, 105, -130], tgt: [46, 14, -5], back: true, cut: 0 },
  backFlour: { pos: [560, 190, 140], tgt: [330, 20, 190], back: true, cut: 0 },
  backHouses: { pos: [300, 112, 470], tgt: [330, 8, 292], back: true, cut: 0 },
  backFarms: { pos: [560, 170, 690], tgt: [330, 0, 470], back: true, land: 'super', cut: 0 },
  backGreenhouse: { pos: [264.7, 11.6, 449], tgt: [266, 2.5, 392], back: true, land: 'super', cut: 0 },
  backSolar: { pos: [-150, 170, 680], tgt: [100, 0, 440], back: true, land: 'super', cut: 0 },
  // v29: Extended Land inside the compound + the moved parts behind
  xHq: { pos: [178, 175, -48], tgt: [340, 8, -208], back: true, cut: 0 },
  xHqIn: { pos: [300, 175, -86], tgt: [352, 4, -211], back: true, cut: 3 },
  xHqFirst: { pos: [300, 188, -86], tgt: [352, 16, -211], back: true, cut: 2 },
  xHqSecond: { pos: [300, 200, -86], tgt: [352, 30, -211], back: true, cut: 1 },
  xParking: { pos: [196, 34, -236], tgt: [300, 7, -272], back: true, cut: 0 },
  xHqRoof: { pos: [240, 140, -128], tgt: [345, 38, -214], back: true, cut: 0 },
  xFlourFront: { pos: [222, 92, -198], tgt: [345, 4, -128], back: true, cut: 0 },
  xFrontLawn: { pos: [250, 120, -400], tgt: [153, 0, -462], back: true, front: 0, cut: 0 },
  xMosque: { pos: [128, 88, -352], tgt: [154, 6, -438], back: true, front: 0, cut: 0 },
  backQc: { pos: [392, 46, 96], tgt: [318, 6, 24], back: true, cut: 0 },
  backTrolleys: { pos: [262, 115, -12], tgt: [312, 0, 92], back: true, cut: 0 },
  backOpening: { pos: [222, 135, 92], tgt: [105, 0, -6], back: true, cut: 0 },
  backFlats: { pos: [488, 215, 388], tgt: [322, 0, 244], back: true, cut: 0 },
  backHens: { pos: [190, 6.5, 439], tgt: [60, 2.5, 439], back: true, land: 'super', cut: 0 },
  backFarmer: { pos: [505, 120, 600], tgt: [405, 4, 506], back: true, land: 'super', cut: 0 },
  backGuard: { pos: [402, 74, 410], tgt: [426, 2, 322], back: true, cut: 0 },
  backFlow: { pos: [500, 340, 330], tgt: [235, 0, 60], back: true, cut: 0, flow: true },               // v38: material flow on the land behind
  flowCurrent: { pos: [460, 400, 120], tgt: [150, 0, -210], back: false, cut: 0, flow: true },          // v38: material flow, Current Land
  backRound: { pos: [282, 112, 300], tgt: [207.5, 0, 358], back: true, cut: 0 },                              // v40; v45: in all three extended lands
  backFarmW: { pos: [250, 200, 190], tgt: [90, 0, 300], back: true, land: 'ext', cut: 0 },
  backFarmWGh: { pos: [44.7, 11.6, 342], tgt: [46, 2.5, 285], back: true, land: 'ext', cut: 0 },
  backStreet: { pos: [282, 132, 428], tgt: [330, 0, 336], back: true, cut: 0 },
  // v43: Ultra Extended Land (Option A, three gates on the highway)
  // v53: land 'ultra' = both Ultra lands (the same layout in front of the hub); 'ultraS' = Super Ultra only; 'ultraC' = Ultra only (Extended Land's land behind)
  ultraAll: { pos: [860, 760, 640], tgt: [190, 0, -10], back: true, land: 'ultraS', cut: 0 },
  ultraTop: { pos: [220, 2150, -21], tgt: [220, 0, -22], back: true, land: 'ultraS', cut: 0 },
  ultraCAll: { pos: [860, 700, 500], tgt: [195, 0, -100], back: true, land: 'ultraC', cut: 0 },
  ultraCTop: { pos: [220, 1820, -127], tgt: [220, 0, -128], back: true, land: 'ultraC', cut: 0 },
  ultraFront: { pos: [300, 300, -1110], tgt: [282, 0, -560], back: true, land: 'ultra', cut: 0 },
  ultraGate: { pos: [175, 95, -650], tgt: [62, 0, -470], back: true, land: 'ultra', cut: 0 },
  ultraBlock: { pos: [292, 250, -790], tgt: [262, 0, -500], back: true, land: 'ultra', cut: 0 },                   // v54: the highway block (its option)
  ultraCarGate: { pos: [30, 135, -640], tgt: [150, 0, -440], back: true, land: 'ultra', cut: 0 },                  // v54: car gate, car lane, front drive
  ultraDrive: { pos: [120, 70, -470], tgt: [300, 0, -390], back: true, land: 'ultra', cut: 0 },
  ultraRice: { pos: [340, 230, -170], tgt: [120, 0, -170], back: true, land: 'ultra', cut: 0 },
  ultraHall: { pos: [215, 150, 40], tgt: [128, 0, -63], back: true, land: 'ultra', cut: 1 },
  ultraDocks: { pos: [262, 70, -160], tgt: [190, 4, -80], back: true, land: 'ultra', cut: 0 },
  ultraGodown: { pos: [320, 170, -180], tgt: [140, 4, -290], back: true, land: 'ultra', cut: 0 },        // v45: the paddy godown where the drying yard was
  ultraGodownIn: { pos: [262, 150, -236], tgt: [136, 0, -290], back: true, land: 'ultra', cut: 1 },
  ultraGodownLanes: { pos: [262, 250, -455], tgt: [140, 0, -292], back: true, land: 'ultra', cut: 0 },   // v57: the 24 ft truck lanes round it
  ultraHub: { pos: [330, 210, 40], tgt: [100, 4, 140], back: true, land: 'ultra', cut: 0 },
  ultraBelt: { pos: [-70, 105, -110], tgt: [44, 14, -30], back: true, land: 'ultra', cut: 0 },
  ultraSolar: { pos: [-150, 230, 700], tgt: [105, 0, 450], back: true, land: 'ultraS', cut: 0, dry: 0 },
  ultraDryExt: { pos: [400, 300, 600], tgt: [96, 0, 270], back: true, land: 'ultraC', cut: 0, dry: 1 },              // v61: the option
  ultraDryExtS: { pos: [420, 360, 800], tgt: [96, 0, 420], back: true, land: 'ultraS', cut: 0, dry: 1 },
  ultraFarmFree: { pos: [150, 190, 330], tgt: [338, 0, 116], back: true, land: 'ultraC', cut: 0, dry: 1 },
  ultraSolarFree: { pos: [150, 210, 340], tgt: [338, 0, 116], back: true, land: 'ultraS', cut: 0, dry: 1 },
  ultraFarmW: { pos: [270, 200, 170], tgt: [95, 0, 300], back: true, land: 'ultraC', cut: 0, dry: 0 },                    // v53: Ultra — the rice-side smart farm
  ultraFarmWGh: { pos: [44.7, 11.6, 342], tgt: [46, 2.5, 285], back: true, land: 'ultraC', cut: 0, dry: 0 },
  ultraFarmGate: { pos: [318, 96, 226], tgt: [208, 2, 236], back: true, land: 'ultraC', cut: 0, dry: 0 },
  ultraGreen: { pos: [330, 70, 300], tgt: [350, 0, 382], back: true, land: 'ultraC', cut: 0 },
  ultraHq: { pos: [205, 150, -520], tgt: [320, 15, -320], back: true, land: 'ultra', cut: 0 },                       // v54: south of the front drive
  ultraHqIn: { pos: [430, 190, -424], tgt: [322, 4, -296], back: true, land: 'ultra', cut: 3 },
  ultraHqParking: { pos: [370, 26, -238], tgt: [386, 6, -398], back: true, land: 'ultra', cut: 0 },
  ultraFlourGate: { pos: [520, 80, -720], tgt: [420, 5, -560], back: true, land: 'ultra', cut: 0 },
  ultraFlour: { pos: [520, 170, -320], tgt: [325, 5, -165], back: true, land: 'ultra', cut: 0 },
  ultraSilos: { pos: [250, 150, 40], tgt: [395, 30, 63], back: true, land: 'ultra', cut: 0 },                      // v54: behind the flour mill
  ultraWheatBelt: { pos: [520, 150, -10], tgt: [380, 60, -90], back: true, land: 'ultra', cut: 0 },
  ultraFree: { pos: [480, 250, 40], tgt: [338, 0, 116], back: true, land: 'ultra', cut: 0, dry: 0 },
  ultraFlats: { pos: [500, 210, 390], tgt: [330, 0, 255], back: true, land: 'ultra', cut: 0 },
  ultraRicePark: { pos: [70, 95, -95], tgt: [140, 0, -162], back: true, land: 'ultra', cut: 0 },               // v50: office car parks
  ultraFlourPark: { pos: [185, 95, -190], tgt: [259, 0, -122], back: true, land: 'ultra', cut: 0 },
  ultraRound: { pos: [300.5, 112, 300], tgt: [226, 0, 358], back: true, land: 'ultra', cut: 0 },            // v48: the roundabout, centred on Ultra's main road
  ultraFarms: { pos: [560, 170, 690], tgt: [330, 0, 470], back: true, land: 'ultraS', cut: 0 },
  ultraFlow: { pos: [700, 620, 520], tgt: [220, 0, 0], back: true, land: 'ultra', cut: 0, flow: true },
};

// front-zone variation views (east of the compound, along the road)
{
  const Nn = [-60.5 / 228.166, 220 / 228.166], Uu = [220 / 228.166, 60.5 / 228.166];
  variants.VARIANT_CENTERS.forEach(([cx, cy], i) => {
    const px = cx + Nn[0] * 235 - Uu[0] * 45, py = cy + Nn[1] * 235 - Uu[1] * 45;
    VIEWS['var' + (i + 1)] = { pos: [px, 135, -py], tgt: [cx, 6, -(cy - 8)] };
  });
  const [ax, ay] = variants.VARIANT_CENTERS[2];                                               // v27: six copies, centred between the 3rd and 4th
  const mx = ax + Uu[0] * 400, my = ay + Uu[1] * 400;
  VIEWS.compare = { pos: [mx + Nn[0] * 1700, 1120, -(my + Nn[1] * 1700)], tgt: [mx + Nn[0] * 520, 0, -(my + Nn[1] * 520)] };   // aimed low, so all six stand above the table
  VIEWS.variants = { pos: [mx + Nn[0] * 1700, 1120, -(my + Nn[1] * 1700)], tgt: [mx, 0, -(my - 20)] };
}
let tween = null;
const lent = { cut: null, flow: false };                                                       // set by a view, not by hand: the next view without it goes back (cut: to the level kept here)
function goTo(name, instant = false) {
  const big = state.back && state.big, ul = state.back && state.ultra;
  const v = (name === 'overview' && state.back) ? VIEWS[ul ? (big ? 'ultraAll' : 'ultraCAll') : big ? 'backAll' : 'extAll'] : (name === 'top' && state.back) ? VIEWS[ul ? (big ? 'ultraTop' : 'ultraCTop') : big ? 'backTop' : 'extTop'] : (name === 'gate' && ul) ? VIEWS.ultraFront : VIEWS[name]; if (!v) return;   // v28/v34: with the land behind shown, Overview + Top take it in; v43: Ultra
  const p1 = new THREE.Vector3(...v.pos), t1 = new THREE.Vector3(...v.tgt);
  if (name === 'overview' || name === 'top') p1.sub(t1).multiplyScalar(THREE.MathUtils.clamp(1.2 / camera.aspect, 1, 2.3)).add(t1);   // a phone held upright: further back, so the land fits the width
  state.view = name; syncMenu();
  if (v.front !== undefined && v.front !== state.front) { state.front = v.front; applyFront(); }
  if (v.mill !== undefined && v.mill !== state.mill) { state.mill = v.mill; applyMill(); }
  if (v.back && (!state.back || (v.land && !landFits(v)) || (!v.land && state.ultra && !ULTRA_SHARED.includes(name)))) {   // v40: land-mode views; v43: + Ultra
    setLand(v.land ? landFor(v) : state.big ? 'super' : 'extended'); }                         // v53: a view of the land behind leaves Ultra for its own land
  if (v.back === false && state.back) setLand('current');
  if (v.dry !== undefined && v.dry !== state.dryExt) { state.dryExt = v.dry; applyDry(); }          // v61: views of what only stands with / without the option
  const lv = v.cut === undefined ? (lent.cut ?? state.cut) : v.cut === true ? Math.max(1, state.cut) : v.cut; if (lv !== state.cut) { lent.cut = v.cut === undefined ? null : lent.cut ?? state.cut; state.cut = lv; applyCut(); }
  if (v.flow ? !state.flow : lent.flow) { state.flow = lent.flow = !!v.flow; applyFlow(); }     // v38: flow views switch the overlay on
  if (instant) { tween = null; camera.position.copy(p1); controls.target.copy(t1); controls.update(); return; }
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, k: 0 };
}


// ---------- toggles ----------
const state = { hw: 0, labels: true, flow: false, free: true, status: false, cut: 0, options: true, front: 0, mill: 0, back: false, big: false, ultra: false, dryExt: 0, view: 'overview' };   // v40: big = Super Extended Land (when back)   // v29: Current Land by default
const _lp = new THREE.Vector3(), _tg = new THREE.Vector3();
let _fc = 0;
// after anything is shown or hidden: labels, and the props and shadows with the next frame
function applyLabels() { updateLabels(); props.dirty = true; }
function updateLabels() {
  const far = camera.position.distanceTo(controls.target) > 720 || camera.position.y < 70, low = camera.position.y < 30;
  LABELS.forEach(l => {
    const isFree = FREE.includes(l);
    let shown = true; for (let p = l.parent; p; p = p.parent) if (!p.visible) { shown = false; break; }
    const near = !l.userData.cutOnly || l.getWorldPosition(_lp).setY(0).distanceTo(_tg.copy(controls.target).setY(0)) < 190;
    const u = l.userData, cutOk = (!u.cutOnly || (state.cut > 0 && near && !(u.groundOnly && state.cut !== 3) && !(u.upper && state.cut === 3) && !(u.upper2 && state.cut >= 2) && !(u.firstOnly && state.cut !== 2))) && !(u.noCut && state.cut > 0);   // v30: noCut = a building's name, hidden in cut-away so the room names show
    const nearEye = !low || l.getWorldPosition(_lp).distanceTo(camera.position) < 240;                // v28: at eye level only nearby labels
    l.visible = shown && state.labels && !(l.userData.tier === 2 && far) && (!isFree || state.free) && cutOk && nearEye;
  });
  labels.declutter(LABELS, camera, selBox && selBox.object);
}
function applyCut() {
  // v30: an object can carry several flags (an upper-floor curtain wall is cut + upper); it shows only if every flag allows it
  const vis = (u) => (!u.cut || state.cut === 0) && (!u.upper || state.cut < 3) && (!u.upper2 || state.cut < 2);   // upper2 (v21): the middle step hides the 2nd floor of G+2 buildings
  CUTS.forEach(o => { o.visible = vis(o.userData); });
  UPPERS.forEach(o => { o.visible = vis(o.userData); });
  UPPERS2.forEach(o => { o.visible = vis(o.userData); });
  document.querySelectorAll('[data-cut]').forEach(b => b.classList.toggle('on', +b.dataset.cut === state.cut));   // v34: 4-step switch
  applyLabels();
}
function applyOptions() { OPTS.forEach(o => { o.visible = state.options; }); OPTS_OFF.forEach(o => { o.visible = !state.options; }); applyLabels(); }
// v18: what stands on the real front zone — 0 original (hybrid / today via Options), 1–3 the variations in place
// ---------- v27: options for the block between the pump plot and the main road (stores + staff flats) ----------
function applyMillButton() {                                                                     // v34: a dropdown (was a cycling button)
  const b = document.getElementById('millSel'); if (!b) return;
  b.innerHTML = state.back ? '<option>Lawn + mosque</option>' : front.MILL_NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
  b.disabled = state.back;                                                                       // v29: Extended Land makes this block a lawn + mosque
  if (!state.back) b.value = String(state.mill);
  b.classList.toggle('on', !state.back && state.mill > 0);
}
function applyMill() {
  MILLS.forEach(o => { o.visible = o.userData.mills.includes(state.mill); });
  applyMillButton();
  if (selBox && !visibleUp(selBox.object)) { scene.remove(selBox); selBox = null; info.hidden = true; }
  applyLabels();
}
document.getElementById('millSel').addEventListener('change', (e) => {
  if (state.back) return; unfocus(e.target);
  state.mill = +e.target.value; applyMill();
  const t = controls.target; if (state.front > 0 && state.front < 4) { state.front = 0; applyFront(); }   // the block only stands in the original layout and in 4–6
  const near = (x, y) => Math.hypot(t.x - x, -t.z - y) < 260 && camera.position.distanceTo(t) < 800;
  const copies = variants.VARIANT_CENTERS.slice(3).some(([cx, cy]) => near(cx + 54, cy - 15));   // the block also stands in the copies of 4–6
  if (!near(152, 465) && !copies) { const keep = state.front; goTo('frontStore'); if (keep >= 4) { state.front = keep; applyFront(); applyMill(); } }   // v34: keep variations 4–6 in place
});
// ---------- v61 (Saad): Ultra options ▸ drying floor — behind the hub only (farm / solar behind it) or on to the back wall (they move to the free land)
function applyDrySel() {
  const ul = state.back && state.ultra, big = state.back && state.big, sel = document.getElementById('drySel'); if (!sel) return;
  ['ultraGrp', 'ultraMenu'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = ul ? '' : 'none'; });
  const what = big ? 'solar farm' : 'smart farm';
  sel.innerHTML = `<option value="0">Behind the hub</option><option value="1">To the back wall (${what} moves)</option>`;
  sel.value = String(state.dryExt); sel.classList.toggle('on', !!state.dryExt);
}
function applyDry() {
  DXS.forEach(o => { o.visible = landVis(o.userData); });
  applyDrySel();
  if (selBox && !visibleUp(selBox.object)) { scene.remove(selBox); selBox = null; info.hidden = true; }
  applyLabels();
}
document.getElementById('drySel').addEventListener('change', (e) => {
  unfocus(e.target); if (!(state.back && state.ultra)) return;                                     // only shown in the Ultra lands
  state.dryExt = +e.target.value; applyDry();
  const t = controls.target, inBack = t.x > -60 && t.x < 470 && -t.z < 40 && camera.position.distanceTo(t) < 1100;   // already looking at the back: stay
  if (!inBack) goTo(!state.dryExt ? 'ultraHub' : state.big ? 'ultraDryExtS' : 'ultraDryExt');                 // ultraHub keeps the option as it is
});
// ---------- v28: show / hide the land behind the mill (hidden = the fields and the closed south wall as they are today) ----------
// v53: five lands — Ultra = the three gates on Extended Land's land behind (ultra, not big); Super Ultra = on Super Extended Land's (ultra + big)
const landKey = () => !state.back ? 'current' : state.ultra ? (state.big ? 'superultra' : 'ultra') : state.big ? 'super' : 'extended';   // v40; v43: + ultra; v53: + superultra
const LAND_OF = { super: ['super'], ext: ['extended'], ultra: ['ultra', 'superultra'], ultraC: ['ultra'], ultraS: ['superultra'] };   // a view's land → the lands it shows in
const landFits = (v) => LAND_OF[v.land].includes(landKey());
const landFor = (v) => LAND_OF[v.land][0];                                                       // where a view takes you (both Ultras → Ultra)
function setLand(k) {
  state.back = k !== 'current'; state.big = k === 'super' || k === 'superultra'; state.ultra = k === 'ultra' || k === 'superultra';
  applyBack();
}
const ULTRA_SHARED = ['saila', 'storeRoof', 'flour', 'flourIn'];                                    // v43: views of what Ultra keeps as it is
// v43: every land flag at once (an object can carry several, e.g. back + ultraOff)
function landVis(u) {
  const back = state.back, big = back && state.big, ul = back && state.ultra;
  return (!u.back || back) && (!u.backOff || !back) && (!u.superOnly || big) && (!u.extOnly || (back && !state.big)) && (!u.superOff || !big) && (!u.ultraOff || !ul) && (!u.ultraOnly || ul)
    && (!u.dx || (u.dx === 'on') === !!state.dryExt);                                                   // v61: the drying-floor option
}
function applyBack() {
  const big = state.back && state.big, ul = state.back && state.ultra;
  new Set([...BACKS, ...BACKS_OFF, ...SUPERS, ...EXTS, ...SUPER_OFF, ...ULTRA_OFF, ...ULTRA_ONLY, ...DXS]).forEach(o => { o.visible = landVis(o.userData); });
  applyDrySel();   // v40; v43: combined
  fillFrontSel();                                                                                // v54: in the Ultra lands the dropdown picks the highway block's option
  document.querySelectorAll('[data-land]').forEach(b => b.classList.toggle('on', b.dataset.land === landKey()));
  if (window.__landShow) window.__landShow();                                                     // v53: keep the land shown in the scrolled row
  buildMenu();                                                                                   // v34: the view lists follow the land
  applyMillButton();
  // the sun's shadow box grows to take in the land behind, and shrinks back (sharper shadows) when it is hidden
  look.shadowBox(ul ? (big ? 690 : 610) : big ? 650 : state.back ? 560 : 430, ul ? (big ? 20 : 120) : big ? -10 : state.back ? 90 : 290);
  if (selBox && !visibleUp(selBox.object)) { scene.remove(selBox); selBox = null; info.hidden = true; }
  applyLabels();
}
function applyFront() {
  FRONTS.forEach(o => { o.visible = o.userData.fronts.includes(state.front); });
  const b = document.getElementById('frontSel');
  if (b && !(state.back && state.ultra)) { b.value = String(state.front); b.classList.toggle('on', state.front > 0); }
  if (selBox && !visibleUp(selBox.object)) { scene.remove(selBox); selBox = null; info.hidden = true; }
  applyLabels();
}
const visibleUp = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
// v54 (Saad): in the Ultra lands the same dropdown chooses what stands in the highway block: nothing, the original hybrid or a variation
var _fsMode = null;                                                                               // var: applyBack can run before this line
function fillFrontSel() {
  const fs = document.getElementById('frontSel'); if (!fs) return;
  const ul = state.back && state.ultra, mode = ul ? 'hw' : 'front';
  if (mode !== _fsMode) {
    _fsMode = mode;
    fs.innerHTML = (ul ? highway.HW_NAMES : variants.FRONT_NAMES).map((n, i) => `<option value="${i}">${n}</option>`).join('');
    const sp = fs.parentElement.querySelector('span'); if (sp) sp.textContent = ul ? 'Highway block' : 'On the plot';
    fs.title = ul ? 'What stands in the highway block (between the car gate and the flour road): nothing, or one of seven designs made for it' : 'What stands on the real front zone: the original hybrid, or one of the 6 variations in place';
  }
  fs.disabled = false;
  fs.value = String(ul ? state.hw : state.front); fs.classList.toggle('on', ul ? state.hw > 0 : state.front > 0);
}
function applyHw() {
  HWS.forEach(o => { o.visible = o.userData.hw.includes(state.hw); });
  fillFrontSel();
  if (selBox && !visibleUp(selBox.object)) { scene.remove(selBox); selBox = null; info.hidden = true; }
  applyLabels();
}
fillFrontSel();
document.getElementById('frontSel').addEventListener('change', (e) => {
  unfocus(e.target);
  if (state.back && state.ultra) {                                                               // v54: the highway block
    state.hw = +e.target.value; applyHw();
    const t = controls.target; if (Math.hypot(t.x - 262, -t.z - 500) > 260 || camera.position.distanceTo(t) > 1000) goTo('ultraBlock');
    return;
  }
  state.front = +e.target.value; applyFront(); applyMill();
  // if the front zone is out of view, fly there so the swap is seen
  const t = controls.target; if (Math.hypot(t.x - 98, -t.z - 480) > 260 || camera.position.distanceTo(t) > 900) goTo('front');
});
function applyFlow() { flowG.visible = state.flow; document.getElementById('flowLegend').hidden = !state.flow; document.querySelectorAll('[data-toggle=flow]').forEach(b => b.classList.toggle('on', state.flow)); }
function applyFree() { FREE.forEach(o => { if (!o.isCSS2DObject) o.visible = state.free; }); applyLabels(); }
const PLANT = new Set(['shed', 'house', 'shop', 'mosque', 'gate', 'silo', 'elevator', 'boiler', 'soaktank', 'weighbridge']);
function applyStatus() {
  PICK.forEach(gr => {
    const st = gr.userData.info.status; const sm = M.status[st];
    gr.traverse(o => {
      if (!o.isMesh || o.material === M.ghost || o.material === M.hatch || o.material === M.decal) return;
      if (state.status && sm) { o.userData.orig ??= o.material; o.material = sm; }
      else if (o.userData.orig) o.material = o.userData.orig;
    });
  });
  props.entries.forEach(e => {                                                               // the catalogue's buildings and plant share their materials: they are tinted
    if (!PLANT.has(e.model)) return; let o = e.p; while (o && !(o.userData.info && M.status[o.userData.info.status])) o = o.parent;
    e.status = state.status && o ? M.status[o.userData.info.status].color : null;
  });
  props.dirty = true; document.getElementById('statusLegend').hidden = !state.status;
}
document.querySelectorAll('[data-toggle]').forEach(b => {
  b.classList.toggle('on', !!state[b.dataset.toggle]);
  b.addEventListener('click', () => {
    const k = b.dataset.toggle;
    if (k === 'cut') { state.cut = (state.cut + 1) % 4; applyCut(); return; }
    state[k] = !state[k]; b.classList.toggle('on', state[k]); if (k in lent) lent[k] = false;
    if (k === 'labels') applyLabels();
    if (k === 'flow') applyFlow();
    if (k === 'free') applyFree();
    if (k === 'status') applyStatus();
    if (k === 'cut') applyCut();
    if (k === 'options') applyOptions();
    if (k === 'back') applyBack();
  });
});
document.querySelectorAll('[data-cut]').forEach(b => b.addEventListener('click', () => { state.cut = +b.dataset.cut; lent.cut = null; applyCut(); }));
document.querySelectorAll('.quick [data-view]').forEach(b => b.addEventListener('click', () => goTo(b.dataset.view)));
// v29: Current Land / Extended Land switch (top of the menu); stays on the same view, the Overview reframes
document.querySelectorAll('[data-land]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.land; if (k === landKey()) return;                                       // v40: current · extended · super; v43: + ultra; v53: + superultra
  setLand(k);
  const cv = VIEWS[state.view]; if (cv && state.back && ((cv.land && !landFits(cv)) || (!cv.land && cv.back === undefined && state.ultra && !ULTRA_SHARED.includes(state.view)) || (!cv.land && cv.back && state.ultra))) state.view = 'overview';
  if (state.view === 'overview' || state.view === 'top') goTo(state.view);                 // v34: Top reframes too
}));
// v53 (Saad): the land row scrolls sideways (five lands): ‹ › arrows when there is more, the mouse wheel, drag/swipe; the land shown is
// kept in view
{
  const row = document.getElementById('landBtns'), lA = document.getElementById('landL'), rA = document.getElementById('landR');
  const bw = () => row.querySelector('button').offsetWidth || 80;                                  // one land button (3 in view)
  const arrowsOn = () => { const m = row.scrollWidth - row.clientWidth; lA.disabled = row.scrollLeft < 2; rA.disabled = row.scrollLeft > m - 2; };
  const go = (n) => row.scrollBy({ left: n * bw(), behavior: 'smooth' });
  lA.addEventListener('click', () => go(-1)); rA.addEventListener('click', () => go(1));
  row.addEventListener('scroll', arrowsOn, { passive: true });
  let wheelT = 0;
  row.addEventListener('wheel', (e) => {                                                          // one land per wheel notch; at either end the sidebar scrolls
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, m = row.scrollWidth - row.clientWidth;
    if (!d || m <= 0 || (d < 0 && row.scrollLeft <= 1) || (d > 0 && row.scrollLeft >= m - 1)) return;
    e.preventDefault(); const t = performance.now(); if (t - wheelT < 220) return; wheelT = t; go(Math.sign(d));
  }, { passive: false });
  let drag = null;                                                                                // drag with the mouse (touch scrolls natively)
  row.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, s: row.scrollLeft, moved: false }; });
  window.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; row.classList.add('drag'); } if (drag.moved) row.scrollLeft = drag.s - dx; });
  window.addEventListener('pointerup', () => {
    if (drag && drag.moved) {
      const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; row.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => row.removeEventListener('click', stop, { capture: true }), 0);
      row.classList.remove('drag'); row.scrollTo({ left: Math.round(row.scrollLeft / bw()) * bw(), behavior: 'smooth' });
    }
    drag = null;
  });
  window.__landShow = (smooth = true) => {                                                        // bring the land shown into view
    const bs = [...row.querySelectorAll('button')], i = bs.findIndex(b => b.classList.contains('on')), w = bw(), n = Math.max(1, Math.round(row.clientWidth / w));
    let f = Math.round(row.scrollLeft / w); if (i >= 0) { if (i < f) f = i; else if (i > f + n - 1) f = i - n + 1; }
    row.scrollTo({ left: f * w, behavior: smooth ? 'smooth' : 'instant' }); setTimeout(arrowsOn, smooth ? 400 : 0);
  };
  window.addEventListener('resize', arrowsOn);
  requestAnimationFrame(() => window.__landShow(false));
}

// legends
const fl = document.getElementById('flowLegend');
flow.FLOW_LEGEND.forEach(([n, c]) => { const d = document.createElement('div'); d.innerHTML = `<i style="background:#${c.toString(16).padStart(6, '0')}"></i>${n}`; fl.appendChild(d); });

// ---------- picking ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let down = null, selBox = null;
const info = document.getElementById('info');
const STATUS_TXT = { existing: 'Existing', new: 'New build', relocated: 'New shed · existing machinery', free: 'Kept free', review: 'Under review', infra: 'Infrastructure' };
css.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
css.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects([...PICK, props.group], true);
  let hit = null;
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };   // raycaster also hits hidden meshes (options, cut-away)
  for (const h of hits) { let o = props.marker(h); if (!shown(o)) continue; while (o && !o.userData.info) o = o.parent; if (o) { hit = o; break; } }
  if (selBox) { scene.remove(selBox); selBox = null; }
  if (!hit) { info.hidden = true; return; }
  info.classList.remove('xwide');
  selBox = new THREE.BoxHelper(hit, look.SELECT); scene.add(selBox);
  const d = hit.userData.info;
  info.innerHTML = cardHTML(d);
  info.classList.toggle('wide', !!(d.finance || d.storage));
  info.hidden = false;
  const cb = info.querySelector('.cmp'); if (cb) cb.onclick = showCompare;
  info.querySelector('.x').onclick = () => { info.hidden = true; if (selBox) { scene.remove(selBox); selBox = null; } };
});

// ---------- v24: info-card renderer — notes become a lead line + bullet points, finance becomes a tidy table ----------
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ABBR = ['e.g.', 'i.e.', 'etc.', 'approx.', 'vs.', 'No.', 'Rs.', 'incl.', 'excl.', 'St.', 'Dr.', 'Mr.', 'min.', 'max.'];
function sentences(text) {
  let t = ' ' + String(text || '').trim();
  ABBR.forEach((a, i) => { t = t.split(a).join(a.replace(/\./g, `\u0001${i}`)); });
  const out = t.split(/(?<=[.!?])\s+(?=[A-Z(‘“"'0-9≈]|v\d)/).map(x => x.replace(/\u0001\d+/g, '.').trim()).filter(Boolean);
  // re-join a sentence that only closes a bracket or is a stray fragment
  return out.reduce((a, x) => { if (a.length && (x.length < 14 || /^[)\]]/.test(x))) a[a.length - 1] += ' ' + x; else a.push(x); return a; }, []);
}
function fmtLine(raw) {
  let s = esc(raw), head = '';
  const v = s.match(/^v(\d+)(?:\s*[–-]\s*v?(\d+))?\s*[:,]\s*/);
  if (v) { head += `<span class="vb">v${v[1]}${v[2] ? '–' + v[2] : ''}</span>`; s = s.slice(v[0].length); }
  const lb = s.match(/^([A-Z0-9‘][^:.;]{1,42}):\s+/);
  if (lb && lb[1].replace(/\([^)]*\)/g, '').trim().split(/\s+/).length <= 6) { head += `<b>${lb[1]}:</b> `; s = s.slice(lb[0].length); }
  if (/\(1\)/.test(s) && /\(2\)/.test(s)) {
    const parts = s.split(/\s*\((\d)\)\s*/), intro = parts[0].replace(/[:,—–-]\s*$/, ''), items = [];
    for (let i = 2; i < parts.length; i += 2) items.push(parts[i].replace(/[;,]\s*(and|or)?\s*$/, '').replace(/\.\s*$/, ''));
    return `${head}${intro}${intro ? ':' : ''}<ol>${items.map(x => `<li>${x}</li>`).join('')}</ol>`;
  }
  return head + s;
}
function finHTML(f) {
  const HI = /ROI|Net per year|Net return|Payback|Profit|^Total|^Build cost/;
  const rows = f.rows.map(([k, v]) => {
    const sub = /^[—–-]\s/.test(k), key = sub ? k.replace(/^[—–-]\s*/, '').replace(/^\p{Ll}/u, c => c.toUpperCase()) : k;
    return `<tr class="${sub ? 'sub' : ''}${!sub && HI.test(k) ? ' hi' : ''}"><td>${esc(key)}</td><td>${esc(v)}</td></tr>`;
  }).join('');
  return `<div class="sec">Costs + returns</div><table class="fin">${rows}</table>${f.note ? `<div class="fnote">${esc(f.note)}</div>` : ''}`;
}
function storeHTML(st) {
  return `<div class="sec">Storage</div><table class="fin store">${st.rows.map(([k, v]) => `<tr${/^Capacity|^Finished rice/.test(k) ? ' class="hi"' : ''}><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>${st.note ? `<div class="fnote snote">${esc(st.note)}</div>` : ''}`;
}
function cardHTML(d) {
  const all = d.bullets ? d.bullets.slice() : sentences(d.notes);
  let lead = d.lead || '';
  if (!lead && all.length > 1 && !/^v\d+/.test(all[0]) && !/^[A-Z0-9‘][^:.;]{1,42}:\s/.test(all[0]) && all[0].length < 240) lead = all.shift();
  if (!lead && all.length === 1) lead = all.shift();
  const costRow = d.finance && d.finance.rows.find(([k]) => /^(Build cost|Total)/.test(k));
  const facts = [['Size', d.size], ['Area', d.area], ['Storage', d.storage && d.storage.capacity], ['Build cost', costRow && costRow[1].split(' (')[0]]].filter(([, v]) => v);
  return `<button class="x" aria-label="Close">×</button>
    <div class="ihead"><span class="st st-${d.status}">${STATUS_TXT[d.status] || esc(d.status)}</span>${d.round ? `<span class="rdchip">Round ${d.round}</span>` : ''}</div>
    <h3>${esc(d.name)}</h3>
    ${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<div class="fact${k === 'Build cost' ? ' cost' : k === 'Storage' ? ' cap' : ''}"><span>${k}</span>${esc(v)}</div>`).join('')}</div>` : ''}
    ${lead ? `<p class="lead">${fmtLine(lead)}</p>` : ''}
    ${all.length ? `<ul class="pts">${all.map(x => `<li>${fmtLine(x)}</li>`).join('')}</ul>` : ''}
    ${d.storage ? storeHTML(d.storage) : ''}
    ${d.finance ? finHTML(d.finance) : ''}
    ${d.compare ? '<button class="cmp">Compare all six</button>' : ''}`;
}

// ---------- compare card for the front-zone variations ----------
function showCompare() {
  const C = variants.COMPARE, rows = [['Build cost', 'capex'], ['Built area', 'built'], ['Net return', 'net'], ['ROI', 'roi'], ['Payback', 'payback'], ['Effort', 'effort'], ['Main risk', 'risk']];
  info.innerHTML = `<button class="x" aria-label="Close">×</button><div class="st st-review">Front zone · 6 variations</div><h3>Compare the 6 variations</h3>
    <div class="kv"><span>Site</span>1–3 use the whole front zone, ≈28,200 sq ft ≈ 6.3 kanal (only the mill’s main road kept). 4–6 keep the original layout (shop row, mill front, stores A + B, staff flats, trolley strip) and replace only the petrol pump, so their build cost includes those parts (≈ Rs 6.4–8.5 cr).</div>
    <table class="fin cmpt"><tr><th></th>${C.map(c => `<th>${c.short}</th>`).join('')}</tr>${rows.map(([l, k]) => `<tr><td>${l}</td>${C.map(c => `<td>${c.compare[k]}</td>`).join('')}</tr>`).join('')}</table>
    <p class="fnote">All figures are planning estimates in PKR (Nov 2026 prices), land already owned (≈ Rs 4.8 cr at FBR value, not included). Click a variation in the 3D view for its breakdown, or use the Front zone dropdown (“On the plot”) to see each one standing on the real site.</p>`;
  info.classList.add('wide', 'xwide'); info.hidden = false;
  info.querySelector('.x').onclick = () => { info.hidden = true; info.classList.remove('xwide'); };
}
document.getElementById('compareBtn').addEventListener('click', () => { goTo('compare'); state.view = 'variants'; syncMenu(); showCompare(); });


// ---------- v34: menu — views grouped by area in dropdowns, filtered by the land switch ----------
// A view with back:true exists only in Extended Land, back:false only in Current Land; the rest show in both.
const MENU = [
  ['Front zone', [['front', 'Front zone'], ['pump', 'Petrol pump (option)'], ['holding', 'Trolley strip (behind the pump)'], ['holdingIn', 'Under the trolley roof'],
    ['staff', 'Staff flats'], ['staffIn', 'Inside the staff flats'], ['frontStore', 'Stores + flats block'], ['xFrontLawn', 'Mill front lawn + mosque'], ['xMosque', 'Mosque + rest area']]],
  ['Rice mill', [['rice', 'Rice mill'], ['saila', 'Saila plant'], ['hall', 'Inside the hall'], ['riceYard', 'Open yard (saila access)'], ['ops', 'Rice mill office'],
    ['drying', 'Paddy store + drying yard'], ['xGodown', 'Paddy store + godown (was the drying yard)'], ['xGodownIn', 'Inside the paddy godown'], ['storeRoof', 'Store roof solar'], ['backLane', 'Back lane (finished goods)'], ['junction', 'Road junctions'], ['weighbridge', 'Weighbridge (end of the road)'], ['flowCurrent', 'Material flow (trucks + process)']]],
  ['Flour mill', [['flour', 'Flour mill'], ['flourIn', 'Inside the flour mill'], ['xFlourFront', 'Flour mill front (lay-by)']]],
  ['East block', [['east', 'East block'], ['hq', 'Office + flats (one building)'], ['hqBack', 'Lawn + backyard'], ['hqIn', 'Inside the offices'],
    ['farm', 'Organic farm'], ['farmer', 'Farmer + livestock'], ['underSolar', 'Under the solar shed'], ['underSolarTop', 'Solar shed from above']]],
  ['Head office', [['xHq', 'Head office + apartment'], ['xHqIn', 'Ground floor · offices'], ['xHqFirst', '1st floor · family + guests'], ['xHqSecond', '2nd floor · bedrooms'],
    ['xHqRoof', 'Roof terrace'], ['xParking', 'Parking shed']]],
  ['Land behind', [
    ['Gate + flour side', [['backFlow', 'Material flow (land behind)'], ['backGate', 'Back gate + weighbridge 2'], ['backQc', 'Solar shed + QC lab'], ['backTrolleys', 'Trolley lane by the silos'], ['backFlour', 'Wheat silos + truck bays'],
      ['backFlats', 'Staff flats + houses'], ['backHouses', 'Houses on the second street'], ['backGuard', 'Guard post at the farms gate'], ['backStreet', 'Second street + footpaths']]],
    ['Rice side', [['backRice', 'Drying floor (all the drying)'], ['backBelt', 'Belt to the saila'], ['backOpening', 'South wall opened (rice side)']]],
    ['Farms + solar', [['backFarmW', 'Smart farm (rice side)'], ['backFarmWGh', 'Inside the greenhouse'], ['backRound', 'Roundabout (chowk)'], ['backFarms', 'Smart farms'], ['backGreenhouse', 'Inside a greenhouse'], ['backFarmer', 'Farmer + cow shed'], ['backSolar', 'Solar farm + hens'], ['backHens', 'Hens under the panels']]],
  ]],
];
MENU.push(['Ultra Extended Land', [
  ['Gates + front', [['ultraFlow', 'Material flow (three gates)'], ['ultraFront', 'From the highway'], ['ultraGate', 'Rice gate yard + weighbridges'], ['ultraCarGate', 'Car gate + car lane'], ['ultraBlock', 'Highway block'], ['ultraDrive', 'Front drive'], ['ultraFlourGate', 'Flour gate + weighbridges']]],
  ['Rice side', [['ultraRice', 'Rice spine + paddy godown'], ['ultraGodown', 'Paddy godown (was the drying yard)'], ['ultraGodownIn', 'Inside the paddy godown'], ['ultraGodownLanes', 'Truck lanes round the godown'], ['ultraDocks', 'East docks lane + truck strip'], ['ultraHall', 'Inside the hall'], ['ultraRicePark', 'Rice office parking'], ['ultraHub', 'Rice hub · drying floor (all the drying)'], ['ultraBelt', 'Belt to the saila'], ['ultraDryExt', 'Drying floor to the back wall (option)'], ['ultraDryExtS', 'Drying floor to the back wall (option)'],
    ['ultraFarmW', 'Smart farm (rice side)'], ['ultraFarmWGh', 'Inside the greenhouse'], ['ultraFarmGate', 'Hub gate + farm gate'], ['ultraSolar', 'Solar farm + hens']]],
  ['People + flour side', [['ultraHq', 'Head office (on the front drive)'], ['ultraHqIn', 'Head office · ground floor'], ['ultraHqParking', 'Head office parking'], ['ultraFlour', 'Flour yard · bays · truckers’ rest'], ['ultraFlourPark', 'Flour office parking'], ['ultraSilos', 'Wheat silos (behind the mill)'], ['ultraWheatBelt', 'Wheat belt over the mill'], ['ultraFree', 'Land kept free'], ['ultraFarmFree', 'Smart farm on the free land (option)'], ['ultraSolarFree', 'Solar farm on the free land (option)'], ['ultraRound', 'Roundabout (chowk)'], ['ultraFlats', 'Staff flats + houses'], ['ultraGreen', 'Green belt (houses street)'], ['ultraFarms', 'Smart farms']]],
]]);
const VARS = [['variants', 'All six'], ['var1', '1 · Petrol pump'], ['var2', '2 · Restaurant + motel'], ['var3', '3 · Market'], ['var4', '4 · Shops + flats'], ['var5', '5 · Godowns + restaurant'], ['var6', '6 · Trade centre + karahi']];
const LAND_NOTE = {
  current: 'The original vision, on the land the mill owns today.',
  extended: 'With ≈4 acres behind the mill bought (up to the red line): back gate, all the drying on the floor behind, silos, flats, 6 houses, smart farm on the rice side, a roundabout; in the compound the ≈2,800 t paddy godown where the drying yard was, head office with the family apartment, mill front lawn + mosque.',
  super: 'With all ≈6.1 acres behind the mill bought: as Extended Land, plus the solar farm + hens, a bigger drying floor and the smart farms south of the second street; the roundabout is where Extended Land has it and the main road carries on past it to the packhouse.',
  ultra: 'Extended Land’s land behind (to the red line) + the fields east of the main road up to the highway (≈9.9 acres in all), with the rice gate, a car gate beside it and the flour gate, so trucks and people never share a road; between them on the highway, a block for the front-zone options (Front zone ▸ Highway block). Behind, as Extended Land: a shorter drying floor inside the hub’s loop, the smart farm on the rice side, a green belt by the houses street, no solar farm.',
  superultra: 'All the land behind + the fields east of the main road up to the highway (≈12.1 acres in all), laid out as Option A: the rice gate, a car gate beside it and the flour gate, so trucks and people never share a road; between them on the highway, a block for the front-zone options (Front zone ▸ Highway block). Fixed: the flour mill, the paddy store, the saila plant. One paddy godown where the drying yard was, all the drying on the hub’s floor behind, the solar farm + hens and the smart farms south of the houses street.',
};
const inLand = (v) => { const w = VIEWS[v] || {}, b = w.back; if (state.back && state.ultra) return (!!w.land && landFits(w)) || ULTRA_SHARED.includes(v); if (b === undefined) return true; if (b !== state.back) return false; return !w.land || landFits(w); };   // v40: land: 'super' / 'ext'; v43: 'ultra' (only its own views + the kept buildings); v53: + 'ultraS' / 'ultraC'
function optionsHTML(items) {
  return items.map(it => Array.isArray(it[1])
    ? (it[1].some(([v]) => inLand(v)) ? `<optgroup label="${it[0]}">${optionsHTML(it[1])}</optgroup>` : '')
    : (inLand(it[0]) ? `<option value="${it[0]}">${it[1]}</option>` : '')).join('');
}
function buildMenu() {
  const vm = document.getElementById('viewMenu'); if (!vm) return;
  vm.innerHTML = MENU.map(([g, items]) => {
    const opts = optionsHTML(items); if (!opts) return '';
    const gl = g === 'Ultra Extended Land' && landKey() === 'superultra' ? 'Super Ultra Extended Land' : g;   // v53: the same view list, named for the land shown
    return `<label class="vrow"><span>${gl}</span><select data-group="${g}"><option value="" disabled>Choose a view…</option>${opts}</select></label>`;
  }).join('');
  vm.querySelectorAll('select').forEach(sel => sel.addEventListener('change', () => { unfocus(sel); if (sel.value) goTo(sel.value); }));
  const ln = document.getElementById('landNote'); if (ln) ln.textContent = LAND_NOTE[landKey()];
  syncMenu();
}
function syncMenu() {
  document.querySelectorAll('.quick [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === state.view));
  document.querySelectorAll('#viewMenu select').forEach(sel => {
    const has = !!sel.querySelector(`option[value="${state.view}"]`);
    sel.value = has ? state.view : ''; sel.classList.toggle('on', has); sel.classList.toggle('idle', !has);
  });
  const vs = document.getElementById('varSel');
  if (vs) { const has = VARS.some(([v]) => v === state.view); vs.value = has ? state.view : ''; vs.classList.toggle('on', has); vs.classList.toggle('idle', !has); }
}
{ // two lines of the note; a click shows the rest
  const ln = document.getElementById('landNote'); ln.addEventListener('click', () => ln.setAttribute('aria-expanded', ln.classList.toggle('open')));
}
{
  const vs = document.getElementById('varSel');
  vs.innerHTML = '<option value="" disabled>Choose…</option>' + VARS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  vs.addEventListener('change', () => { unfocus(vs); if (vs.value) goTo(vs.value); });
}

{ // quality menu: the page starts again with the choice, as the drawing canvas is made once
  const qs = document.getElementById('qualSel'); qs.value = level;
  qs.addEventListener('change', () => {
    unfocus(qs); try { localStorage.setItem('gx3d.quality', qs.value); } catch (err) { /* storage unavailable: ?q= below still works */ }
    const u = new URL(location.href); u.searchParams.set('q', qs.value); location.replace(u);
  });
}

{ // movement on or off, a switch like the cut-away's
  const m = document.createElement('div'), can = motion.canMove(), name = (on) => on ? 'On' : 'Off'; m.className = 'seg'; m.id = 'motionSeg'; m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'Motion');
  m.title = can ? level === 'high' ? 'Trucks on their routes, people at work, traffic, smoke and wind' : 'Trucks, some of the people at work, traffic, smoke and wind; High has them all' : 'Low quality stands still: choose Medium or High for movement'; m.innerHTML = '<span>Motion</span>' + [0, 1].map(v => `<button data-motion="${v}"${can ? '' : ' disabled'}>${name(v)}</button>`).join('');
  const show = () => m.querySelectorAll('button').forEach(b => { const on = +b.dataset.motion === +motion.isOn(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  m.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { motion.set(b.dataset.motion === '1'); show(); } }); show(); document.getElementById('cutSeg').after(m);
}

// ---------- keyboard (v21; v49 relative to the camera; v52 W/S level): W/S forward/back the way the camera faces (level, no
// zooming in), A/D sideways, R/F up/down, Q/E turn the camera where it stands, Shift = 5× faster ----------
const keys = new Set();
const typing = (e) => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); };
window.addEventListener('keydown', e => {
  if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'shift') { keys.add('shift'); return; }
  if (k === 'escape') { if (!info.hidden) info.querySelector('.x')?.click(); return; }
  if (k === 'h' && !e.repeat) { setHud(document.getElementById('hud').hidden); return; }
  if (k.length === 1 && 'wasdqerf'.includes(k)) { keys.add(k); tween = null; e.preventDefault(); }
});
// ---------- v25: show / hide the sidebar (button or H) ----------
function setHud(show) {
  document.getElementById('hud').hidden = !show; document.getElementById('hudShow').hidden = show;
  try { localStorage.setItem('gx3d.hud', show ? '1' : '0'); } catch (err) { /* storage unavailable */ }
}
document.getElementById('hudHide').addEventListener('click', () => setHud(false));
document.getElementById('hudShow').addEventListener('click', () => setHud(true));
{
  let saved = null; try { saved = localStorage.getItem('gx3d.hud'); } catch (err) { /* storage unavailable */ }
  if (saved ? saved === '0' : matchMedia('(max-width: 700px)').matches) setHud(false);           // a phone starts with the picture, not with the menu over it
}
window.addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); if (e.key === 'Shift') keys.delete('shift'); });
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });   // v60: no key left held after switching away
const _kf = new THREE.Vector3(), _kr = new THREE.Vector3(), _km = new THREE.Vector3(), _ko = new THREE.Vector3();
const EYE_MIN = 4;                                                                        // ft: the camera never goes below this
function keyMove(dt) {
  if (!keys.size || (keys.size === 1 && keys.has('shift'))) return;
  const fast = keys.has('shift') ? 5 : 1;                                                // v52: Shift twice as fast as before (was 2.5)
  camera.getWorldDirection(_kf);
  if (Math.abs(_kf.y) > 0.98) _kf.set(0, 1, 0).applyQuaternion(camera.quaternion);       // looking straight down: forward = screen up
  _kf.y = 0; _kf.normalize();                                                             // v52: level — the camera's heading only, no pitch
  _kr.crossVectors(_kf, camera.up); if (_kr.lengthSq() < 1e-6) _kr.set(1, 0, 0); _kr.normalize();   // the camera's right, level
  const sp = Math.max(30, Math.max(camera.position.y, EYE_MIN) * 0.9) * fast * dt;        // faster when high up, slower near the ground
  _km.set(0, 0, 0);
  if (keys.has('w')) _km.add(_kf); if (keys.has('s')) _km.sub(_kf); if (keys.has('d')) _km.add(_kr); if (keys.has('a')) _km.sub(_kr);
  if (keys.has('r')) _km.y += 1; if (keys.has('f')) _km.y -= 1;
  let moved = false;
  if (_km.lengthSq() > 0) {
    _km.normalize().multiplyScalar(sp);
    if (camera.position.y + _km.y < EYE_MIN) _km.y = EYE_MIN - camera.position.y;
    camera.position.add(_km); controls.target.add(_km); moved = true;
  }
  const rot = (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0);                         // v22: Q/E swapped at Saad's request; v49: the camera turns on the spot
  if (rot) { _ko.copy(controls.target).sub(camera.position).applyAxisAngle(camera.up, rot * 1.1 * fast * dt); controls.target.copy(camera.position).add(_ko); moved = true; }
  if (moved) {                                                                            // keep the orbit centre on the ground where the camera looks
    _kf.copy(controls.target).sub(camera.position).normalize();                          // (the camera turns to it on the next controls.update)
    const t = _kf.y < -0.02 ? -camera.position.y / _kf.y : controls.target.distanceTo(camera.position);
    controls.target.copy(camera.position).addScaledVector(_kf, THREE.MathUtils.clamp(t, controls.minDistance + 1, controls.maxDistance - 1));
  }
}

// ---------- compass ----------
const needle = document.getElementById('needle');

// ---------- loop ----------
function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  look.resize(w, h); css.setSize(w, h);
}
window.addEventListener('resize', resize);
let stopped = 0; const gone = Object.assign(document.createElement('div'), { id: 'loading', textContent: 'The 3D view stopped. Load the page again.' }); gone.setAttribute('role', 'alert');
renderer.domElement.addEventListener('webglcontextlost', () => { stopped = setTimeout(() => document.body.append(gone), 3000); });
renderer.domElement.addEventListener('webglcontextrestored', () => { clearTimeout(stopped); gone.remove(); look.relight(); props.dirty = true; });   // the browser took the graphics card away and gave it back (phones): what was drawn once must be drawn again
const clock = new THREE.Clock();
let lastFar = null, lastLow = null, owed = 0;                                           // owed: seconds since the last drawn frame
const _pc = new THREE.Vector3(), _pt = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05), flying = !!tween; owed += dt;
  if (tween) {
    tween.k = Math.min(1, tween.k + dt / 1.3);
    const e = tween.k < .5 ? 4 * tween.k ** 3 : 1 - (-2 * tween.k + 2) ** 3 / 2;
    camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e);
    if (tween.k >= 1) tween = null;
  }
  keyMove(dt);
  controls.update();
  if (state.flow) flow.tick(dt);
  const low = camera.position.y < 30, moved = _pc.distanceToSquared(camera.position) + _pt.distanceToSquared(controls.target) > 1e-5; if (moved) { _pc.copy(camera.position); _pt.copy(controls.target); }
  if (!motion.due(moved || flying || props.dirty || props.busy || !window.__ready, state.flow)) return;   // at rest the page draws 30 times a second for the movement alone, 4 without it
  const far = camera.position.distanceTo(controls.target) > 720 || camera.position.y < 70;
  if (far !== lastFar || low !== lastLow) { lastFar = far; lastLow = low; updateLabels(); }
  else if (labels.due(moved) || ((state.cut > 0 || low) && (++_fc % 15 === 0))) updateLabels();   // keep cut-away room labels to the area in view
  const az = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
  needle.style.transform = `rotate(${(az * 180 / Math.PI).toFixed(1)}deg)`;
  motion.tick(owed); owed = 0; ground.tick(camera);
  const redraw = props.update(camera, state.cut); motion.follow(redraw); look.render(redraw); css.render(scene, camera);
  if (!window.__ready && !props.busy) window.__ready = true;                              // the finished picture is on screen
}
goTo('overview', true);
applyOptions();
applyFront();
applyHw();      // v54: only the chosen highway block option
applyMill();   // v27 fix: show only the selected stores + flats option at load
applyBack();
applyFree();
window.__view = goTo; window.__card = cardHTML;
window.__scene = scene; window.__camera = camera; window.__controls = controls; window.__cam = (p, t) => { camera.position.set(...p); controls.target.set(...t); controls.update(); }; window.__renderer = renderer; window.__props = props; window.__look = look; window.__level = level; window.__motion = motion;
frame();
