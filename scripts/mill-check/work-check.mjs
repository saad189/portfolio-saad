// Node check of the trucks and people at work (js/work.js, js/work/*.js): one full cycle of 240 s in every land and option. No browser.
//   node scripts/mill-check/work-check.mjs                    all lands
//   node scripts/mill-check/work-check.mjs current            one land (current, extended, super, ultra, superultra); `ultra` files also want superultra
//   node scripts/mill-check/work-check.mjs current paddy      only what has to do with this route or job, and where its vehicle is at each stop
//   node scripts/mill-check/work-check.mjs current fit paddy  the seconds at which it could start without meeting anything
//   node scripts/mill-check/work-check.mjs current map 40,0,220,130 /tmp/a.png [paddy]   a plan (x1,y1,x2,y2) with all that stands in the way in grey, kerbs light, and in colour the ground
//                                                             each route sweeps (its middle dark, one shade per foot) and the ways of the people
//   node scripts/mill-check/work-check.mjs ultra medium       what Medium has, where some of the people are left out (else: High)
//   node scripts/mill-check/work-check.mjs plant              puts in nine kinds of fault and wants to see them all found
// Tested: a vehicle as true turned boxes (the trolley its own) against buildings, walls, posts, props, people, other vehicles and the traffic; wheels on the ground; no jump, no sliding,
// no change of load and no tail board down while driving; no man who turns round at once; the boom open (the arm itself is asked); people against walls, props, stacks, heaps, each other and those who only walk to and fro (js/motion.js), feet on the
// ground, well clear of what drives; every sack goes on or off a truck that stands there, within reach of its tail, and its load changes with them; the driver on his seat.
// Kerbs under 1.3 ft are not in the way. Exit code 1 when anything is wrong.
import './node-env.mjs';
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const JS = new URL('../../src/hidden/designs/mill-area/js/', import.meta.url), MODELS = new URL('../../src/hidden/designs/mill-models/models/', import.meta.url);
const args = process.argv.slice(2), LANDS = { current: [0, 0, 0], extended: [1, 0, 0], super: [1, 1, 0], ultra: [1, 0, 1], superultra: [1, 1, 1] };
const land0 = args.find(a => LANDS[a]), plant = args.includes('plant'), level = args.includes('medium') ? 'medium' : 'high', fit = args.includes('fit'), map = args.includes('map') && args.find(a => /^-?\d+,/.test(a)).split(',').map(Number), file = args.find(a => /\.png$/.test(a)), only = args.find(a => !LANDS[a] && !['plant', 'fit', 'map', 'medium'].includes(a) && !/,|\.png$/.test(a));
const THREE = await import('three'), L = await import(new URL('lib.js', JS)), { props } = await import(new URL('props.js', JS)), work = await import(new URL('work.js', JS)), motion = await import(new URL('motion.js', JS));
const faults = new Map(), bad = (id, kind, text) => { if (only && !id.split(' ').some(i => i === only)) return; const k = id + kind; if (faults.has(k)) faults.get(k).n++; else faults.set(k, { id, kind, text, n: 1 }); };

// ---------- the scene, as main.js builds it ----------
const C = L.CYCLE, scene = new THREE.Scene(); L.initTextures(); L.initMaterials(); await Promise.all([props.load(), work.load()]);
for (const a of ['context', 'storage', 'rice', 'east', 'flour', 'front', 'variants', 'highway']) (await import(new URL(`areas/${a}.js`, JS))).build(scene);
{ const vw = new THREE.Group(); vw.userData.ultraOff = true; scene.add(vw); scene.children.filter(o => /^variant\d+InPlace$/.test(o.name)).forEach(o => vw.add(o)); }
for (const a of ['back', 'extended', 'ultra']) (await import(new URL(`areas/${a}.js`, JS))).build(scene);
work.build(scene, level, () => [.7, .4]); work.problems.forEach(p => bad(p.split(':')[0], 'data', p)); props.init(scene, { level: 'medium' }); props.problems.forEach(p => bad('props', p, p)); scene.updateMatrixWorld(true);

// ---------- states and flags: the same rules as main.js ----------
const STATES = []; for (const land in LANDS) if (!land0 || land === land0) for (let front = 0; front < 7; front++) for (let mill = 0; mill < 3; mill++) for (let hw = 0; hw < 8; hw++) for (let dry = 0; dry < 2; dry++) for (const opt of [1, 0]) STATES.push({ land, front, mill, hw, dry, opt });
const fronts = (u) => u.frontOrig ? [0] : u.frontVar ? [u.frontVar] : u.fronts, FLAGS = ['back', 'backOff', 'superOnly', 'extOnly', 'superOff', 'ultraOff', 'ultraOnly', 'dx', 'option', 'optionOff', 'fronts', 'frontOrig', 'frontVar', 'mills', 'hw'];
const vis = (u, s) => { const [back, big, ul] = LANDS[s.land], f = fronts(u); return (!u.back || back) && (!u.backOff || !back) && (!u.superOnly || big) && (!u.extOnly || (back && !big)) && (!u.superOff || !big) && (!u.ultraOff || !ul) && (!u.ultraOnly || ul)
  && (!u.dx || (u.dx === 'on') === !!s.dry) && (!u.option || s.opt) && (!u.optionOff || !s.opt) && (!f || f.includes(s.front)) && (!u.mills || u.mills.includes(s.mill)) && (!u.hw || u.hw.includes(s.hw)); };
