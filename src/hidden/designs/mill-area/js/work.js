// The mill at work: trucks and tractor-trolleys that run the routes of flow.js, and people who rake, shovel and carry. Medium and High with Motion on.
// Where a thing is follows from the clock alone, and everything repeats after CYCLE seconds, so one cycle checked (scripts/mill-check/work-check.mjs) is all checked.
// What works where stands in work/current.js, extended.js and ultra.js, how a body moves in work/people.js. One that does not load is left out (the other two take people from current.js, so they need it).
//
// A LAND'S FILE:   export default { when, floor, routes, people, piles };      all places are plan feet, x east and y north, as everywhere
//   when     the land flags of areas/*.js in which it shows: { backOff: true }, { back: true, ultraOff: true }, { ultraOnly: true, superOnly: true }, { fronts: [0, 4] }, { hw: [0] },
//            { dx: 'off' } … Every route, person and pile can have a `when` of its own on top. high: true on one of them = only in High quality
//   floor    [[x1, y1, x2, y2, z], …] the top of the ground; the last that fits counts. Left out = 0.25, the roads; the highway is known
//
//   routes   { id: 'paddy', as: 'truck', load: 'paddy sacks', full: true, seed: 1, start: 20, every: 240, way: ['road', [209, 585], …, 'road'], stops: [{ at: [209.5, 58], wait: 8 }, …] }
//     as, load, seed   'truck' with load 'paddy sacks' or 'tarpaulin', 'tractor' (its trolley and a driver come with it, no load to name), or 'car' with load 'sedan' (it looks the same all the way). full: starts loaded
//     size     of the truck, 1 = 29.6 ft long, 8.4 wide (left out); 0.88 gets round the 15 ft lanes of the Current Land
//     way      what the FRONT axle follows; the rest trails behind it, so go wide before a tight bend (`map` of the check draws it). Take the points from ROUTES in flow.js and put in between what the vehicle needs.
//              [x, y, r]: this bend with radius r (left out: truck 24, tractor 14; less where the points are close). 'road' as the first or last one: comes with the traffic
//              on the near lane, leaves with it. 'back' … 'ahead' between points: backwards. For a truck the points in between are for its BACK axle, r 20 at least; for a tractor they are the way its front
//              axle would take out of the spot, the other way round, with 40 ft straight at both ends
//     stops    in driving order. at: where its MIDDLE stands; wait: seconds there; full: true or false: is that after this stop. The load grows or gets less with each sack of the people who wait for this stop with 'till' (without them near its end), half-way when it tips; tip: true: the trolley's bed goes up and down
//     start    second of the cycle in which it sets out at the first point; every: a whole fraction of CYCLE. As many vehicles run as the way needs
//     loop     true: never leaves. The way ends where it began, with a stop at both ends and the same load; what is left of the time it stands there
//     fade     ft at both ends in which it grows and shrinks (260 on the road, 40 elsewhere: have it end out of sight)
//
//   people   { id: 'rakers', as: 'worker', seed: 1, at: [74, 200], start: 0, near: false, steps: [['rake', [74, 270]], ['go', [80, 270]], …] }
//     as       'worker' for all work; 'man', 'woman', 'guard' for what needs no tool. load: 'jute' = the sacks he carries are brown ones. near: true indoors. at: where he begins; after the last step he goes back there
//     steps    ['go', [x, y], [x, y], 3.5]   walks there, over as many points as you like and round the corners, with the sack if he has one; the speed can be left out.
//                                          [x, y, z] where the floor list does not know the height
//              ['rake', [x, y], 1]          rakes along to there
//              ['sweep', [x, y], 1]         the same with a broom. Between two spells he keeps the rake, shovel or broom in his hands
//              ['do', 'shovel', 20, look]   seconds of something on the spot: 'shovel', 'rake', 'sweep' (worker) · 'write' (man, a list on a board) · 'stand', 'talk', 'wait', 'valve' (a hand wheel, chest high,
//                                          1.4 ft in front), 'check' (a panel, 1.7 ft in front), 'signal' (waves a driver on), 'salute' (all). look: a heading, or the point he looks at
//              ['take', look], ['put', look]   picks a sack up (from 4 ft up, 2 ft in front: the edge of a truck), puts it down (on something 1 ft high, 2 ft in front). To load a truck, the other way round: ['take', look, 'low'], ['put', look, 'high']
//              ['till', 95, look]           waits for second 95 of the cycle, or for a vehicle: ['till', ['paddy', 1, 4], look] = 4 seconds after `paddy` came to its stop 1 (from 0)
//     start    second of the cycle in which he sets out; left out: 0, or the moment his first step waits for
//     He starts again after the shortest whole fraction of CYCLE that holds all steps, with a `till` in them as often as that vehicle comes; what is left over he stands
//
//   piles    { id: 'fresh', as: ['paddyheap', 'heap'], at: [168, 372], scale: [.62, .75, .62], from: ['trolley', 1], keep: 40, gone: 60 }   grows while that stop tips, stays `keep` seconds, sinks away
//            in `gone`. Without `from` it stands there all the time. wait, up: seconds after the vehicle came until it grows, and how long that takes: ['paddyheap', 'spread'] = the layer the men spread the heap to
//            as ['sacks', …]: a stack follows the sacks of the people at that stop, layer by layer. Where a truck is loaded (full: true) it goes down to half and is filled up again after `keep`, in `gone`
//
//   In the areas: place(…, { idle: 'paddy' }) or group.userData.idle = 'paddy rakers' hides what stands in the way or does the same job while one of these ids is at work.
//   A boom made with boom() of lib.js opens for vehicles by itself.
import * as THREE from 'three';
import { CYCLE, place } from './lib.js';

