// Node check of the mill compound: builds the whole scene with a fake canvas and tests every land, option and cut-away. No browser.
//   node scripts/mill-check/props-check.mjs [area file name, e.g. east]     (THREE_DIR=… for another three package)
// Exit code: 0 clean, 1 only placing mistakes in the area files (listed with file:line), 2 something in the swap layer itself is wrong.
import './node-env.mjs';
const JS = new URL('../../src/hidden/designs/mill-area/js/', import.meta.url), only = process.argv[2];
const THREE = await import('three'), L = await import(new URL('lib.js', JS)), { props } = await import(new URL('props.js', JS));
const core = [], site = [], bad = (list, t) => { if (!list.includes(t)) list.push(t); };

// accepted as they are: 'model x,y' (world plan feet, rounded) → why
const KNOWN = {};

// ---------- build, noting which line of which area file made each object ----------
Error.stackTraceLimit = 40; const gone = [], { add, remove } = THREE.Object3D.prototype;
THREE.Object3D.prototype.add = function (...a) {
  for (const o of a) if (o && !o._at) { const st = new Error().stack.split('\n'), m = st.map(l => l.match(/areas\/([\w-]+\.js):(\d+)/)).find(Boolean); o._at = m ? `${m[1]}:${m[2]}` : '?'; o._merged = /mergeByMaterial/.test(st[2]); }
  return add.apply(this, a);
};
THREE.Object3D.prototype.remove = function (...a) { for (const o of a) if (o && o.isMesh && !o._merged && o.parent) gone.push(o); return remove.apply(this, a); };
L.initTextures(); L.initMaterials(); await props.load(); L.MISSING.forEach(m => bad(core, `model did not load: ${m}`));
const scene = new THREE.Scene(), area = async (n) => (await import(new URL(`areas/${n}.js`, JS))).build(scene);
for (const a of ['context', 'storage', 'rice', 'east', 'flour', 'front', 'variants', 'highway']) await area(a);
{ const vw = new THREE.Group(); vw.userData.ultraOff = true; scene.add(vw); scene.children.filter(o => /^variant\d+InPlace$/.test(o.name)).forEach(o => vw.add(o)); }
for (const a of ['back', 'extended', 'ultra']) await area(a);
scene.updateMatrixWorld(true); const plain = []; scene.traverse(o => { if (o.isMesh) plain.push(o); });

// ---------- states: the same rules as landVis / applyCut / applyFront … in main.js ----------
const LANDS = { current: [0, 0, 0], extended: [1, 0, 0], super: [1, 1, 0], ultra: [1, 0, 1], superultra: [1, 1, 1] }, STATES = [];
for (const land in LANDS) for (let front = 0; front < 7; front++) for (let mill = 0; mill < 3; mill++) for (let hw = 0; hw < 8; hw++) for (let dry = 0; dry < 2; dry++) for (let cut = 0; cut < 4; cut++) for (const opt of [1, 0]) STATES.push({ land, front, mill, hw, dry, cut, opt });
const FLAGS = ['cut', 'upper', 'upper2', 'back', 'backOff', 'superOnly', 'extOnly', 'superOff', 'ultraOff', 'ultraOnly', 'dx', 'option', 'optionOff', 'fronts', 'mills', 'hw'];
const fronts = (u) => u.frontOrig ? [0] : u.frontVar ? [u.frontVar] : u.fronts;
const vis = (u, s) => { const [back, big, ul] = LANDS[s.land], f = fronts(u); return (!u.cut || !s.cut) && (!u.upper || s.cut < 3) && (!u.upper2 || s.cut < 2) && (!u.back || back) && (!u.backOff || !back) && (!u.superOnly || big) && (!u.extOnly || (back && !big)) && (!u.superOff || !big)
  && (!u.ultraOff || !ul) && (!u.ultraOnly || ul) && (!u.dx || (u.dx === 'on') === !!s.dry) && (!u.option || s.opt) && (!u.optionOff || !s.opt) && (!f || f.includes(s.front)) && (!u.mills || u.mills.includes(s.mill)) && (!u.hw || u.hw.includes(s.hw)); };