const sigs = new Map(), seenIn = (o) => {                                                // the states it shows in, one byte each; the same list for the same flags
  const c = [], ids = []; for (let p = o; p; p = p.parent) { if (FLAGS.some(k => p.userData[k])) c.push(p.userData); const i = p.userData.idle || p.userData.place?.idle; if (i) ids.push(i); }
  const key = c.map(u => FLAGS.map(k => u[k] ? k + u[k] : '').join('')).join('|') + '#' + ids; if (!sigs.has(key)) { const no = ids.join(' ').split(' ').flatMap(id => work.things.filter(w => w.id === id)).map(w => w.bits); sigs.set(key, STATES.map((s, i) => +(c.every(u => vis(u, s)) && !no.some(b => b[i])))); } return sigs.get(key);
};
const pairs = new Map(), both = (a, b) => { if (!pairs.has(a)) pairs.set(a, new Map()); const m = pairs.get(a); if (!m.has(b)) { const i = a.findIndex((v, i) => v && b[i]); m.set(b, i < 0 ? null : STATES[i]); } return m.get(b); };
const say = (s) => s.land + (s.front ? ' front ' + s.front : '') + (s.mill ? ' mill ' + s.mill : '') + (s.hw ? ' highway ' + s.hw : '') + (s.dry ? ' dry' : '') + (s.opt ? '' : ' options off');
work.things.forEach(w => { w.bits = seenIn(w.g); }); const things = work.things.filter(w => w.bits.includes(1)), veh = things.filter(w => work.KINDS[w.kind]), men = things.filter(w => w.kind === 'person');

if (plant) {                                                                              // one of each kind
  const v = veh[0], P = v.k.q[Math.floor(v.k.q.length * .5)], [m1, m2] = men; L.box(v.g, P.x - 1, P.y - 1, P.x + 1, P.y + 1, 5, L.M.brick); v.g.updateMatrixWorld(true);
  const other = veh.find(w => w.id !== v.id), o0 = other.at; other.at = function (T) { const p = o0.call(this, T); if (p && T > 100 && T < 130) { this.x = v.k.stops[0] ? v.r.stops[0].at[0] : 0; this.y = v.r.stops[0].at[1]; } return p; };
  const a0 = v.at; v.at = function (T) { const p = a0.call(this, T); if (p && T > 140 && T < 150) { this.x += (T - 140) * 1.5; this.y += (T - 140) * 1.5; } return p; };
  const b0 = m1.at; m1.at = function (T) { const p = b0.call(this, T); this.x = P.x + 3; this.y = P.y; return p; }; const c0 = m2.at; m2.at = function (T) { const p = c0.call(this, T); this.z += 2; return p; };
  const late = men.find(m => m.stop && m !== m1 && m !== m2); late.sacks.at(-1)[0] += 60; const seat = things.find(w => w.kind === 'driver'), d0 = seat.at; seat.at = function (T) { const p = d0.call(this, T); this.z += 6; return p; };
  const full = veh.find(w => w.k.stops.some(s => s.full !== undefined) && w.id !== v.id && w.id !== other.id), l0 = full.at; full.at = function (T) { const p = l0.call(this, T); this.loaded = 1; return p; };
  scene.traverse(o => { if (o.userData.boom) Object.defineProperty(o.rotation, 'z', { get: () => 0, set() {} }); });
}

// ---------- all solid things as triangles in a grid of 8 ft: [mesh or prop, corners] ----------
const CELL = 8, grid = new Map(), T = [], own = [], v = new THREE.Vector3(), id = (x, z) => x * 10007 + z, LOW = /paddyheap spread|paddyheap windrow|grass|wheat|vegetables/;
const put = (o, p, ix, m, pre) => { for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
  const c = []; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j); if (pre) v.applyMatrix4(pre); v.applyMatrix4(m); c.push(v.x, v.y, v.z); }
  const x0 = Math.min(c[0], c[3], c[6]), x1 = Math.max(c[0], c[3], c[6]), z0 = Math.min(c[2], c[5], c[8]), z1 = Math.max(c[2], c[5], c[8]), k = own.push(o) - 1; T.push(...c); if (x1 - x0 > 1500) { wide.push(k); continue; }
  for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let z = Math.floor(z0 / CELL); z <= Math.floor(z1 / CELL); z++) { const q = id(x, z); grid.has(q) ? grid.get(q).push(k) : grid.set(q, [k]); } } }, wide = [];