// [distance along the vehicle from the model's middle, + = behind it, radius, distance from its middle line] of the wheels; r = bends; road, yard = ft per second
export const KINDS = {
  truck: { axles: [[-11.03, 1.72, 3.02], [6.97, 1.72, 2.85], [10.82, 1.72, 2.85]], rear: 8.9, r: 24, road: 48, yard: 11 },
  tractor: { axles: [[-10.83, 1.24, 2.18], [-4.48, 2.28, 2.3], [7.32, 1.55, 2.72]], rear: -4.48, hitch: -2.08, r: 14, road: 36, yard: 8.5 },
  car: { axles: [[-4.55, 1.02, 2.5], [4.2, 1.02, 2.5]], rear: 4.2, r: 16, road: 48, yard: 14 },
};
// the measures of a route's vehicle
export const kindOf = (r) => { const K = KINDS[r.as], k = r.size || 1; return !K || k === 1 ? K : { ...K, axles: K.axles.map(a => a.map(v => v * k)), rear: K.rear * k, r: K.r * k }; };
const FULL = { tractor: ['with paddy trolley', 'empty trolley'] }, PULL = 2.5, BRAKE = 3, SIDE = 2.3, BACK = 4;   // ft/s²: starting, braking, in bends · ft/s backwards
const FILES = ['current', 'extended', 'ultra'], lands = [];
export const things = [], problems = [], tracks = new Map();
export let people = {}, live = [];
export const dust = { x: 0, y: 0, z: 0, k: 0 };                                             // where a trolley pours out its paddy just now, and how much
const idles = [], booms = [], alive = new Set(); let was = false, scales = [];
const wrap = (v, m) => ((v % m) + m) % m, smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

export async function load() {
  const get = (n) => import(`./work/${n}.js`).catch(err => { problems.push(`${n}.js: ${err.message}`); return {}; });
  const [bodies, ...files] = await Promise.all(['people', ...FILES].map(get)); people = bodies; files.forEach(f => f.default && lands.push(f.default));
}

// ---------- the way of a vehicle ----------
// the highway of areas/context.js: how far north of the frontage a point is, and the near lane (westbound) at both ends of the haze
const U = [220 / 228.166, 60.5 / 228.166], off = (x, y) => (y - 528) * U[0] - x * U[1], lane = (t) => [U[0] * t - U[1] * 25, 528 + U[1] * t + U[0] * 25];
const floorAt = (list, x, y) => { if (off(x, y) > 1) return 0; for (let i = list.length - 1; i >= 0; i--) { const [a, b, c, d, z] = list[i]; if (x >= a && x <= c && y >= b && y <= d) return z; } return 0.25; };
const wayTo = (a, b) => Math.atan2(a[0] - b[0], b[1] - a[1]);                             // heading from a to b: 0 north, + to the west

// corners become arcs; then a point every foot, every 10 ft on the highway → [x, y, radius there]
function round(pts, r0) {
  const n = pts.length, len = pts.map((p, i) => i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0);
  const tan = pts.map((p, i) => i && i < n - 1 ? Math.abs(Math.tan(turn(wayTo(pts[i - 1], p), wayTo(p, pts[i + 1])) / 2)) : 0), want = pts.map((p, i) => (p[2] ?? r0) * tan[i]);
  const cut = want.map((w, i) => i && i < n - 1 ? Math.min(w, ...[[i, i - 1], [i + 1, i + 1]].map(([s, j]) => w + want[j] > len[s] ? len[s] * w / (w + want[j]) : w)) : 0), out = [pts[0].slice(0, 2).concat(1e9)];
  const line = (b) => { const a = out[out.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L - 1e-6;) { s = Math.min(L, s + (L > 800 && s > 60 && L - s > 70 ? 10 : 1)); out.push([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L, 1e9]); } };
  for (let i = 1; i < n; i++) {
    const [x, y] = pts[i], back = wayTo(pts[i], pts[i - 1]), a = [x - Math.sin(back) * cut[i], y + Math.cos(back) * cut[i]]; line(a); if (cut[i] < 0.01) continue;
    const h0 = wayTo(pts[i - 1], pts[i]), da = turn(h0, wayTo(pts[i], pts[i + 1])), R = cut[i] / tan[i], k = Math.max(1, Math.ceil(Math.max(R, 8) * Math.abs(da))), e = Math.sign(da);
    const cx = a[0] - Math.cos(h0) * R * e, cy = a[1] - Math.sin(h0) * R * e; for (let j = 1; j <= k; j++) { const h = h0 + da * j / k; out.push([cx + Math.cos(h) * R * e, cy + Math.sin(h) * R * e, R]); }
  }
  return out;
}
const turn = (a, b) => wrap(b - a + Math.PI, 2 * Math.PI) - Math.PI;                       // from heading a to b the short way