const own = (o) => { const u = o.userData, f = fronts(u); return FLAGS.map(k => k === 'fronts' ? f && 'f' + f : u[k] && k + (u[k] === true ? '' : u[k])).filter(Boolean).join(','); };
const sigs = new Map();                                                                  // a chain of flagged parents → the states it shows in, as bits
const seenIn = (o) => {
  const c = [], k = []; let top = o; for (let p = o; p; p = p.parent) { top = p; const s = own(p); if (s) { c.push(p.userData); k.push(s); } }
  if (top !== scene) return null; const key = k.join('|');
  if (!sigs.has(key)) { const b = new Uint8Array(STATES.length); STATES.forEach((s, i) => { b[i] = c.every(u => vis(u, s)) ? 1 : 0; }); sigs.set(key, b); }
  return sigs.get(key);
};
const together = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] && b[i]) return STATES[i]; return null; };
const say = (s) => s.land + (s.front ? ' front ' + s.front : '') + (s.mill ? ' mill ' + s.mill : '') + (s.hw ? ' highway ' + s.hw : '') + (s.dry ? ' dry' : '') + (s.cut ? ' cut ' + s.cut : '') + (s.opt ? '' : ' options off');
const tris = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
const totals = () => { const by = new Map(), t = new Float64Array(STATES.length); let n = 0; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { const b = seenIn(o); by.set(b, (by.get(b) || 0) + tris(o)); n++; } }); for (const [b, k] of by) for (let i = 0; i < t.length; i++) if (b[i]) t[i] += k; return { t, n }; };
const before = totals();


// everything solid, as triangles in a 12 ft grid, taken before the scene merge so names and lines are still known
const CELL = 12, grid = new Map(), wide = [], T = [], TM = [], v = new THREE.Vector3(), cells = (b, fn) => { for (let x = Math.floor(b[0] / CELL); x <= Math.floor(b[1] / CELL); x++) for (let z = Math.floor(b[2] / CELL); z <= Math.floor(b[3] / CELL); z++) fn(x * 10007 + z); };
for (const o of plain) {
  o._bits = seenIn(o); if (o.isInstancedMesh || o.renderOrder || o.material === L.M.decal) continue;
  const p = o.geometry.attributes.position, ix = o.geometry.index;
  for (let i = 0; i < tris(o) * 3; i += 3) {
    const b = [1e9, -1e9, 1e9, -1e9], k = TM.push(o) - 1;
    for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld); T.push(v.x, v.y, v.z); b[0] = Math.min(b[0], v.x); b[1] = Math.max(b[1], v.x); b[2] = Math.min(b[2], v.z); b[3] = Math.max(b[3], v.z); }
    if (b[1] - b[0] < 1500) cells(b, q => { grid.has(q) ? grid.get(q).push(k) : grid.set(q, [k]); }); else wide.push(k);   // the fields and the highway
  }
}
const tri = new THREE.Triangle(), inv = new THREE.Matrix4(), wb = new THREE.Box3();
function hits(box, m4, bits) {                                                          // solid meshes that cross a box standing at m4, with a state in which both show
  inv.copy(m4).invert(); wb.copy(box).applyMatrix4(m4); const out = new Map(), done = new Set();
  cells([wb.min.x, wb.max.x, wb.min.z, wb.max.z], q => { for (const k of grid.get(q) || []) {
    if (done.has(k) || out.has(TM[k])) continue; done.add(k); const c = k * 9;
    if (Math.max(T[c + 1], T[c + 4], T[c + 7]) < wb.min.y || Math.min(T[c + 1], T[c + 4], T[c + 7]) > wb.max.y) continue;
    [tri.a, tri.b, tri.c].forEach((p, j) => p.fromArray(T, c + j * 3).applyMatrix4(inv));
    if (box.intersectsTriangle(tri)) { const s = together(bits, TM[k]._bits); if (s) out.set(TM[k], s); }
  } });
  return out;
}
const matName = new Map(Object.entries(L.M).map(([k, m]) => [m, k])), nameOf = (o) => { let p = o; while (p && !p.name) p = p.parent; const m = [].concat(o.material)[0]; return `${matName.get(m) || m.name || 'mesh'} of ${p ? p.name : '?'} (${o._at})`; };
plain.forEach(o => { o._name = nameOf(o); });

// ---------- the page's own order from here ----------
const picks = [...L.PICK], frees = [...L.FREE]; L.mergeByMaterial(scene); props.init(scene, { level: 'medium' }); props.problems.forEach(p => bad(core, p)); scene.updateMatrixWorld(true);
const camera = new THREE.PerspectiveCamera(38, 1.6, 2, 9000); camera.position.set(700, 520, 260); camera.lookAt(205, 0, -300);
const spot = (e) => { v.setFromMatrixPosition(e.p.matrixWorld); return `${e.model} ${v.x.toFixed(0)},${(-v.z).toFixed(0)}`; };
const report = (e, what) => { if (!KNOWN[spot(e)] && (!only || e.p._at.startsWith(only))) bad(site, `${e.p._at}  ${spot(e)} (${e.key.split('|')[1]}) ${what}`); };