const matName = new Map(Object.entries(L.M).map(([k, m]) => [m, k])); let boom;
scene.traverse(o => {
  if (!o.isMesh || o.renderOrder || o.material === L.M.decal || (boom = o.parent.userData.boom) || L.FREE.includes(o)) return; let g = o; while (g && !g.name) g = g.parent; const w = { bits: seenIn(o), name: `${matName.get([].concat(o.material)[0]) || 'mesh'} of ${g ? g.name : '?'}` }; if (!w.bits.includes(1)) return;
  if (!o.isInstancedMesh) { put(w, o.geometry.attributes.position, o.geometry.index, o.matrixWorld); return; } const m = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); put(w, o.geometry.attributes.position, o.geometry.index, o.matrixWorld, m.clone()); }
});
const cache = new Map(), shape = async (key) => { if (!cache.has(key)) { const [m, variant, seed] = key.split('|'); cache.set(key, (await import(new URL(m + '.js', MODELS))).build({ variant, lod: 1, seed: +seed })); } return cache.get(key); };
const near = (e) => things.some(w => (w.k ? w.k.q : [w]).some(q => Math.hypot(q.x - e.x, q.y - e.y) < 60)), movers = props.entries.filter(e => e.mover && !e.p.userData.place.work);
men.forEach(m => { m.at(0); });
for (const e of props.entries) {
  if (e.mover) continue; v.setFromMatrixPosition(e.p.matrixWorld); if (!near({ x: v.x, y: -v.z }) && !men.some(m => m.steps.some(s => Math.hypot(s.b[0] - v.x, s.b[1] + v.z) < 60))) continue; const at = `${v.x.toFixed(0)},${(-v.z).toFixed(0)}`, d = e.p.userData.place, w = { bits: seenIn(e.p), name: `${e.key.split('|').slice(0, 2).join(' ')} at ${at}`, low: LOW.test(e.key.replace('|', ' ')) }; if (!w.bits.includes(1)) continue;
  const g = await shape(e.key); if (d.height) { e.p.scale.multiplyScalar(d.height / new THREE.Box3().setFromObject(g).max.y); e.p.updateWorldMatrix(true, false); } g.children.forEach(o => put(w, o.geometry.attributes.position, o.geometry.index, e.p.matrixWorld));
}
const tri = new THREE.Triangle(), inv = new THREE.Matrix4(), wb = new THREE.Box3();
function hits(box, m4, bits) {                                                            // names of what crosses the box standing at m4
  inv.copy(m4).invert(); wb.copy(box).applyMatrix4(m4); const out = new Map(), done = new Set();
  for (let x = Math.floor(wb.min.x / CELL); x <= Math.floor(wb.max.x / CELL); x++) for (let z = Math.floor(wb.min.z / CELL); z <= Math.floor(wb.max.z / CELL); z++) for (const k of grid.get(id(x, z)) || []) {
    const o = own[k]; if (o.low || out.has(o) || done.has(k)) continue; done.add(k); const c = k * 9, s = both(bits, o.bits); if (!s || Math.max(T[c + 1], T[c + 4], T[c + 7]) < wb.min.y || Math.min(T[c + 1], T[c + 4], T[c + 7]) > wb.max.y) continue;
    [tri.a, tri.b, tri.c].forEach((p, j) => p.fromArray(T, c + j * 3).applyMatrix4(inv)); if (box.intersectsTriangle(tri)) out.set(o, s);
  }
  return out;
}
function floor(x, y, z, bits) {                                                           // the ground there: the highest surface up to 1.3 ft above z that shows whenever the thing does
  let top = -99; const X = x, Z = -y; for (const list of [grid.get(id(Math.floor(X / CELL), Math.floor(Z / CELL))) || [], wide]) for (const k of list) {
    if (own[k].low || !both(bits, own[k].bits)) continue; const c = k * 9, x1 = T[c] - X, z1 = T[c + 2] - Z, x2 = T[c + 3] - X, z2 = T[c + 5] - Z, x3 = T[c + 6] - X, z3 = T[c + 8] - Z, a = x2 * z3 - x3 * z2, b = x3 * z1 - x1 * z3, d = x1 * z2 - x2 * z1, n = a + b + d;
    if (Math.abs(n) < 1e-3 || a * n < 0 || b * n < 0 || d * n < 0) continue; const h = (a * T[c + 1] + b * T[c + 4] + d * T[c + 7]) / n; if (h < z + 1.3 && h > top) top = h;
  } return top;
}