// one drive as a table: place, heading, bend at the hitch, steering, speed and time for every point of the way
export function track(r, floor = []) {
  const K = kindOf(r); if (!K) throw new Error(`no such vehicle: ${r.as}`); const F = -K.axles[0][0], B = F + K.rear, tail = K.hitch === undefined ? 0 : K.axles[2][0] - K.hitch, legs = [{ back: false, pts: [] }], q = [];
  r.way.forEach((p, i) => { if (p === 'back' || p === 'ahead') { const last = legs[legs.length - 1].pts; legs.push({ back: p === 'back', pts: [last[last.length - 1]] }); } else legs[legs.length - 1].pts.push(p === 'road' ? lane(i ? -2660 : 3110) : p); });
  for (const { back, pts } of legs) {
    const now = q[q.length - 1];
    if (now) now.turns = true; if (now && back && !tail) {                                    // a truck backwards: the points are for its back axle, and it looks along them
      const way = round([[now.x + Math.sin(now.h) * K.rear, now.y - Math.cos(now.h) * K.rear], ...pts.slice(1)], K.r); let h = now.h, s = 0; const off = turn(wayTo(way[1], way[0]), h);
      way.forEach(([x, y, R], i) => { if (!i) return; const a = way[i - 1], c = way[i + 1] || [2 * x - a[0], 2 * y - a[1]], ds = Math.hypot(x - a[0], y - a[1]); s += ds; const dh = turn(h, wayTo(c, a) + off * Math.max(0, 1 - s / 40)); h += dh; q.push({ x: x - Math.sin(h) * K.rear, y: y + Math.cos(h) * K.rear, h, b: 0, st: R > 1e8 ? 0 : -Math.sign(dh) * Math.atan(B / R), R, back, fx: x - Math.sin(h) * B, fy: y + Math.cos(h) * B, z: 0 }); });
      continue;
    }
    if (now && !back) pts[0] = [now.fx, now.fy];                                              // a trolley backwards: the way it would drive out of the spot, the other way round
    const way = round(back ? pts.toReversed() : pts, K.r), part = []; let h = now && !back ? now.h : wayTo(way[0], way[1]), hb = now && !back ? h + now.b : h, rear = [way[0][0] + Math.sin(h) * B, way[0][1] - Math.cos(h) * B];
    way.forEach(([x, y, R], i) => {
      const path = i ? wayTo(way[i - 1], way[i]) : h;
      h += turn(h, wayTo(rear, [x, y])); rear = [x + Math.sin(h) * B, y - Math.cos(h) * B];
      const hx = rear[0] + Math.sin(h) * (K.hitch - K.rear), hy = rear[1] - Math.cos(h) * (K.hitch - K.rear);
      if (tail) { const end = part.end; if (end) hb += turn(hb, wayTo(end, [hx, hy])); part.end = [hx + Math.sin(hb) * tail, hy - Math.cos(hb) * tail]; }
      part.push({ x: x + Math.sin(h) * F, y: y - Math.cos(h) * F, h, b: tail ? hb - h : 0, st: turn(h, path), R, back, fx: x, fy: y, z: 0 });
    });
    if (back) part.reverse(); if (q.length) { const d = Math.round((q[q.length - 1].h - part[0].h) / 2 / Math.PI) * 2 * Math.PI; part.forEach(p => { p.h += d; }); part.shift(); } q.push(...part);
  }
  q.forEach((p, i) => { p.zs = (floorAt(floor, p.fx, p.fy) + floorAt(floor, p.fx + Math.sin(p.h) * B, p.fy - Math.cos(p.h) * B)) / 2; const [a, b] = p.back ? ['x', 'y'] : ['fx', 'fy']; p.ds = i ? Math.hypot(p[a] - q[i - 1][a], p[b] - q[i - 1][b]) : 0; });
  q.forEach((p, i) => { let n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(q.length - 1, i + 3); j++) { p.z += q[j].zs; n++; } p.z /= n; });
  let from = 0; const stops = (r.stops || []).map((s) => {                                   // each at the first place after the one before where the way comes nearest
    const d = (i) => Math.hypot(q[i].x - s.at[0], q[i].y - s.at[1]); let best = -1; for (let i = from; i < q.length; i++) { if (d(i) < 6 && (best < 0 || d(i) < d(best))) best = i; else if (best >= 0 && d(i) > 12) break; }
    if (best < 0) throw new Error(`the way does not pass its stop ${s.at}`); from = best + 1; return { ...s, i: best };
  });
  q.forEach(p => { p.v = p.back ? BACK : Math.min(off(p.fx, p.fy) > 13 ? K.road : K.yard, Math.max(4, Math.sqrt(SIDE * p.R))); if (p.turns) p.v = 0; }); stops.forEach(s => { q[s.i].v = 0; });
  for (let i = 1; i < q.length; i++) q[i].v = Math.min(q[i].v, Math.sqrt(q[i - 1].v ** 2 + 2 * PULL * q[i].ds)); for (let i = q.length - 2; i >= 0; i--) q[i].v = Math.min(q[i].v, Math.sqrt(q[i + 1].v ** 2 + 2 * BRAKE * q[i + 1].ds));
  let t = 0, s = 0, roll = 0; const wait = new Map(stops.map(x => [x.i, x]));
  q.forEach((p, i) => { if (i) { t += 2 * p.ds / Math.max(.2, p.v + q[i - 1].v); s += p.ds; roll += p.back ? -p.ds : p.ds; } p.s = s; p.roll = roll; p.t = t; const w = wait.get(i); if (w) { w.t0 = t; t += w.wait; w.t1 = t; } if (p.turns) t += 1.2; p.out = t; });
  return { q, stops, total: t, length: s, fade: r.fade ?? null, ends: [r.way[0] === 'road', r.way.at(-1) === 'road'] };
}
// where it is u seconds after it set out → o
function drive(k, u, o) {
  const q = k.q; let a = 0, b = q.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (q[m].t <= u) a = m; else b = m; }
  const A = q[a], C = q[b], d = C.t - A.out, w = Math.min(d, Math.max(0, u - A.out)), f = d > 0 ? Math.min(1, (A.v * w + (C.v - A.v) * w * w / 2 / d) / Math.max(1e-6, C.ds)) : 0, m = (n) => A[n] + (C[n] - A[n]) * f;
  o.x = m('x'); o.y = m('y'); o.z = m('z'); o.h = m('h'); o.s = m('s'); o.gait[0] = m('b'); o.gait[1] = m('roll'); o.gait[2] = m('st'); return o;
}

