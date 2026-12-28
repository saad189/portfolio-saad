// Draws the catalogue models (../../mill-models/models/*.js) that the areas place, from one shared pool of instanced meshes.
//
// PLACING A MODEL, from any area file:
//   import { place, decal } from '../lib.js';
//   place(g, 'cow', 412, -536, 0.3, { variant: 'grazing', heading: Math.PI / 2, seed: 2 });
//
//   place(parent, model, x, y, z, options) → the marker. x, y are plan feet in the parent's own frame, z is the height of the floor there.
//   Put it in the group that already has the right flags (back, superOnly, cut, hw …): the model is drawn exactly when its parents show.
//   A click on it opens the card of the nearest parent with info. Never merge, clone or restyle the marker; there is nothing to draw in it.
//     variant   one of the names below; left out = the first one
//     heading   turn in radians, the front looks that way: 0 north, Math.PI / 2 west, Math.PI south, -Math.PI / 2 east. To look at a point: Math.atan2(-dx, dy)
//     seed      any whole number from 1 (an index will do). It is folded into the few looks each model has, see SEEDS: more looks = more draw calls
//     scale     a number, or [across, up, along]
//     height    wanted height in ft: scales the model to it (then scale is on top of that)
//     tint      0xrrggbb multiplied over the whole model; keep it near white
//     near      true for people and small things indoors: drawn only in cut-away or when the camera is within 120 ft
//     route     { a: [x, y], b: [x, y], speed: 45 }   a vehicle that may drive from a to b and start again at a (ft per second, same frame as x, y)
//     walk      { a: [x, y], b: [x, y], speed: 4 }    a person who may walk from a to b and back
//               both only tag it: without movement (js/motion.js) it stands at x, y
//     idle      'paddy rakers': hidden while a route or job with one of these ids runs (js/work.js, which moves the trucks and people at work)
//   The old builders (truck, car, tractor, person, waterTank, acUnit, trees) place models too; give these options as their last argument, plus
//     o.z for the height of the floor under a vehicle (0.3 if left out, the usual paving) and o.model ('woman', 'guard') for person(). car() never picks the 17 ft pickup by itself.
//
//   decal(g, x, y, w, d, kind, heading, z): a flat stain on the ground, w × d ft. kind 'tracks' (tyre marks along d, north at heading 0), 'oil', 'dust',
//     'paddy' (spilt grain). z = top of the ground there (0.3 if left out). It is merged with the area, so many cost one draw.
//
// MODELS: variants (size across × along × high in ft, front to the north). Origin: centre of the footprint, standing on z.
//   cow standing|grazing|lying|calf (2×6.6×4.9)      buffalo standing|grazing|lying (2.4×7.4×4.4)      goat standing|browsing|lying|kid (1×3.8×4.5)      hen hen|pecking|rooster
//   man standing|walking|talking|writing|sitting (seat 1.8 ft high)      woman standing|walking|carrying      worker raking|carrying|carrying jute|shovelling|sweeping|standing|walking      guard standing|saluting
//   truck 'paddy sacks'|empty|tarpaulin|'white sacks' (8×29.6×12.6)      tanker 'cream and red'|'cream and green' (7.8×32×9.3)      tractor 'with paddy trolley'|'empty trolley' (7×24.8×7)|'tractor only' (5.8×10.2×7)
//   car sedan (6.4×14.6×4.8)|hatchback (5.6×10.8×4.7)|pickup (6.6×17.2×5.9)      motorbike parked|'with milk cans' (2.2×6×3.3)      rickshaw empty|loaded (4.4×10.8×6)
//   shisham mature (27×27×32)|young (12×12×15.7)      eucalyptus tall (54 high)|row (50 high)      palm 'date palm' (27 high)|small (9 high)
//   shrub 'round hedge plant'|bougainvillea|roses|'potted plant'      wheat green|ripe|paddy      vegetables cabbage|tomato|okra|seedlings      grass lawn|'long grass' (these three are 10 × 10 ft tiles)
//   shed godown|'open side' (68×52×32)      house 'one storey' (38×34×21.5)|'two storey'      shop open|closed|'tyres and oil'|'dhaba and rice' (25×25×15.7)      mosque 'white + green' (40×39×44)|'one minaret' (41×42×44)
//   gate open|closed (30 ft opening, its centre is the origin)      silo 'flat bottom'|'hopper bottom' (36 across, 45 high)      elevator tall (49)|short (29)      boiler (20×35×60)
//   soaktank single|pair      weighbridge default|'cabin to the right' (78 across × 22)      sacks 'pallet stack'|'small pile'|single      paddyheap heap|spread|windrow      charpai plain|'with bedding' (6×3.2, seat 1.8)
//   watertank black|blue|white (7 high)      acunit      solarpanel 'ground table'|'flush row'      dispenser      lamp 'single arm'|'double arm' (24 high)|'wall lamp'
import * as THREE from 'three';
import { PLACED, MISSING } from './lib.js';
import { MODELS } from '../../mill-models/models/list.js';