// ---------- where everything is, every 0.25 s ----------
const DT = .25, N = C / DT, BODY = { truck: [[-4.2, 4.2, -14.8, 14.8, 12.8]], tractor: [[-2.9, 2.9, -12.5, -2.6, 7], [-3.55, 3.55, -2, 12.5, 7]], car: [[-3.4, 3.4, -7.4, 7.4, 6]], tanker: [[-4, 4, -16.2, 16.2, 9.5]] };
const boxes = (kind, h, x, y, bend, size = 1) => BODY[kind].map(b => b.map(v => v * size)).map(([x0, x1, z0, z1], i) => { const a = i ? h + bend : h, H = work.KINDS[kind]?.hitch || 0, px = i ? x + Math.sin(h) * H : x, py = i ? y - Math.cos(h) * H : y, off = i ? H : 0;    // plan corners; the trolley turns about the hitch
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([u, w]) => [px + u * Math.cos(a) + (w - off) * Math.sin(a), py - (w - off) * Math.cos(a) + u * Math.sin(a)]); });
const apart = (A, B, gap) => { for (const P of [A, B]) for (let i = 0; i < 2; i++) { let nx = P[i + 1][0] - P[i][0], ny = P[i + 1][1] - P[i][1]; const l = Math.hypot(nx, ny); nx /= l; ny /= l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const d = p[0] * nx + p[1] * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const p of B) { const d = p[0] * nx + p[1] * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (a1 + gap < b0 || b1 + gap < a0) return true; } return false; };
const snap = (w, t) => { const p = w.at(t); return p && { loaded: w.loaded, wide: w.wide, x: w.x, y: w.y, z: w.z, h: w.h, b: w.gait[0], size: w.size, st: w.gait[2], u: w.u, p, q: BODY[w.kind] && boxes(w.kind, w.h, w.x, w.y, w.gait[0], w.r.size) }; };
const all = [...things].map(w => ({ id: w.id, w, bits: w.bits, kind: w.kind, man: w.kind === 'person', pos: Array.from({ length: N }, (_, i) => snap(w, i * DT)) }));
movers.forEach((e, i) => { if (!e.p.userData.place.route) return; const c = motion.test.car(e.p, i), kind = BODY[e.model] ? e.model : 'car'; all.push({ id: 'traffic', car: true, bits: seenIn(e.p), kind, pos: Array.from({ length: N }, (_, j) => { motion.test.drive(c, j * DT); const x = e.p.position.x, y = -e.p.position.z, h = e.p.rotation.y; return { x, y, z: 0, h, size: e.p.scale.x, q: boxes(kind, h, x, y, 0) }; }) }); });
movers.forEach((e, i) => { if (!e.p.userData.place.walk) return; const m = motion.test.walker(e.p, i), z = e.p.position.y; all.push({ id: `who walks at ${m.r.a.map(Math.round)}`, man: true, walks: true, bits: seenIn(e.p), kind: 'walker', pos: Array.from({ length: 2 * N }, (_, j) => { motion.test.walk(m, j * DT); return { x: e.p.position.x, y: -e.p.position.z, z, h: 0, size: 1 }; }) }); });
const HALF = { 'pallet stack': [2.5, 2.8], 'small pile': [3.2, 3.6] }, runs = (a, k) => { const p = a.pos[k % N], q = a.pos[(k + 1) % N]; return p && q && Math.hypot(p.x - q.x, p.y - q.y) > 1.5 * DT; };
const inPile = (a, m, half) => {                                                          // is a man, or a corner of a vehicle, in this stack or heap?
  const d = a.w.r, k = [].concat(d.scale ?? 1), P = a.p, dx = m.x - P.x, dy = m.y - P.y; if (Math.abs(m.z - (d.at[2] ?? .25)) > 3) return false;
  if (d.as[0] !== 'sacks') return d.as[1] === 'heap' && Math.hypot(dx, dy) < 7 * k[0] * a.wide - 1.6 + half; const [hx, hz] = HALF[d.as[1].replace(/^(jute|flour) /, '')], c = Math.cos(P.h), s = Math.sin(P.h); return Math.abs(dx * c + dy * s) < hx * k[0] + half && Math.abs(-dx * s + dy * c) < hz * (k[2] ?? k[0]) + half;
};
const clash = (a, b, p, q, t = 0) => {                                                           // two things at two places: too near?
  if (!p || !q || p.size < .3 || q.size < .3) return false; const d = Math.hypot(p.x - q.x, p.y - q.y); if (d > 36 || Math.abs(p.z - q.z) > 5) return false; if (a.man && b.man) return d < 1.5;
  if (a.man || b.man) { const [m, c] = a.man ? [p, q] : [q, p], r = !b.car && !a.car && runs(a.man ? b : a, t) ? 1.9 : .7; return c.q?.some(Q => !apart([[m.x - r, m.y - r], [m.x + r, m.y - r], [m.x + r, m.y + r], [m.x - r, m.y + r]], Q, 0)); }
  return p.q && q.q && p.q.some(P => q.q.some(Q => !apart(P, Q, a.car || b.car ? 4.5 : 1.5)));
};