// ---------- building: markers for all of it, hidden until show(). A thing has one marker per look; all have a place in the pool, one at a time is seen ----------
const homes = new Map();
function home(scene, ...whens) {                                                           // one group inside the other per flag: main.js sets each flag's groups on its own
  const all = Object.assign({}, ...whens), key = JSON.stringify(all); if (homes.has(key)) return homes.get(key);
  let g = scene; for (const k in all) { const n = new THREE.Group(); n.name = 'work'; n.userData[k] = all[k]; g.add(n); g = n; } if (g === scene) { g = new THREE.Group(); g.name = 'work'; scene.add(g); } homes.set(key, g); return g;
}
const mark = (g, model, variant, seed, near, scale, tint) => { const p = place(g, model, 0, 0, 0, { variant, seed, near, scale, tint, work: true }); p.visible = false; return p; };

function vehicle(g, r, k, j, n, every) {
  const load = FULL[r.as] || [r.load, r.as === 'car' ? r.load : 'empty'], full = mark(g, r.as, load[0], r.seed), empty = mark(g, r.as, load[1], r.seed), all = n * every, base = r.full !== false;
  const open = r.load === 'tarpaulin' ? mark(g, r.as, 'white sacks', r.seed) : full, fade = k.ends.map(road => k.fade ?? (road ? 260 : 40));
  return { id: r.id, g, kind: r.as, r, p: null, marks: [...new Set([full, open, empty])], gait: [0, 0, 0, 0], k, u: 0, at(T) {
    const u = wrap(T - r.start - j * every, all); this.u = u; if (u >= k.total && !r.loop) return null; drive(k, Math.min(u, k.total), this); let is = base, tip = 0, run = 0, part = -1, down = 0;
    for (const s of k.stops) {
      if (u < s.t0) break; const a = u - s.t0, f = a / s.wait, by = s.sacks, end = by && by.at(-1) + 2; part = -1;
      if (by && a < end) { const done = share(by, a); part = s.full ? done : 1 - done; down = smooth(a / 1.5) * smooth((end - a) / 1.2); } else if (s.full !== undefined && (by || f > (s.tip ? .5 : .85))) is = s.full;
      if (s.tip && f < 1) { tip = .52 * smooth(f / .3) * smooth((.95 - f) / .3); if (f < .5) run = smooth((f - .15) / .33); }
    }
    this.pour = Math.sin(Math.PI * run); this.loaded = part < 0 ? +is : part; this.gait[3] = r.as === 'truck' ? Math.floor(down * 16) + (part < 0 ? 0 : (1 - part) * .999) : tip + Math.floor(run * 100);
    const e = this.size = r.loop ? 1 : Math.max(.001, smooth(Math.min(this.s / fade[0], (k.length - this.s) / fade[1]))); const p = part > .001 ? open : part >= 0 ? empty : is ? full : empty, z = r.size || 1; p.scale.setScalar(e * z); this.gait[1] /= z; return p;
  } };
}
// sacks: the seconds at which men put one on or take one off, after the vehicle came to its stop. How many of them have been, 0 … 1
const share = (sacks, a) => { let n = 0; for (const t of sacks) n += smooth((a - t) / .4); return n / sacks.length; };
// the man on a tractor's open seat: 5.7 ft ahead of the middle, 2.4 ft up
function driver(g, v) {
  const m = mark(g, 'man', 'sitting', v.r.seed);
  return { id: v.id, g, kind: 'driver', r: v.r, p: null, marks: [m], gait: [0, 0, 0, 0], at(T) { if (!v.at(T)) return null; const e = this.size = v.size; this.h = v.h; this.x = v.x - Math.sin(v.h) * 5.7 * e; this.y = v.y + Math.cos(v.h) * 5.7 * e; this.z = v.z + 2.4 * e; m.scale.setScalar(e); return m; } };
}