// 1. every marker is in the scene and shows somewhere
for (const e of props.entries) { e.bits = seenIn(e.p); if (!e.bits) { bad(core, `marker outside the scene: ${e.model} ${e.p._at}`); e.bits = new Uint8Array(STATES.length); } else if (!e.bits.includes(1)) report(e, 'never shows in any state'); }
// 4. click targets and free zones are still there
const inside = (o) => { while (o.parent) o = o.parent; return o === scene; };
picks.filter(o => !inside(o)).forEach(o => bad(core, `click target left the scene: ${o.userData.info.name}`)); frees.filter(o => !inside(o)).forEach(o => bad(core, `free zone left the scene: ${o.type} ${o._at}`));
// 3. the merge changes nothing that is seen
const after = totals(); STATES.map((s, i) => [s, before.t[i], after.t[i]]).filter(([, a, b]) => Math.abs(a - b) > 0.5).slice(0, 4).forEach(([s, a, b]) => bad(core, `merge changed the picture in ${say(s)}: ${a} → ${b} triangles`));

// 2. in every state the pool draws what the flags say, less what it reports as left out
const flagged = new Map(); scene.traverse(o => { const k = own(o); if (k) flagged.has(k) ? flagged.get(k).push(o) : flagged.set(k, [o]); });
let wrong = 0; const per = {}, t0 = performance.now();
STATES.forEach((s, i) => {
  for (const on of flagged.values()) { const y = !!vis(on[0].userData, s); if (on[0].visible !== y) on.forEach(o => { o.visible = y; }); }
  props.dirty = true; props.update(camera, s.cut); const st = props.stats, want = props.entries.reduce((n, e) => n + e.bits[i], 0);
  if ((st.drawn + st.near + st.far + st.copy !== want || st.drawn + st.near + st.far + st.copy + st.hidden !== props.entries.length) && wrong++ < 4) bad(core, `pool count in ${say(s)}: ${JSON.stringify(st)}, the flags say ${want}`);
  if (!(s.front || s.mill || s.hw || s.dry || s.cut) && s.opt) { let m = 0; scene.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh) m++; }); per[s.land] = { props: st.drawn, 'left out near/far/copy': `${st.near}/${st.far}/${st.copy}`, 'prop triangles': Math.round(st.tris), 'prop draws': props.group.children.filter(o => o.visible).length, 'other triangles': Math.round(after.t[i]), 'other meshes': m }; }
});
console.log(`${STATES.length} states, ${props.entries.length} markers, ${new Set(props.entries.map(e => e.key)).size} looks, non-prop meshes ${before.n} → ${after.n}, ${((performance.now() - t0) / STATES.length).toFixed(2)} ms per state`); console.table(per);

// a prop that comes or goes by distance alone has the shadows drawn again, once
{ const e = props.entries.find(e => e.bits.includes(1) && e.ok && !e.near), far = camera.position.clone(); for (const on of flagged.values()) on.forEach(o => { o.visible = true; }); e.near = true; props.dirty = true; props.update(camera, 0);
  camera.position.copy(e.c).y += 50; const came = props.update(camera, 0), still = props.update(camera, 0); camera.position.copy(far); const went = props.update(camera, 0); e.near = false; if (!came || still || !went) bad(core, `shadows are not redrawn when a near prop comes or goes: ${came}, ${still}, ${went}`); }