// looks per model. Each look × variant × material is one draw call per version, and the first animal of a kind takes 0.2 s or more to build
const SEEDS = { man: 3, woman: 3, worker: 2, guard: 1, truck: 3, car: 6, tractor: 2, tanker: 1, shisham: 3, eucalyptus: 3, shed: 1, house: 2, mosque: 1, gate: 1, silo: 1, elevator: 1, boiler: 1, soaktank: 1, weighbridge: 1, watertank: 1, acunit: 1, solarpanel: 1, dispenser: 1, lamp: 1, charpai: 1, grass: 1, cow: 2, buffalo: 1, goat: 2, hen: 1 }, SEEDS_ELSE = 2;
const HIDE_BEYOND = { hen: 250 }, FAR_ONLY = new Set(['hen', 'grass']);   // ft; and models that never need their close version
const BIG = new Set(['truck', 'tanker', 'tractor', 'shisham', 'eucalyptus']);   // their close and far versions differ most, so they change further away
const NEAR_FT = 120, MOVE_FT = 15;                                        // when `near` things show; how far the camera goes before versions are chosen again
const CAP = { high: 400000, medium: 200000, low: 0 };                     // most triangles in close versions at once

// widest picture per level in px: [plain, those with lettering, painting or many leaves in one picture]; reliefs get half. High keeps them as drawn; the others would only show more within 10-20 ft
const PICTURE = { medium: [512, 1024], low: [256, 512] }, FINE = new Set(['truck-art', 'shop-signs closed', 'shop-signs tyres and oil', 'shop-signs dhaba and rice', 'mill-atlas', 'leaf-garden', 'leaf-veg', 'sack-cloth', 'sack-cloth-flour']);

const models = {}, shapes = new Map(), pools = new Map(), entries = [], copies = [];
let cap = CAP.medium, picture = PICTURE.medium, moving = false, queue = [], idle = [], again = false, stillSince = 0;
const _last = new THREE.Vector3(Infinity), _prev = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _c = new THREE.Color();

// the models draw their pictures for the catalogue, where they are seen close: here a smaller copy goes to the graphics card
function smaller(m) {
  for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) {
    const t = m[k], c = t?.image, w = picture?.[+FINE.has(t?.name)] / (k === 'normalMap' ? 2 : 1); if (!w || !c?.getContext || c.width <= w || /-(colour|normal|rough)$/.test(t.name)) continue;   // the surfaces have their own size
    const s = document.createElement('canvas'), g = s.getContext('2d'); s.width = w; s.height = Math.round(c.height * w / c.width); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, s.height);
    t.dispose(); t.image = s; t.needsUpdate = true;
  }
}
// one version (lod 0 close, 1 far) of one look, built on first need
function shape(key, lod) {
  const k = key + '|' + lod; if (shapes.has(k)) return shapes.get(k);
  const [model, variant, seed] = key.split('|'), g = models[model].build({ variant, lod, seed: +seed }), s = { parts: g.children, tris: 0, box: new THREE.Box3().setFromObject(g) };
  g.children.forEach(o => { s.tris += o.geometry.attributes.position.count / 3; smaller(o.material); });
  shapes.set(k, s); return s;
}
function pool(e, lod) {
  const k = e.key + '|' + lod + (e.mover ? '|m' : ''); if (pools.has(k)) return pools.get(k);
  const n = entries.filter(x => x.key === e.key && x.mover === e.mover).length, q = { n: 0, on: 0, list: [], meshes: [] };
  q.meshes = shape(e.key, lod).parts.map(o => {
    const m = new THREE.InstancedMesh(o.geometry, o.material, n); m.name = k; m.userData.pool = q;
    m.castShadow = o.castShadow && !(moving && e.mover) && o.geometry.attributes.position.count / 3 > shape(e.key, lod).tris * 0.05;   // not a car's windows and trims: a draw each for a shadow nobody sees
    m.receiveShadow = true; m.frustumCulled = false;
    m.setColorAt(0, _c.set(0xffffff)); m.instanceColor.array.fill(1);   // always there, so all pool meshes share one shader
    props.group.add(m); props.warm?.(m); return m;
  });
  pools.set(k, q); return q;
}
// size and click box of a marker, once, when it first comes near enough to be drawn
function fit(e) {
  const d = e.p.userData.place, s = shape(e.key, 1), b = s.box; if (d.height) e.p.scale.multiplyScalar(d.height / b.max.y);
  if (!s.click) { s.click = new THREE.BoxGeometry(...b.getSize(_v).toArray()); b.getCenter(_v); s.click.translate(_v.x, _v.y, _v.z); }
  e.p.geometry = s.click;                                                  // for the selection box only: a marker is not a mesh, so it is never drawn
  e.p.updateWorldMatrix(true, false);
  e.r = b.getSize(_v).length() / 2 * (d.work ? 1 : e.p.matrixWorld.getMaxScaleOnAxis()); e.ok = true;   // what works may be growing just now
}
const reach = (e) => 40 + (BIG.has(e.model) ? 10 : 6) * e.r;               // ft: nearer than this = close version
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function put(e, lod) {
  const q = pool(e, lod); e.lod = lod; e.q = q; e.out = !!e.off; set(e, q.n++); if (!e.out) swap(e, q.on++);
}
function set(e, i) { const q = e.q; e.i = i; q.list[i] = e; for (const m of q.meshes) { m.setMatrixAt(i, e.p.matrixWorld); m.setColorAt(i, _c.set(e.status ?? e.tint ?? 0xffffff)); } }
// a look that is not seen now (e.off, js/work.js) keeps its place in the pool, behind the q.on that are drawn
function swap(e, i) { if (e.i === i) return; const o = e.q.list[i]; set(o, e.i); set(e, i); }