// without work/people.js they stand and walk as the catalogue has them
const PLAIN = { walk: 'walking', carry: 'carrying', stand: 'standing' }, RAMP = .7, TURN = 2.2, LIFT = 1.8, EASE = .5, TINT = [0xffffff, 0xdfe6ea, 0xf2e2cc, 0xd9cfc4];   // clothes a little lighter, darker, warmer: there are only two or three men of each kind
const moment = (a) => { if (!Array.isArray(a)) return a; const s = tracks.get(a[0]); if (!s?.stops[a[1]]) throw new Error(`till: no stop ${a[1]} of ${a[0]}`); return wrap(s.start + s.stops[a[1]].t0 + (a[2] || 0), CYCLE); };
function person(g, d, floor, gaitOf) {
  const lift = d.steps.some(s => s[0] === 'take'), tools = d.steps.map(s => s[0] === 'do' ? s[1] : s[0]).filter(n => people.TOOLS?.has(n)), looks = (pose) => people.look ? people.look(d.as, pose, { load: d.load, lift }) : d.as === 'guard' && PLAIN[pose] ? 'standing' : PLAIN[pose]; let tool = tools[0];
  const as = d.as, one = d.steps[0], now = d.start === undefined && one[0] === 'till'; if (now) d = { ...d, start: moment(one[1]) };
  const beat = (d.seed || 1) * 7.3 + (d.start || 0) * 1.7 + d.at[0] * .37 + d.at[1] * .11, steps = [], sacks = [], P = (p) => [p[0], p[1], p[2] ?? floorAt(floor, p[0], p[1])]; let t = 0, at = P(d.at), h = null, sack = false; const first = at;
  const add = (q) => { steps.push({ t, a: at, b: at, h0: h ?? 0, h1: h ?? 0, ...q }); t += q.d; }, hands = () => sack ? 'carry' : tool || 'walk';   // what he has in his hands on the way
  const face = (look, pose) => { if (look === undefined) { h ??= 0; return; } const to = Array.isArray(look) ? wayTo(at, look) : look; if (h === null) h = to; const da = turn(h, to); if (Math.abs(da) > .02) { add({ d: .25 + Math.abs(da) / TURN, pose, h1: h + da, turns: da }); h += da; } }, use = (n) => { if (tools.includes(n)) tool = n; return n; };
  const go = (ps, pose, v, busy) => {                                                             // round the corners, without a stop
    const pts = [at, ...ps.map(P)].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > .05); if (pts.length < 2) return; face(pts[1], pose);
    let L = 0; const way = round(pts.map(p => [p[0], p[1], 1.6]), 0).map(([x, y], i, l) => { const a = l[i - 1], q = l[i + 1]; if (a) { L += Math.hypot(x - a[0], y - a[1]); h += turn(h, wayTo(a, q || [x, y])); } return { x, y, h, s: L }; });
    let n = 1; for (const w of way) { const near = (p) => Math.hypot(p[0] - w.x, p[1] - w.y); while (n < pts.length - 1 && near(pts[n + 1]) < Math.hypot(pts[n + 1][0] - pts[n][0], pts[n + 1][1] - pts[n][1]) - .01) n++; const f = Math.min(1, near(pts[n]) / Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1])); w.z = pts[n][2] + (pts[n - 1][2] - pts[n][2]) * f; }
    const to = pts.at(-1); v = Math.min(v, L / RAMP); add({ d: L / v + RAMP, pose, a: pts[0], b: to, L, v, way, busy }); at = to;
  };
  const wait = (s, pose, more) => { if (s > 0) add({ d: s, pose, ...more }); };
  const last = d.steps.filter(s => s[0] === 'go' || s[0] === 'rake' || s[0] === 'sweep').flatMap(s => s.filter(Array.isArray)).findLast(p => Math.hypot(p[0] - at[0], p[1] - at[1]) > .05); if (last) h = wayTo(last, at);   // he comes back from there, so that is how he stands at the start
  [...d.steps, ['go', first]].forEach(([what, a, b, c, ...more], i) => {
    const all = [a, b, c, ...more], ps = all.filter(Array.isArray), v = all.find(p => typeof p === 'number');
    if (what === 'go') go(ps, hands(), v ?? (sack ? 2.7 : 3.6)); else if (what === 'rake' || what === 'sweep') go(ps, use(what), v ?? 1, true);
    else if (what === 'do') { const pose = a === 'wait' ? hands() : use(a); face(c, pose); wait(b, pose, { busy: a !== 'wait' }); }
    else if (what === 'take' || what === 'put') { const lift = (what === 'take' ? 1 : -1) * (b ? 2 : 1); face(a, hands()); wait(LIFT / 2, hands(), { lift }); sack = lift > 0; sacks.push([(d.start || 0) + t, what, at, h]); wait(LIFT / 2, hands(), { lift }); }
    else if (what === 'till') { face(b, hands()); if (i || !now) wait(wrap(moment(a) - (d.start || 0) - t + 1e-6, CYCLE), hands()); }
    else throw new Error(`no such step: ${what}`);
  });
  for (const s of steps) if (!looks(s.pose)) throw new Error(`a ${as} has no ${s.pose}: js/work/people.js says who does what`); if (t > CYCLE + .01) throw new Error(`needs ${t.toFixed(0)} s, the cycle has ${CYCLE}`);
  const tied = d.steps.filter(s => s[0] === 'till').map(s => tracks.get(s[1][0])?.every ?? CYCLE), all = tied.length ? Math.max(...tied) : CYCLE / Math.floor(CYCLE / t + 1e-6); if (t > all + .01) throw new Error(`needs ${t.toFixed(0)} s, what he waits for comes every ${all}`); wait(all - t, hands());
  if (steps.length && h !== null) { const d0 = turn(h, steps[0].h0); if (Math.abs(d0) > .02) { const e = steps[steps.length - 1]; if (!e.L && !e.turns && e.d > 2) { e.d -= 1.6; steps.push({ ...e, t: e.t + e.d, d: 1.6, h0: h, h1: h + d0, turns: d0 }); } } }   // turns to where he looks at the start
  const by = one[0] === 'till' && Array.isArray(one[1]) && tracks.get(one[1][0]), stop = by && by.r.as === 'truck' && by.stops[one[1][1]];   // what he puts on or takes off the truck he waited for, and on or off the stack beside it
  if (stop) for (const q of sacks) { const l = stop[q[1] = (q[1] === 'put') === !!stop.full ? 'sacks' : 'stack'] ||= []; l.push(wrap(q[0] - by.start - stop.t0, CYCLE)); l.sort((a, b) => a - b); }
  const marks = {}; steps.forEach((s, i) => { s.look = looks(s.pose); marks[s.look] ??= mark(g, as, s.look, d.seed, d.near, undefined, TINT[Math.floor(beat) % 4]); const same = (o) => o && o.pose === s.pose && !!o.busy === !!s.busy; s.e0 = !same(steps[i - 1]); s.e1 = !same(steps[i + 1]); });
  return { id: d.id, g, kind: 'person', r: d, p: null, marks: Object.values(marks), gait: [0, 0, 0, 0], all, steps, sacks, stop, at(T) {
    const u = wrap(T - (d.start || 0), all); let i = 0, j = steps.length; while (j - i > 1) { const m = (i + j) >> 1; if (steps[m].t <= u) i = m; else j = m; }
    const s = steps[i], w = Math.min(u - s.t, s.d), D = s.d, half = gaitOf(as, s.look)[0], G = this.gait; let f = 0; this.h = s.h0; this.size = 1;
    if (s.L) { const v = s.v; f = (w < RAMP ? v * w * w / 2 / RAMP : w > D - RAMP ? s.L - v * (D - w) ** 2 / 2 / RAMP : v * (w - RAMP / 2)) / s.L; }
    if (s.way) { const q = s.way, l = f * s.L; let i = 0, j = q.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (q[m].s <= l) i = m; else j = m; } const A = q[i], B = q[j], g = Math.min(1, (l - A.s) / Math.max(1e-6, B.s - A.s)); for (const n of ['x', 'y', 'z', 'h']) this[n] = A[n] + (B[n] - A[n]) * g; } else [this.x, this.y, this.z] = s.a;
    const k = s.turns ? smooth(w / D) : 0; this.h += k * (s.turns || 0);
    const step = s.L ? smooth(Math.min(w, D - w) / RAMP) : s.turns ? Math.sin(Math.PI * k) * .3 : 0, l = s.L ? Math.PI * f * s.L / 2 / half : 3 * Math.PI * k;
    const e = Math.min(s.e0 ? smooth(w / EASE) : 1, s.e1 ? smooth((D - w) / EASE) : 1);
    if (people.move?.(as, s.look, s.pose, G, { t: T + beat, l, go: step, busy: s.busy, e, lift: s.lift, k: w / D })) { /* people.js says how */ }
    else if (s.pose === 'walk' || s.pose === 'carry') { const c = Math.cos(l) * step; G[0] = c - 1; G[1] = .3 * Math.sin(l) * step; G[2] = 0; G[3] = .08 * (1 - c * c); }
    else G.fill(0);
    return marks[s.look];
  } };
}