// 5. no vehicle touches anything solid or another vehicle; nobody stands inside a vehicle or a wall
for (const on of flagged.values()) on.forEach(o => { o.visible = true; }); props.group.visible = true; props.refresh(camera, 1);
const WHEELS = new Set(['truck', 'car', 'tractor', 'tanker', 'rickshaw']), FOLK = new Set(['man', 'woman', 'worker', 'guard']);
const V = props.entries.filter(e => WHEELS.has(e.model)), F = props.entries.filter(e => FOLK.has(e.model));
const body = (e, s, y0 = 1.3) => { const g = e.p.geometry; g.computeBoundingBox(); const b = g.boundingBox; return new THREE.Box3(new THREE.Vector3(b.min.x + s, y0, b.min.z + s), new THREE.Vector3(b.max.x - s, b.max.y - 0.1, b.max.z - s)); };
const corners = (e) => { const b = body(e, 0.35), y = (b.min.y + b.max.y) / 2; return [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, z]) => new THREE.Vector3(x, y, z).applyMatrix4(e.p.matrixWorld)); };
const apart = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1].x - P[i].x, nz = P[i + 1].z - P[i].z, d = (Q) => Q.map(p => p.x * nx + p.z * nz); const a = d(A), b = d(B); if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return true; } return Math.abs(A[0].y - B[0].y) > 6; };
const touch = (e, box, word) => { const h = [...hits(box, e.p.matrixWorld, e.bits)]; if (h.length) report(e, `${word} ${[...new Set(h.map(([o]) => o._name))].join(' + ')}, seen in ${say(h[0][1])}`); };
for (const e of V) { e.box = body(e, 0.35); e.cor = corners(e); touch(e, e.box, 'hits'); }
V.forEach((a, i) => V.slice(i + 1).forEach(b => { if (a.c.distanceTo(b.c) < a.r + b.r && !apart(a.cor, b.cor)) { const s = together(a.bits, b.bits); if (s) report(a, `overlaps ${spot(b)} (${b.p._at}), seen in ${say(s)}`); } }));
const core1 = new THREE.Box3(new THREE.Vector3(-0.25, 1.2, -0.25), new THREE.Vector3(0.25, 4.4, 0.25)), coreSit = core1.clone(); coreSit.min.y = 2.05;   // someone sitting: from just above the seat (hand-made benches are part of the building)
for (const e of F) {
  for (const w of V) if (e.c.distanceTo(w.c) < w.r) { v.copy(e.c).setY(e.c.y + 3).applyMatrix4(inv.copy(w.p.matrixWorld).invert()); if (w.box.containsPoint(v)) { const s = together(e.bits, w.bits); if (s) report(e, `stands inside ${spot(w)} (${w.p._at}), seen in ${say(s)}`); } }
  touch(e, /sitting/.test(e.key) ? coreSit : core1, 'stands in');
}

const trunk = new THREE.Box3(new THREE.Vector3(-0.6, 1, -0.6), new THREE.Vector3(0.6, 7, 0.6));
for (const e of props.entries) if (/shisham|eucalyptus|palm/.test(e.model)) { inv.makeTranslation(...e.c); const h = [...hits(trunk, inv.clone(), e.bits)].filter(([o]) => ![L.M.hedge, L.M.flowers].includes(o.material)); if (h.length) report(e, `has its trunk in ${[...new Set(h.map(([o]) => o._name))].join(' + ')}, seen in ${say(h[0][1])}`); }

// 6. sizes against the shapes they replace
const OLD = { man: 5.9, worker: 5.9, truck: 11, car: 4.9, tractor: 7.1, watertank: 7.8, acunit: 2.2 }, SMALLER = { };
for (const e of props.entries) {
  const h = e.p.geometry.parameters.height * e.p.scale.y, want = e.p.userData.place.height || OLD[e.model], sit = /sitting|raking|carrying|shovelling|lying/.test(e.key);
  if (want && !sit && Math.abs(h / want - 1) > 0.25) report(e, `is ${h.toFixed(1)} ft high, the old shape was ${want}`);
}