// asked for as soon as this file runs, so they come in while main.js draws the surfaces
const loading = Promise.all(MODELS.flatMap(([, ms]) => ms.map(m => m[0])).filter(id => id !== 'surfaces').map(async id => {
  try { models[id] = await import(`../../mill-models/models/${id}.js`); } catch (err) { MISSING.add(id); console.warn('model not loaded:', id, err); }
}));

export const props = {
  dirty: true,                          // set it when anything was shown or hidden: the pool and the shadows are drawn again
  changed: false,                       // something came into or went out of sight by its distance alone in this frame (`near`, HIDE_BEYOND): its shadow must follow
  busy: false,                          // close versions are still being built (one a frame)
  built: 0,                             // performance.now() of the last frame that built a model (its time says nothing about the page's speed)
  warm: null,                           // surfaces.js puts it here: asks for the shaders of an object. Used until the first picture is ready
  group: new THREE.Group(), stats: {}, movers: [], problems: [], entries,

  load: () => loading,

  // after every area is built. o.level: 'high' | 'medium' | 'low'; o.moving: movers get no baked shadow
  init(scene, o = {}) {
    cap = CAP[o.level] ?? CAP.medium; picture = PICTURE[o.level]; moving = !!o.moving; this.group.name = 'props'; scene.add(this.group); scene.updateMatrixWorld(true);
    PLACED.forEach(p => {
      const d = p.userData.place, m = models[d.model]; if (!m) { this.problems.push(`unknown model '${d.model}'`); return; }
      if (cap && !d.walk && !d.work && (d.variant === 'walking' || (d.variant === 'carrying' && d.model !== 'woman'))) d.variant = 'standing';   // where others move, nobody is stuck in the middle of a step (Low is a still picture)
      if (d.variant !== undefined && !m.variants.includes(d.variant)) { this.problems.push(`unknown variant '${d.variant}' of ${d.model}`); d.variant = undefined; }
      const n = SEEDS[d.model] ?? SEEDS_ELSE, seed = ((Math.round(d.seed) - 1) % n + n) % n + 1, e = { p, model: d.model, key: `${d.model}|${d.variant ?? m.variants[0]}|${seed}`, tint: d.tint, near: !!d.near, mover: !!(d.route || d.walk || d.work), off: false, out: false, copy: null, lod: 1 };
      for (let a = p; a; a = a.parent) if (/^variant\d$/.test(a.name)) e.copy = copies.find(c => c.g === a) || copies[copies.push({ g: a, pts: [], seen: true }) - 1];   // the six side-by-side copies
      if (e.copy) e.copy.pts.push(new THREE.Vector3().setFromMatrixPosition(p.matrixWorld));
      p.updateMatrixWorld = () => {};                                    // three would work out the places of all 7,900 markers in every frame; whoever moves or reads one does it for that one (updateWorldMatrix)
      p.userData.entry = e; entries.push(e); if (e.mover) this.movers.push(p);
    });
    copies.forEach(c => { c.ball = new THREE.Sphere().setFromPoints(c.pts); c.ball.radius += 30; });
    if (this.problems.length) console.warn('props:', this.problems);
    idle = [...new Set(entries.map(e => e.key))];
  },

  // once a frame. Returns true when the shadows must be drawn again
  update(camera, cut = 0) {
    const ask = this.warm, asked = new Set(), scene = this.group.parent;     // first frame: the shaders of the land now, those of each model as it is built
    if (ask) { ask(scene, camera, scene); this.warm = (o) => { if (!asked.has(o.material)) { asked.add(o.material); ask(o, camera, scene); } }; }
    camera.updateMatrixWorld(); _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const c of copies) { const seen = _f.intersectsSphere(c.ball); if (seen !== c.seen) { c.seen = seen; if (shown(c.g)) this.dirty = true; } }
    this.changed = false; const shadows = this.dirty, now = performance.now(), far = camera.position.distanceToSquared(_last); if (!camera.position.equals(_prev)) { _prev.copy(camera.position); stillSince = now; }
    if (shadows || again || far > MOVE_FT * MOVE_FT) this.refresh(camera, cut);
    else if (queue.length) { shape(queue.shift(), 0); again = true; this.built = now; }
    else if (idle.length && now - stillSince > 1500) { const k = idle.shift(); if (!shapes.has(k + '|1')) { shape(k, 1); this.built = now; } }   // the other lands' models, while nothing moves
    this.busy = again || queue.length > 0; this.warm = null;
    return shadows || this.changed;
  },

  refresh(camera, cut = 0) {
    const st = this.stats = { hidden: 0, near: 0, far: 0, copy: 0, drawn: 0, close: 0, tris: 0 }, close = []; let left = cap;
    for (const q of pools.values()) q.n = q.on = 0;
    for (const e of entries) {
      e.q = null; if (!shown(e.p)) { st.hidden++; continue; }
      if (!e.c) { e.p.updateWorldMatrix(true, false); e.c = new THREE.Vector3().setFromMatrixPosition(e.p.matrixWorld); }
      e.d = camera.position.distanceTo(e.c);
      const away = e.near && !cut && e.d > NEAR_FT ? 'near' : e.d > (HIDE_BEYOND[e.model] ?? Infinity) ? 'far' : ''; if (!away !== !e.away) { e.away = away; this.changed = true; }
      if (!e.ok && away !== 'near') fit(e);                          // small things indoors wait: their models are not needed for the first picture
      if (away) { st[away]++; continue; }
      if (e.copy && !e.copy.seen) { st.copy++; continue; }
      st.drawn++;
      e.k = e.d / reach(e) / (e.lod ? 1 : 1.15);                       // under 1 = close; one that is close already stays so a little longer
      if (cap && !FAR_ONLY.has(e.model) && e.k < 1) close.push(e); else put(e, 1);
    }
    close.sort((a, b) => a.k - b.k); queue = [];
    for (const e of close) {
      const s = shapes.get(e.key + '|0'); if (!s && left > 0 && !queue.includes(e.key)) queue.push(e.key);
      if (s && s.tris <= left) { if (!e.off) left -= s.tris; st.close++; put(e, 0); } else { if (s) left = 0; put(e, 1); }
    }
    for (const q of pools.values()) for (const m of q.meshes) {
      m.count = q.on; m.visible = q.on > 0; if (!q.n) continue;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; m.boundingSphere = null; st.tris += q.on * m.geometry.attributes.position.count / 3;
    }
    _last.copy(camera.position); this.dirty = again = false;
  },

  // for motion.js: call it after changing a mover's position or rotation; only that model's instance is rewritten
  sync(p) {
    const e = p.userData.entry; if (!e.ok) return;
    p.updateWorldMatrix(false, false); e.c.setFromMatrixPosition(p.matrixWorld); if (!e.q) return;
    this.write(e); if (cap && (_last.distanceTo(e.c) < reach(e)) === !!e.lod) again = true;
  },

  write(e) {
    const q = e.q, turned = e.off !== e.out; if (turned) { e.out = e.off; swap(e, e.off ? --q.on : q.on++); }
    for (const m of q.meshes) { m.setMatrixAt(e.i, e.p.matrixWorld); m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; if (turned) { m.count = q.on; m.visible = q.on > 0; m.instanceColor.needsUpdate = true; } }
  },

  // the marker behind a hit on the pool, else the object itself
  marker: (hit) => hit.object.userData.pool ? hit.object.userData.pool.list[hit.instanceId].p : hit.object,
};