const LAYER = .575, TALL = { 'pallet stack': 3.9, 'small pile': 2.2 };                       // ft: a layer of sacks, a whole stack
function pile(g, d, floor) {
  const p = mark(g, d.as[0], d.as[1], d.seed, false, d.scale), me = { id: d.id, g, kind: 'pile', r: d, p: null, marks: [p], gait: [0, 0, 0, 0], size: 1, x: d.at[0], y: d.at[1], z: d.at[2] ?? floorAt(floor, ...d.at), h: d.heading || 0, at: () => p }; if (!d.from) return me;
  const k = tracks.get(d.from[0]), s = k?.stops[d.from[1]]; if (!s) throw new Error(`no stop ${d.from}`); const size = p.scale.clone(), keep = d.keep ?? 30, gone = d.gone ?? 40, z0 = me.z, tall = TALL[d.as[1].replace(/^(jute|flour) /, '')] * size.y, layer = LAYER * size.y;
  // sacks: comes out of the ground and goes back into it by whole layers, as the men put sacks down or take them away; what they take comes back between two trucks
  if (tall) return Object.assign(me, { at(T) {
    const u = wrap(T - k.start - s.t0, k.every), by = s.stack || [s.wait], back = Math.max(0, (u - by.at(-1) - keep) / gone), n = share(by, u), e = this.size = s.full ? 1 - .5 * Math.max(0, n - back) : Math.min(n, 1 - back); if (e < .05) return null; this.z = z0 - Math.round((1 - e) * tall / layer) * layer; return p;
  } });
  // grain: grows from second `wait` of the stop on for `up` seconds; a heap gets lower and narrower, a spread layer only thinner
  const t0 = d.wait ?? s.wait * .17, up = d.up ?? s.wait * .36, flat = d.as[1] === 'spread';
  return Object.assign(me, { at(T) {
    const u = wrap(T - k.start - s.t0 - t0, k.every), e = this.size = Math.min(u / up, 1 - (u - up - keep) / gone); if (e <= .02) return null; const w = flat && u > up ? 1 : Math.sqrt(smooth(e)), h = flat && u < up ? 1 : smooth(e); this.wide = w; p.scale.set(size.x * w, size.y * h, size.z * w); return p;
  } });
}