if (map) {
  const [x1, y1, x2, y2] = map, k = Math.min(12, 1400 / Math.max(x2 - x1, y2 - y1)), W = Math.round((x2 - x1) * k), H = Math.round((y2 - y1) * k), px = Buffer.alloc(W * H * 3, 255), mine = all.filter(a => !a.car && (!only || a.id === only)), bits = STATES.map((s, i) => +(s === STATES[0] || (mine[0] && mine[0].bits.indexOf(1) === i)));
  const dot = (x, y, c, a = 1) => { const u = Math.floor((x - x1) * k), w = Math.floor((y2 - y) * k), i = (w * W + u) * 3; if (u >= 0 && w >= 0 && u < W && w < H) for (let j = 0; j < 3; j++) px[i + j] = px[i + j] * (1 - a) + c[j] * a; };
  const area = (P, c, a) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); for (let y = Math.max(y1, Math.min(...Y)); y <= Math.min(y2, Math.max(...Y)); y += .7 / k) for (let x = Math.max(x1, Math.min(...X)); x <= Math.min(x2, Math.max(...X)); x += .7 / k) if (P.every((p, i) => { const q = P[(i + 1) % P.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= -1e-9; }) || P.every((p, i) => { const q = P[(i + 1) % P.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) <= 1e-9; })) dot(x, y, c, a); };
  const line = (P, c) => P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * k); for (let j = 0; j <= n; j++) dot(p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, c); });
  const seen = STATES.findIndex((_, i) => !mine[0] || mine[0].bits[i]); [[.9, 1.3, [225, 215, 170]], [1.3, 12.8, [150, 150, 150]]].forEach(([lo, hi, c]) => { for (let t = 0; t < own.length; t++) { const q = t * 9; if (own[t].low || !own[t].bits[seen] || Math.max(T[q + 1], T[q + 4], T[q + 7]) < lo || Math.min(T[q + 1], T[q + 4], T[q + 7]) > hi) continue; const P = [[T[q], -T[q + 2]], [T[q + 3], -T[q + 5]], [T[q + 6], -T[q + 8]]]; if (P.every(p => p[0] < x1) || P.every(p => p[0] > x2) || P.every(p => p[1] < y1) || P.every(p => p[1] > y2)) continue; area(P, c, 1); line(P, c); } });
  const INK = [[210, 60, 40], [30, 110, 200], [20, 150, 80], [180, 90, 190], [220, 140, 0]]; [...new Set(mine.map(a => a.w.r))].forEach((r, n) => { const w = mine.find(a => a.w.r === r).w, c = INK[n % 5]; if (!w.k) { if (w.steps) w.steps.forEach(s => line([s.a, s.b], c)); return; } let l = -9; for (const q of w.k.q) if (q.s - l > 6) { l = q.s; boxes(w.kind, q.h, q.x, q.y, q.b, w.r.size).forEach(B => line(B, c.map(v => 128 + v / 2))); } for (const q of w.k.q) { dot(q.x, q.y, [0, 0, 0]); dot(q.fx, q.fy, c); } });
  for (let x = Math.ceil(x1 / 20) * 20; x < x2; x += 20) for (let y = Math.ceil(y1 / 20) * 20; y < y2; y += 20) for (let j = -3; j < 4; j++) { dot(x + j / k, y, [0, 0, 0]); dot(x, y + j / k, [0, 0, 0]); }   // a cross every 20 ft
  const raw = Buffer.concat(Array.from({ length: H }, (_, i) => Buffer.concat([Buffer.from([0]), px.subarray(i * W * 3, (i + 1) * W * 3)]))), chunk = (n, d) => { const b = Buffer.concat([Buffer.from(n), d]), o = Buffer.alloc(8); o.writeUInt32BE(d.length); o.writeUInt32BE(crc32(b), 4); return Buffer.concat([o.subarray(0, 4), b, o.subarray(4)]); }, head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head.set([8, 2, 0, 0, 0], 8);
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); console.log(`${file}: ${W} × ${H}, crosses every 20 ft`); process.exit(0);
}
if (fit) {
  const mine = all.filter(a => a.id === only), rest = all.filter(a => a.id !== only && !a.w?.r.steps?.some(q => q[0] === 'till' && q[1][0] === only)), free = []; if (!mine.length) throw new Error('no such route or job in this land: ' + only); const now = mine[0].w.r.start || 0;
  for (let s = 0; s < C; s += 2) { const k = Math.round((s - now) / DT); let n = 0; const who = new Set(); for (const a of mine) for (const b of rest) if (both(a.bits, b.bits)) for (let i = 0; i < N; i++) if (clash(a, b, a.pos[(i - k + 2 * N) % N], b.pos[i])) { n++; who.add(b.id); } free.push([s, n * DT, [...who]]); }
  const ok = free.filter(f => !f[1]).map(f => f[0]), runs = []; ok.forEach(s => { const r = runs[runs.length - 1]; r && s - r[1] === 2 ? r[1] = s : runs.push([s, s]); });
  console.log(`${only}, now at ${now}: free starts (without those who wait for it) ${runs.map(r => r.join('–')).join(', ') || 'none'}`); if (!ok.length) free.sort((a, b) => a[1] - b[1]).slice(0, 8).forEach(f => console.log(`  start ${f[0]}: ${f[1]} s in the way of ${f[2]}`)); process.exit(0);
}