// 7. tiled pictures keep their size in feet
const flat = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), PLAIN = new Set(['truckArt', 'sign', 'gateSign', 'hqSign', 'officeSign', 'decal', 'solar']);
for (const o of [...gone, ...plain.filter(o => !o._merged && !o.isInstancedMesh)]) {
  const ms = [].concat(o.material), g = o.geometry, p = g.attributes.position, uv = g.attributes.uv, ix = g.index; if (!uv) continue;
  for (const G of ms.length > 1 ? g.groups : [{ start: 0, count: Infinity, materialIndex: 0 }]) {
    const m = ms[G.materialIndex], k = matName.get(m); if (!k || !m.map || PLAIN.has(k)) continue;
    for (let i = G.start; i < Math.min(G.start + G.count, tris(o) * 3); i += 3) {
      const q = [0, 1, 2].map(j => ix ? ix.getX(i + j) : i + j); [A, B, C].forEach((t, j) => t.fromBufferAttribute(p, q[j]).applyMatrix4(o.matrixWorld)); const ar = B.sub(A).cross(C.sub(A)).length() / 2; if (ar < 0.5) continue;
      const U = q.map(j => [uv.getX(j), uv.getY(j)]), u = Math.abs((U[1][0] - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (U[1][1] - U[0][1])) / 2;
      if (u / ar < 0.5 || u / ar > 2) { const n = `${o._at}  ${k}`; const f = flat.get(n) || [0, 0]; f[0] += ar; f[1] += u; flat.set(n, f); }
    }
  }
}
for (const [n, [a, u]] of flat) if (a > 30 && (!only || n.startsWith(only))) bad(site, `${n}: ${a.toFixed(0)} sq ft with the picture ${u < a / 1e4 ? 'smeared to one colour' : a > u ? Math.sqrt(a / u).toFixed(1) + ' times too large' : Math.sqrt(u / a).toFixed(1) + ' times too small'}; use worldBox() or cyl()`);

// 8. movers: the way from a to b is clear, tested every 4 ft
const movers = {}; for (const e of props.entries.filter(x => x.mover)) {
  for (const land in LANDS) if (e.bits.some((b, i) => b && STATES[i].land === land)) movers[land] = (movers[land] || 0) + 1;
  const { route, walk } = e.p.userData.place, r = route || walk, box = route ? new THREE.Box3(new THREE.Vector3(-4, 1.3, -15), new THREE.Vector3(4, 13, 15)) : new THREE.Box3(new THREE.Vector3(-0.8, 1.2, -0.8), new THREE.Vector3(0.8, 5.5, 0.8));
  const dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], len = Math.hypot(dx, dy), m4 = new THREE.Matrix4(), seen = new Set();
  for (let t = 0; t <= len; t += 4) { m4.makeRotationY(Math.atan2(-dx, dy)).setPosition(r.a[0] + dx * t / len, e.p.position.y, -(r.a[1] + dy * t / len)).premultiply(e.p.parent.matrixWorld); for (const [o] of hits(box, m4, e.bits)) seen.add(o._name); }
  seen.forEach(n => report(e, `drives or walks through ${n}`));
}
// 9. everything stands on the floor: the middle one of five heights under it (centre and corners), in each state it shows in
const deep = new Map(), feet = (e) => { const g = e.p.geometry; g.computeBoundingBox(); const b = g.boundingBox, k = FOLK.has(e.model) ? 0 : 0.7; return [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => new THREE.Vector3(x * k * b.max.x, 0, z * k * b.max.z).applyMatrix4(e.p.matrixWorld)); };
const floors = (q, y0) => { const out = []; for (const k of [...wide, ...grid.get(Math.floor(q.x / CELL) * 10007 + Math.floor(q.z / CELL)) || []]) {   // [height, mesh] of every surface from 3 ft below to 1.2 ft above
  const c = k * 9, x1 = T[c] - q.x, z1 = T[c + 2] - q.z, x2 = T[c + 3] - q.x, z2 = T[c + 5] - q.z, x3 = T[c + 6] - q.x, z3 = T[c + 8] - q.z, a = x2 * z3 - x3 * z2, b = x3 * z1 - x1 * z3, d = x1 * z2 - x2 * z1, n = a + b + d;
  if (Math.abs(n) < 1e-3 || a * n < 0 || b * n < 0 || d * n < 0) continue; const y = (a * T[c + 1] + b * T[c + 4] + d * T[c + 7]) / n; if (y > y0 - 3 && y < y0 + 1.2) out.push([y, TM[k]]); } return out.sort((s, t) => t[0] - s[0]); };
for (const e of props.entries) if (WHEELS.has(e.model) || (FOLK.has(e.model) && !/sitting/.test(e.key)) || /watertank|acunit/.test(e.model)) {
  const y0 = v.setFromMatrixPosition(e.p.matrixWorld).y, at = feet(e).map(q => floors(q, y0)), seen = new Set();
  STATES.forEach((s, i) => {
    if (!e.bits[i]) return; const h = at.map(l => l.find(([, o]) => o._bits && o._bits[i])?.[0] ?? -99).sort((a, b) => a - b)[2], n = h < -9 ? 'nothing is under it' : `the floor is at ${h.toFixed(2)}`; if (Math.abs(h - y0) <= (WHEELS.has(e.model) ? 0.15 : 0.25) || seen.has(n)) return; seen.add(n);
    const k = `${e.p._at}  ${e.model}, z ${+y0.toFixed(2)}: ${n}`; deep.has(k) ? deep.get(k).push(spot(e)) : deep.set(k, [spot(e), say(s)]);
  });
}
for (const [k, [a, s, ...more]] of deep) if (!only || k.startsWith(only)) bad(site, `${k} (${a}${more.length ? ` and ${more.length} more` : ''}, seen in ${s})`);
console.log('movers per land:', Object.keys(movers).length ? movers : 'none tagged yet');

console.log(`\n${core.length} faults in the swap layer`); core.forEach(t => console.log('  ' + t)); console.log(`${site.length} placing faults in the area files`); site.sort().forEach(t => console.log('  ' + t));
process.exit(core.length ? 2 : site.length ? 1 : 0);