// ---------- the lit display on the cabin of a catalogue weighbridge: the weight in kg while a vehicle stands on the deck, else its own 00000 ----------
const KG = { truck: [10800, 23700], tractor: [4300, 7900] }, SEGS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], AT = { a: [6, 0, 20, 6], g: [6, 77, 20, 6], d: [6, 154, 20, 6], f: [0, 6, 6, 68], b: [26, 6, 6, 68], e: [0, 86, 6, 68], c: [26, 86, 6, 68] };
function scale(deck) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), map = new THREE.CanvasTexture(c), o = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.95), new THREE.MeshBasicMaterial({ map })); map.colorSpace = THREE.SRGBColorSpace; let now = 0;
  o.name = 'display'; o.position.set(deck.userData.place.variant === 'cabin to the right' ? 20 : 0, 12.45, 7.55); o.rotation.y = Math.PI; o.raycast = () => {}; o.visible = false; deck.add(o);
  return () => {
    const { x, z } = deck.position, w = live.find(w => w.p && KG[w.kind] && Math.hypot(w.x - x, w.y + z) < 9), kg = w ? Math.round((KG[w.kind][0] * (w.r.size || 1) + KG[w.kind][1] * w.loaded) / 20 + w.r.seed * 7) * 20 : 0; o.visible = kg > 0; if (!kg || kg === now) return; now = kg;
    g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ff2a12'; [...String(kg).padStart(5, '0')].forEach((d, i) => [...SEGS[d]].forEach(s => { const [a, b, w, h] = AT[s]; g.fillRect(22 + i * 45 + a, 48 + b, w, h); })); map.needsUpdate = true;
  };
}

// after the areas are built, before props.init()
export function build(scene, level, gaitOf) {
  const each = (list, fn) => (list || []).forEach(d => { if (d.high && level !== 'high') return; try { fn(d); } catch (err) { problems.push(`${d.id}: ${err.message}`); } });
  for (const { when, floor = [], routes, people, piles } of lands) {
    each(routes, d => {
      const every = d.every ?? CYCLE, r = { ...d, start: d.start || 0 }, k = Object.assign(track(r, floor), { start: r.start, every, r }), n = Math.ceil(k.total / every), g = home(scene, when, r.when); if (Math.abs(CYCLE / every - Math.round(CYCLE / every)) > 1e-6) throw new Error('every must be a whole fraction of ' + CYCLE);
      tracks.set(r.id, k); for (let j = 0; j < n; j++) { const v = vehicle(g, r, k, j, n, every); things.push(v); if (r.as === 'tractor') things.push(driver(g, v)); }
    });
    each(piles, d => things.push(pile(home(scene, when, d.when), d, floor))); each(people, d => things.push(person(home(scene, when, d.when), d, floor, gaitOf)));
  }
  // whoever stands somewhere with a rake or a shovel and nothing in the files above takes his place: the same work, on the spot
  const lone = []; scene.traverse(o => { const d = o.userData.place; if (d && /^(raking|shovelling)$/.test(d.variant) && !d.idle && !o.userData.idle && !d.work && !d.walk) lone.push(o); });
  each(lone.map((o, i) => ({ id: 'lone' + i, o })), ({ id, o }) => {                 // in plan feet, also where his building was moved as a whole
    const d = o.userData.place, g = new THREE.Group(), { x, y, z } = o.getWorldPosition(new THREE.Vector3()), to = o.getWorldDirection(new THREE.Vector3()); g.name = 'work'; g.applyMatrix4(o.parent.matrixWorld.clone().invert()); o.parent.add(g);
    things.push(person(g, { id, as: d.model, seed: d.seed, near: d.near, at: [x, -z, y], steps: [['do', d.variant === 'raking' ? 'rake' : 'shovel', CYCLE - 1, Math.atan2(to.x, to.z)]] }, [], gaitOf)); d.idle = id; });
  const decks = []; scene.traverse(o => { const id = o.userData.idle || o.userData.place?.idle; if (id) idles.push([o, id.split(' ')]); if (o.userData.boom) booms.push(o); if (o.userData.place?.model === 'weighbridge') decks.push(o); }); scales = decks.map(scale);
  if (problems.length) console.warn('work:', problems);
}