// 1. each against the others
all.forEach((a, i) => all.slice(i + 1).forEach(b => { if ((a.car && b.car) || (a.walks && (b.car || b.walks)) || (a.car && b.walks)) return; const s = both(a.bits, b.bits); if (!s) return; if (a.kind === 'pile' || b.kind === 'pile') {
    if (a.kind === b.kind) return; const [P, o] = a.kind === 'pile' ? [a, b] : [b, a]; if (o.car || o.kind === 'driver') return; for (let k = 0; k < o.pos.length; k++) { const p = P.pos[k % N], m = o.pos[k]; if (p && m && m.size > .3 && (o.man ? inPile({ w: P.w, p, wide: p.wide }, m, .3) : m.q.flat().some(([x, y]) => inPile({ w: P.w, p, wide: p.wide }, { x, y, z: m.z }, 0)))) bad(`${o.id} ${P.id}`, 'pile', `${o.id} goes through the ${P.w.r.as.join(' ')} at ${p.x.toFixed(0)},${p.y.toFixed(0)}: ${m.x.toFixed(1)},${m.y.toFixed(1)}, second ${(k * DT) % C}, in ${say(s)}`); } return;
  } for (let k = 0; k < (a.walks || b.walks ? 2 * N : N); k++) if (clash(a, b, a.pos[k % a.pos.length], b.pos[k % b.pos.length], k)) bad(`${a.id} ${b.id}`, 'meet', `meet at ${a.pos[k % a.pos.length].x.toFixed(0)},${a.pos[k % a.pos.length].y.toFixed(0)} and ${b.pos[k % b.pos.length].x.toFixed(0)},${b.pos[k % b.pos.length].y.toFixed(0)}, second ${(k * DT) % C}, in ${say(s)}`); }));