// ---------- while it runs ----------
// on: work and what stands idle for it, for the land and options shown now. motion.js calls it when either changes, before the pool is filled again
export function show(on) {
  alive.clear(); live = on ? things.filter(w => shown(w.g)) : []; live.forEach(w => alive.add(w.id));
  if (on !== was) { was = on; for (const w of things) for (const p of w.marks) p.visible = on; if (!on) { booms.forEach(o => { o.rotation.z = 0; }); scales.forEach(f => f()); } }
  for (const [o, ids] of idles) o.visible = !ids.some(id => alive.has(id));
}
// again: also put the looks not seen now where he is, so that the right version (close or far) waits there
export function run(T, put, again) {
  dust.k = 0;
  for (const w of live) {
    const p = w.at(T); w.p = p; if (p && w.pour > dust.k) Object.assign(dust, { x: w.x + Math.sin(w.h + w.gait[0]) * 13.5, y: w.y - Math.cos(w.h + w.gait[0]) * 13.5, z: w.z, k: w.pour }); if (p) { p.position.set(w.x, w.z, -w.y); p.rotation.y = w.h; }
    for (const m of w.marks) { const e = m.userData.entry, off = m !== p; if (!off || off !== e.off || (again && p)) { e.off = off; if (off && p) { m.position.copy(p.position); m.rotation.y = w.h; } put(m, again); } }
  }
  for (const o of booms) { const { x, y, way } = o.userData.boom; let up = 0; for (const w of live) if (w.p && KINDS[w.kind]) up = Math.max(up, 1 - smooth((Math.hypot(w.x - x, w.y - y) - 24) / 20)); o.rotation.z = way * 1.4 * up; }
  scales.forEach(f => f());
}

// ---------- the shader of a vehicle: wheels roll and steer, the trolley bends at the hitch and tips its bed ----------
// limb: the middle of the wheel a corner belongs to (0 = none), and 1 for the paddy on a trolley or the sacks on a truck, 2 for a truck's tail board. gait: bend, way rolled, steering, and
// for a trolley its tipping (the paddy has slid so many eighths of a foot, and the bed's angle), for a truck how far the tail board is down (in 16ths) and how much of the load is gone, from the tail on
// Used for the place and, on two near points, for the light
export function vehicleShader(model) {
  const K = KINDS[model]; if (!K || model === 'car') return null; const n = (v) => v.toFixed(3);
  const head = `
    vec2 spin(vec2 p, vec2 c, float a) { p -= c; return c + vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
    vec3 ride(vec3 p) {
      if (limb.y > 0.) { p.yz = spin(p.yz, limb.yz, -gait.y / limb.y); if (limb.z < -9.) p.xz = spin(p.xz, limb.xz, -gait.z); }${K.hitch === undefined ? '' : `
      if (position.z > ${n(K.hitch)}) { if (limb.y == 0. && position.z > .3 && position.y > 2.86) { float out1 = limb.w > 0. ? max(0., p.z + floor(gait.w) * .125 - 12.5) : 0.; if (limb.w > 0.) p.z = min(p.z + floor(gait.w) * .125, 12.5); p.yz = spin(p.yz, vec2(3., 10.4), fract(gait.w)); p.y -= out1 * .8; p.z += out1 * .15; p.x *= 1. - min(.4, out1 * .06); } p.xz = spin(p.xz, vec2(0., ${n(K.hitch)}), -gait.x); }`}
      ${model !== 'truck' ? '' : `if (limb.w > 1.5) { float o = floor(gait.w) / 16.; if (o > 0.) { if (p.y > 7.3) p = vec3(0., 5., 14.); else p.yz = spin(p.yz, vec2(3.95, 14.57), 3.05 * o); } }
      else if (limb.w > .5) p.y = max(min(p.y, 4.3), p.y - 6. * clamp(fract(gait.w) * 2. - 1. + (p.z + 6.) / 20.6, 0., 1.));`}
      return p;
    }`;
  const limb = (g, pieces, load) => {                                                                     // a triangle belongs to a wheel when all of it lies inside the wheel
    const p = g.attributes.position, out = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i += 3) for (const [z, R, x] of K.axles) if ([0, 1, 2].every(j => Math.hypot(p.getY(i + j) - R, p.getZ(i + j) - z) < R * 1.07 && Math.abs(p.getX(i + j)) > x - 1.15)) for (let j = 0; j < 3; j++) out.set([Math.sign(p.getX(i + j)) * x, R, z], (i + j) * 4);
    if (load) for (let i = 3; i < out.length; i += 4) out[i] = 1;
    if (model === 'truck') for (let i = 0; i < p.count; i += 3) {
      const all = (f) => [0, 1, 2].every(j => f(Math.abs(p.getX(i + j)), p.getY(i + j), p.getZ(i + j))), k = all((x, y, z) => x < 3.805 && y > 3.9 && z > 14.47) && !all(x => Math.abs(x - 3.78) < .004) ? 2 : all((x, y, z) => x < 3.76 && y > 4.1 && z > -5.6) && !all((x, y) => y < 4.25) ? 1 : 0;   // the tail board (not the posts beside it), the sacks (not the floor)
      if (k) for (let j = 0; j < 3; j++) out[(i + j) * 4 + 3] = k;
    }
    return new THREE.BufferAttribute(out, 4);
  };
  return { kind: 'ride' + model, head, limb, code: 'transformed = ride(transformed);', normal: 'objectNormal = normalize(ride(position + objectNormal * .02) - ride(position));' };
}