// 2. each on its own: against what stands, on the ground, smoothly
const m4 = new THREE.Matrix4(), box = new THREE.Box3(), booms = []; scene.traverse(o => { if (o.userData.boom) booms.push({ ...o.userData.boom, o, bits: seenIn(o) }); }); let tests = 0, lift = 0;
for (const r of new Set(veh.map(w => w.r))) {
  const w = veh.find(q => q.r === r), K = work.kindOf(r), dt = .1; let was = null, wet = 0, last = -9;
  for (let t = 0; t <= w.k.total; t += dt) {
    const s = snap(w, r.start + t); if (!s) continue; const at = `at ${s.x.toFixed(0)},${s.y.toFixed(0)}, ${t.toFixed(1)} s after its start`;
    if (w.kind === 'tractor' && s.size > .9) { const b = things.filter(q => q.kind === 'driver' && q.r === r).map(q => snap(q, r.start + t)).find(q => q && Math.hypot(q.x - s.x, q.y - s.y) < 6); if (!b || Math.abs(b.z - s.z - 2.4) > .3) bad(w.id, 'seat', `its driver is not on his seat ${at}`); }
    if (t === 0 && s.size > .05 && !r.loop) bad(w.id, 'pop', 'is there all at once ' + at);
    if (was) {
      const back = w.k.q.find(q => q.t >= t)?.back, rear = (q) => [q.x + Math.sin(q.h) * K.rear, q.y - Math.cos(q.h) * K.rear], [A, B] = [rear(was), rear(s)], dx = B[0] - A[0], dy = B[1] - A[1], h = (s.h + was.h) / 2, f = -dx * Math.sin(h) + dy * Math.cos(h), side = Math.abs(dx * Math.cos(h) + dy * Math.sin(h)), d = Math.hypot(s.x - was.x, s.y - was.y);
      if (d > (K.road + 3) * dt) bad(w.id, 'jump', `jumps ${d.toFixed(1)} ft ${at}`); else if (side > .02 + .05 * Math.abs(f)) bad(w.id, 'slide', `slides sideways ${(side / dt).toFixed(1)} ft/s ${at}`); if (back ? f > .03 : f < -.03) bad(w.id, 'back', `drives ${back ? 'ahead' : 'backwards'} ${at}`);
      if ((s.p !== was.p || s.loaded !== was.loaded) && d > .05) bad(w.id, 'load', 'changes its load while driving ' + at); if (w.kind === 'truck' && d > .05 && Math.floor(w.gait[3])) bad(w.id, 'board', 'drives with its tail board down ' + at); const v0 = d / dt; if (was.v !== undefined && Math.abs(v0 - was.v) / dt > 9) bad(w.id, 'jerk', `goes from ${was.v.toFixed(1)} to ${v0.toFixed(1)} ft/s at once ${at}`); s.v = v0; if (Math.abs(s.h - was.h) > .12) bad(w.id, 'spin', 'turns too fast ' + at);
    }
    was = s; if (w.k.stops.length && t > w.k.total - dt && s.size > .1 && !r.loop) bad(w.id, 'pop', 'is gone all at once ' + at); if (Math.abs(s.st) > .85) bad(w.id, 'steer', 'bends tighter than its wheels turn ' + at); if (w.kind === 'tractor' && Math.abs(s.b) > 1.25) bad(w.id, 'hitch', `the trolley stands at ${(s.b * 57.3).toFixed(0)} degrees ${at}`);
    if (s.size < .9 || Math.hypot(s.x - (last.x ?? 1e9), s.y - (last.y ?? 1e9)) < .8) continue; last = s; tests++;
    BODY[w.kind].map(b => b.map(v => v * (r.size || 1))).forEach(([x0, x1, z0, z1, top], i) => { const H = i ? K.hitch : 0, a = i ? s.h + s.b : s.h; m4.makeRotationY(a).setPosition(s.x + (i ? Math.sin(s.h) * H : 0), s.z, -(s.y - (i ? Math.cos(s.h) * H : 0))); box.min.set(x0, 1.3, z0 - H); box.max.set(x1, top, z1 - H); for (const [o, st] of hits(box, m4, w.bits)) bad(w.id, o.name, `hits ${o.name} ${at}, in ${say(st)}`); });
    for (const b of booms) if (both(w.bits, b.bits) && s.q.some(Q => !apart(Q, b.north ? [[b.x - .3, b.y - b.half], [b.x + .3, b.y - b.half], [b.x + .3, b.y + b.half], [b.x - .3, b.y + b.half]] : [[b.x - b.half, b.y - .3], [b.x + b.half, b.y - .3], [b.x + b.half, b.y + .3], [b.x - b.half, b.y + .3]], .5))) { lift++; work.live.splice(0, Infinity, w); work.run(r.start + t, () => {}); if (b.o.rotation.z * b.way < 1.2) bad(w.id, 'boom', `is under a boom that is not open ${at}`); }
    let off = 0; K.axles.forEach(([z, , x], j) => [-x, x].forEach(u => { const tr = w.kind === 'tractor' && j === 2, H = tr ? K.hitch : 0, a = tr ? s.h + s.b : s.h, px = s.x + Math.sin(s.h) * H + u * Math.cos(a) + (z - H) * Math.sin(a), py = s.y - Math.cos(s.h) * H - (z - H) * Math.cos(a) + u * Math.sin(a), g = floor(px, py, s.z, w.bits); if (Math.abs(g - s.z) > Math.abs(off)) off = g - s.z; }));
    wet = Math.abs(off) > .22 ? wet + 1 : 0; if (wet > 7 || Math.abs(off) > .75) bad(w.id, 'ground', `the ground is ${off.toFixed(2)} ft ${off > 0 ? 'above' : 'below'} its wheels ${at}`);
  }
}
const core = new THREE.Box3(new THREE.Vector3(-.28, 1.2, -.28), new THREE.Vector3(.28, 4.6, .28));
for (const w of men) {
  let was = null, last = {}; for (let t = 0; t < w.all + .15; t += .1) {                      // over the end: he goes on as he started
    const s = snap(w, (w.r.start || 0) + t), at = `at ${s.x.toFixed(0)},${s.y.toFixed(0)}, second ${(((w.r.start || 0) + t) % C).toFixed(1)}`; s.p = null;
    if (was) { const dx = s.x - was.x, dy = s.y - was.y, d = Math.hypot(dx, dy), da = Math.abs(((s.h - was.h) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (da > .9) bad(w.id, 'whirl', `turns ${(da * 57.3).toFixed(0)} degrees at once ${at}`); if (d > .5) bad(w.id, 'jump', `runs or jumps ${at}`); if (d > .01 && (-dx * Math.sin(s.h) + dy * Math.cos(s.h)) / d < .98 && Math.abs(s.h - was.h) < .3 && w.steps.find(q => q.t <= t && q.t + q.d >= t)?.L) bad(w.id, 'crab', `does not walk the way he looks ${at}`); }
    was = s; if (Math.hypot(s.x - (last.x ?? 1e9), s.y - (last.y ?? 1e9)) < .4) continue; last = s; tests++;
    m4.makeTranslation(s.x, s.z, -s.y); for (const [o, st] of hits(core, m4, w.bits)) bad(w.id, o.name, `walks through ${o.name} ${at}, in ${say(st)}`);
  }
  let wet = 0; for (let t = 0; t < w.all; t += .25) { const s = snap(w, (w.r.start || 0) + t), g = floor(s.x, s.y, s.z, w.bits), d = Math.abs(g - s.z); wet = d > .35 ? wet + 1 : 0; if (d > .75 || wet > 4) bad(w.id, 'ground', `the floor is at ${g.toFixed(2)}, he at ${s.z.toFixed(2)} at ${s.x.toFixed(1)},${s.y.toFixed(1)}, second ${(((w.r.start || 0) + t) % C).toFixed(1)}`); }   // a step or a ramp for a second at most
  // his sacks go on or off a truck that stands there, at its tail
  if (w.stop) { const v = veh.find(q => q.k.stops.includes(w.stop)), s = snap(v, v.r.start + w.stop.t0 + 1); for (const [t, what, [x, y], h] of w.sacks) {
    const a = ((t - v.r.start - w.stop.t0) % C + C) % C, no = `(second ${(t % C).toFixed(1)}, at ${x.toFixed(1)},${y.toFixed(1)}; it stands ${w.stop.wait} s)`; if (what === 'sacks' ? a < 1 || a > w.stop.wait - 3 : a > w.stop.wait + 15) bad(w.id, 'late', `a sack ${a.toFixed(1)} s after ${v.id} came ${no}`);
    if (what !== 'sacks') continue; const X = x - Math.sin(h) * 2, Y = y + Math.cos(h) * 2, Q = s.q[0], ax = [Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]], ay = [Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]], far = [ax, ay].map(([u, z]) => { const L = Math.hypot(u, z), d = ((X - Q[0][0]) * u + (Y - Q[0][1]) * z) / L; return Math.max(0, -d, d - L); }); if (Math.hypot(...far) > 1) bad(w.id, 'reach', `his hands are ${Math.hypot(...far).toFixed(1)} ft from ${v.id} ${no}`);
  } }
}
// a load changes at its stop, sack by sack where men carry
for (const w of veh.filter((w, i) => veh.findIndex(q => q.r === w.r) === i)) { const had = w.r.full !== false; let is = +had; for (const s of w.k.stops) { if (s.full === undefined) continue; const at = (t) => { w.at(w.r.start + t); return w.loaded; }, a = at(s.t0 - .1), b = at(s.t1); if (a !== is || b !== +s.full || a === b) bad(w.id, 'same', `comes to ${s.at} with ${a} of its load and leaves with ${b}`); is = b; if (w.kind === 'truck' && !s.sacks) bad(w.id, 'hands', `nobody loads or unloads it at ${s.at}`); } }
// 3. after a cycle all is as it was, and what never leaves ends where it began
for (const w of veh) if (w.r.loop) { const a = w.k.q[0], b = w.k.q.at(-1); if (Math.hypot(a.x - b.x, a.y - b.y) > .3 || Math.abs(Math.sin((a.h - b.h) / 2)) > .02 || Math.abs(a.b - b.b) > .05) bad(w.id, 'loop', `ends at ${b.x.toFixed(1)},${b.y.toFixed(1)}, turned ${b.h.toFixed(2)}, and began at ${a.x.toFixed(1)},${a.y.toFixed(1)}, turned ${a.h.toFixed(2)}`); }
for (const r of new Set(things.map(w => w.r))) { const [a, b] = [50.3, 50.3 + C].map(t => things.filter(w => w.r === r).map(w => snap(w, t)).filter(Boolean).map(s => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).sort().join(' ')); if (a !== b) bad(r.id, 'cycle', `stands at ${b} one cycle after ${a}`); }

const rows = {}; for (const r of new Set(veh.map(w => w.r))) if (!only || only === r.id) { const w = veh.filter(q => q.r === r), k = w[0].k; rows[r.id + ' ' + say(STATES[w[0].bits.indexOf(1)])] = { vehicles: w.length, 'way ft': Math.round(k.length), 'trip s': Math.round(k.total), stops: k.stops.map(s => `${s.at}: second ${((r.start + s.t0) % C).toFixed(0)}–${((r.start + s.t1) % C).toFixed(0)}`).join('  ') }; }
console.table(rows); console.log(`${veh.length} vehicles, ${men.length} people, ${tests} places tested, ${lift} under a boom`);
const list = [...faults.values()]; console.log(`${list.length} faults`); list.forEach(f => console.log(`  ${f.id}: ${f.text}${f.n > 1 ? ` (${f.n} times)` : ''}`));
if (plant) { const want = ['brick of work', 'meet', 'slide', 'ground', 'jump', 'late', 'seat', 'same', 'boom'], miss = want.filter(k => !list.some(f => f.kind === k)); console.log(miss.length ? 'NOT FOUND: ' + miss : 'all planted faults were found'); process.exit(miss.length ? 1 : 0); }
process.exit(list.length ? 1 : 0);
