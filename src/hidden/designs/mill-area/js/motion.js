// Movement (WP5a, WP5b): traffic on the highway, chimney smoke, people walking to and fro, a little life in the animals, wind in leaves, crops and flags.
// Where a thing is follows from the clock alone (T), so nothing piles up or drifts, and a pause carries on where it stopped.
// The movers are the markers placed with `route` or `walk` (props.movers), and the trucks and people at work (js/work.js); everything else moves inside the
// shaders of the models as they are.
// Shadows: the sun's shadow map is drawn only when something is shown or hidden. A copy of it is kept, and each moving frame that copy plus the movers go
// into the map, so cars and people have real shadows for the price of those few models. The shadows of trees and animals stay still.
// Low has none of this: everything stands where it was placed.
import * as THREE from 'three';
import { M, CYCLE } from './lib.js';
import { props } from './props.js';
import { parts } from './look.js';

const PACE = 30, REST = 4, AWAKE = 1000;   // frames a second when only this file moves things · when nothing does · ms at the full rate after the last touch, key or camera move
const WIND = new THREE.Vector2(.8, .6);    // where the wind blows to, world x, z: south-east, the usual winter wind
const TRUE = (q) => matchMedia(q).matches, KEY = 'gx3d.motion';
let can = false, on = false, T = 0, renderer = null, work = null;
const time = { value: 0 };

// first of all: reads the switch and fetches js/work.js. Without that file, or on Low, all stands as it was placed. canMove() is asked before props.init():
// true = the movers get no baked shadow. They need the other kind also while the switch is off
export async function load(level) {
  can = level !== 'low'; let saved = null; try { saved = localStorage.getItem(KEY); } catch (err) { /* storage unavailable */ }
  on = can && (saved ? saved === '1' : !TRUE('(prefers-reduced-motion: reduce)'));
  if (can) try { const w = await import('./work.js'); await w.load(); work = w; } catch (err) { console.warn('work not loaded:', err); }
}
export function build(scene, level) { if (work) try { work.build(scene, level, gaitOf); } catch (err) { console.warn('work not built:', err); work = null; } }
export const isOn = () => on, canMove = () => can;
export function set(v) { on = can && v; props.dirty = true; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (err) { /* storage unavailable */ } }

// ---------- when to draw ----------
let awake = 0, drawn = 0, limit = 0, since = 0, n = 0, slow = 0, behind = false, mine = 0, long = 0;
export const wake = () => { awake = performance.now(); };
// main.js asks on every screen refresh. busy: the camera moves or something changed; flow: the material flow is running
export function due(busy, flow) {
  const now = performance.now(), gap = now - drawn; if (busy) awake = now;
  const still = now - awake > AWAKE, live = on || flow; if (still && gap < 1000 / (live ? PACE : REST) - 5) return false;
  // look.js takes a step down when frames come slowly, but cannot know that these are held back on purpose. So the pace is judged here, over 3 s against
  // what was asked for, and look.js only gets to see the frames (props.built is not fresh) while they really are late
  const most = !still ? 33 : live ? 45 : Infinity;
  long = gap > 500 ? long + 1 : 0;                 // one long gap is a pause (hidden tab); three in a row is a slow machine
  if (most !== limit || (long && long < 3) || props.built !== mine) { limit = most; since = now; n = slow = 0; } else { n++; if (gap > most) slow++; }
  if (now - since > 3000) { behind = slow > n / 2; since = now; n = slow = 0; }
  if (!behind) props.built = mine = now; else mine = props.built;
  drawn = now; return true;
}

// ---------- shaders ----------
// adds code to the vertex shader of a material, after whatever it had already. In it: p = `transformed`, uT = the clock
function bend(m, kind, code, head = '', normal = '', more = null) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r); s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;\n' + head).replace('#include <begin_vertex>', '#include <begin_vertex>\n{ ' + code + '\n}');
    Object.assign(s.uniforms, more); if (normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + normal);
  };
  m.customProgramCacheKey = () => key + kind; m.needsUpdate = true; return m;
}
const copies = new Map();                  // our own copy of a shared material, one per kind of life, and per figure (look) where it has its own poses
function own(m, kind, code, head, normal, more, look = '') {
  const k = m.uuid + kind + look; if (!copies.has(k)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; copies.set(k, bend(c, kind, code, head, normal, more)); } return copies.get(k);
}

// leaves and crops: gusts travel over the land, each leaf card trembles a little; more the higher it stands, nothing at the foot
const SWAY = `
  #ifdef USE_INSTANCING
    vec3 q = (instanceMatrix * vec4(position, 1.)).xyz; float s2 = dot(instanceMatrix[1], instanceMatrix[1]), h = position.y * sqrt(s2);
    float g = .5 + .5 * sin(dot(q.xz, vec2(${WIND.x}, ${WIND.y})) * .02 - uT * .8 + sin(q.x * .011 + uT * .21) * 1.5);
    vec3 o = vec3(${WIND.x}, 0., ${WIND.y}) * (g * (.55 + .45 * sin(uT * 1.7 + q.x * .13 + q.z * .09)) + .3 * sin(uT * 3.1 + dot(q, vec3(.41, .3, .37)))); o.y = .1 * sin(uT * 2.6 + q.x * .5);
    transformed += (o * mat3(instanceMatrix)) / s2 * .11 * sqrt(max(h, 0.)) * min(h, 1.);
  #endif`;

// people: the catalogue's walking pose. gait.x = how far the legs are from that pose (0 = as built, -1 = together, -2 = the other leg in front), gait.y = the
// swing. limb = how far each spot goes with them (see limbs): a leg slides along more the lower it is, so it keeps its thickness. Without the two lists: as built.
// Only for a figure that js/work/people.js has no poses for (a woman with a basket), or when that file is missing
const GAIT = { man: [.93, .72], woman: [.71, .45], carrying: [.53, .3], worker: [.93, .72], other: [.7, .4] };  // half a step, swing of the hand (ft)
const STEP = `transformed.z += gait.x * limb.x; transformed.y += .3 * max(0., gait.y * limb.y) + .08 * (1. - (1. + gait.x) * (1. + gait.x)) * min(position.y / 3., 1.);`, LISTS = 'attribute vec4 gait, limb;';
// the loose pieces a figure is made of (sleeve, hand, trouser leg, shoe, shirt, tool) → for a corner, the box round its piece
function pieces(g) {
  const p = g.attributes.position, ids = new Map(), up = [], of = [], top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`; if (!ids.has(k)) ids.set(k, up.push(up.length) - 1); of.push(ids.get(k)); }
  for (let i = 0; i < p.count; i += 3) { up[top(of[i])] = top(of[i + 1]); up[top(of[i + 1])] = top(of[i + 2]); }
  const box = new Map(), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const k = top(of[i]); if (!box.has(k)) box.set(k, new THREE.Box3()); box.get(k).expandByPoint(v.fromBufferAttribute(p, i)); }
  return (i) => box.get(top(of[i]));
}
// which part of a figure each corner belongs to: the pieces are told apart by where they are
function limbs(g, [step, hand]) {
  const p = g.attributes.position, out = new Float32Array(p.count * 2), box = pieces(g), clamp = THREE.MathUtils.clamp;
  for (let i = 0; i < p.count; i++) {
    const { min, max } = box(i), x = (min.x + max.x) / 2, y = p.getY(i), low = clamp((2.9 - y) / 2.9, 0, 1);
    if (min.y < .7 && max.y < 2.8) { out[i * 2] = Math.sign(x) * step * low; out[i * 2 + 1] = Math.sign(x) * low * low; }                              // legs and shoes
    else if (min.y > 2.1 && min.y < 3.1 && max.y < 4.75 && Math.abs(x) > .35) out[i * 2] = -Math.sign(x) * hand * clamp((4.6 - y) / 2.2, 0, 1);       // arms and hands, against the legs
    else if (min.y < 1.6 && max.y > 4) out[i * 2] = clamp(p.getX(i) / .35, -1, 1) * step * low * .7;                                                    // the long shirt
  }
  return new THREE.BufferAttribute(out, 2);
}

// animals: the head goes up and down and from side to side now and then, the tail swings. [where the neck starts, head, sideways, up, tail from, tail top]
const LIFE = { cow: [-1.3, -3, .16, .16, 2.75, 3.6], buffalo: [-1.8, -3.6, .16, .14, 3.55, 3.4], goat: [-.7, -1.6, .1, .12, 9, 1] };
const ANIMAL = ([z0, z1, side, up, tail, top]) => `
  #ifdef USE_INSTANCING
    float f = dot(instanceMatrix[3].xz, vec2(.73, 1.31)), k = smoothstep(${z0.toFixed(2)}, ${z1.toFixed(2)}, position.z), t = clamp((position.z - ${tail.toFixed(2)}) * 3., 0., 1.) * clamp((${top.toFixed(2)} - position.y) / 2., 0., 1.);
    transformed.y += k * ${up} * (.5 + .5 * sin(uT * .8 + f)) * smoothstep(-.3, .5, sin(uT * .23 + f * 2.));
    transformed.x += k * ${side} * sin(uT * .47 + f * 3.) + t * .4 * sin(uT * 2.3 + f) * smoothstep(-.1, .5, sin(uT * .31 + f));
  #endif`;
const HEN = (down) => `
  #ifdef USE_INSTANCING
    float f = dot(instanceMatrix[3].xz, vec2(2.3, 3.1)), k = smoothstep(-.05, -.45, position.z), t = smoothstep(.2, .7, sin(uT * 5.2 + f)) * smoothstep(-.1, .3, sin(uT * .9 + f * 1.7));
    transformed.y += k * t * ${down ? .3 : .06}; transformed.z -= k * t * ${down ? .02 : .1};
  #endif`;

// the pool makes its meshes as models are first needed: give each new one its life
let pooled = 0;
const casters = [], cast = new THREE.Scene(), dark = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide });
function adopt() {
  const list = props.group.children; if (list.length === pooled) return;
  for (const m of list.slice(pooled)) {
    const [model, variant] = m.name.split('|'), mover = m.name.endsWith('|m'), mat = m.material;
    if (mat.alphaTest && mat.vertexColors) { if (!mat.userData.sways) { mat.userData.sways = true; bend(mat, 'sway', SWAY); } }
    else if (LIFE[model]) m.material = own(mat, model, ANIMAL(LIFE[model]));
    else if (model === 'hen') m.material = own(mat, 'hen' + variant, HEN(variant === 'pecking'));
    if (!mover) continue;
    const person = /man|worker|guard/.test(model), life = person ? work?.people.body?.(m.name, m.userData.pool.meshes.indexOf(m)) || { kind: 'step', code: STEP, limb: (g) => limbs(g, gaitOf(model, variant)) } : work?.vehicleShader(model);
    if (life) {
      const g = new THREE.BufferGeometry(); Object.entries(m.geometry.attributes).forEach(([k, v]) => g.setAttribute(k, life.lists?.[k] || v));   // the same numbers on the graphics card, and two lists of our own
      g.setAttribute('limb', life.limb(g, pieces, mat.name === 'trolley-paddy')); g.setAttribute('gait', new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 4), 4).setUsage(THREE.DynamicDrawUsage)); m.geometry = g;
      m.material = own(mat, life.kind, life.code, LISTS + (life.head || ''), life.normal, life.uniforms, life.look);
    }
    if (mat.transparent) continue;
    const c = new THREE.InstancedMesh(m.geometry, life ? own(dark, life.kind, life.code, LISTS + (life.head || ''), '', life.uniforms, life.look) : dark, 0); c.instanceMatrix = m.instanceMatrix; c.frustumCulled = false; c.userData.of = m; casters.push(c); cast.add(c);
  }
  pooled = list.length;
}

// ---------- movers ----------
const cars = [], folk = [], smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const gaitOf = (model, variant) => GAIT[variant?.split(' ')[0]] || GAIT[model] || GAIT.other;
const between = (p, r) => { const dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], L = Math.hypot(dx, dy); return { p, r, L, dx: dx / L, dy: dy / L, s0: ((p.position.x - r.a[0]) * dx + (-p.position.z - r.a[1]) * dy) / L }; };

// One lane, one speed, so the gaps between cars stay; each only falls back and catches up a little (SLACK ft either way, gaps are 240 ft and more).
// Speed and slack are such that all stands the same again after CYCLE seconds: js/work.js counts on it, its trucks join this traffic
// At the ends, more than half a mile off in the haze, a car grows out of nothing and shrinks to nothing within FADE ft
const SLACK = 40, FADE = 260, car = (m, i) => Object.assign(m, { k: i * 2.4, size: m.p.scale.clone(), v: m.L / CYCLE * Math.max(1, Math.round(m.r.speed * CYCLE / m.L)) });
function drive(c, t) {
  const w = (q) => SLACK * Math.sin(q * 6 * Math.PI / CYCLE + c.k), s = (((c.s0 + c.v * t + w(t) - w(0)) % c.L) + c.L) % c.L;
  c.p.position.x = c.r.a[0] + c.dx * s; c.p.position.z = -(c.r.a[1] + c.dy * s);
  c.p.scale.copy(c.size).multiplyScalar(Math.max(.001, smooth(Math.min(s, c.L - s) / FADE)));
}
// nobody walks through a person who stands in the same place on the plan: the way ends 3 ft before
function clear(w) {
  for (const p of w.p.parent.children) {
    if (p === w.p || p.userData.place?.walk || !/man|worker|guard/.test(p.userData.place?.model)) continue; const x = p.position.x - w.r.a[0], y = -p.position.z - w.r.a[1], s = x * w.dx + y * w.dy;
    if (Math.abs(x * w.dy - y * w.dx) > 1.8 || s < -2 || s > w.L + 2) continue; if (s < w.s0) { const cut = Math.max(0, s + 3); w.r = { ...w.r, a: [w.r.a[0] + w.dx * cut, w.r.a[1] + w.dy * cut] }; w.L -= cut; w.s0 -= cut; } else w.L = Math.min(w.L, s - 3);
  }
  return w;
}
// There, a rest, a turn on the spot with small steps, and back. Slow figures take short steps, so nobody slides
const RAMP = .7, TURN = 1.7;
// He rests as long as it takes for there and back to fit into two cycles, so work-check.mjs can see whom he ever meets
function walker(p, i) {
  const d = p.userData.place, m = clear(between(p, d.walk)); m.a = gaitOf(d.model, d.variant); m.v = Math.min(m.r.speed, 4 * m.a[0]); m.head = Math.atan2(-m.dx, m.dy); m.t0 = m.s0 / m.v + RAMP / 2; m.gx = m.gy = 0;
  const D = m.L / m.v + RAMP; m.rest = CYCLE / Math.floor(CYCLE / (D + TURN + .6 + (i * 1.37) % 4)) - D; return m;
}
function walk(w, t) {
  const v = w.v, D = w.L / v + RAMP, P = D + w.rest, k = (t + w.t0) / P, leg = Math.floor(k), u = (k - leg) * P, back = leg % 2 !== 0;
  const s = u < RAMP ? v * u * u / 2 / RAMP : u > D ? w.L : u > D - RAMP ? w.L - v * (D - u) ** 2 / 2 / RAMP : v * (u - RAMP / 2), q = smooth((u - D - (w.rest - TURN)) / TURN), at = back ? w.L - s : s;
  w.p.position.x = w.r.a[0] + w.dx * at; w.p.position.z = -(w.r.a[1] + w.dy * at); w.p.rotation.y = w.head + Math.PI * (leg % 2 + q);
  const go = u < D ? smooth(Math.min(u, D - u) / RAMP) : Math.sin(Math.PI * q) * .3, f = u < D ? Math.PI * s / (2 * w.a[0]) : 3 * Math.PI * q;
  w.gx = Math.cos(f) * go - 1; w.gy = Math.sin(f) * go; w.l = f; w.go = go;
}

// ---------- smoke ----------
// 30 soft balls that rise from the boiler's chimney, plan (39, 21), 95 ft high (js/areas/rice.js), and go off with the wind. All of it is in the shader
// and, made the same way, the dust behind a trolley that tips. path: from k (0 … 1, its age), a (seconds) and i → where a ball is, and r, how big
const FROM_CHIMNEY = `vec3 c = vec3(39., 95.5, -21.); c.y += 15. * (1. - exp(-a * .45)) + a * 2.1; c.xz += vec2(${WIND.x}, ${WIND.y}) * (a * 4.2 + a * a * .16) + vec2(sin(i * 5.1 + a * .5), cos(i * 3.7 + a * .4)) * a * .22; float r = 2. + a * .95 + sin(i * 9.) * .5;`;
const FROM_HEAP = `vec3 c = uAt.xyz + vec3(sin(i * 5.1), .2, cos(i * 3.7)) * (1.2 + a * .7); c.y += a * .8; c.xz += vec2(${WIND.x}, ${WIND.y}) * a * 1.6; float r = .8 + a * .8; vA *= uAt.w;`, uAt = { value: new THREE.Vector4() };
function smoke(N = 30, life = 16, path = FROM_CHIMNEY, dark = '.27, .27, .28', light = '.80, .79, .76', thick = .8) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = N;
  g.setAttribute('id', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uAt, fogColor: { value: null }, sun: { value: new THREE.Vector3() } },
    vertexShader: `uniform float uT; uniform vec4 uAt; attribute float id; varying vec2 vP; varying float vA, vI, vD;
      void main() {
        float k = fract(uT / ${life}. + id / ${N}.), a = k * ${life}., i = id + floor(uT / ${life}. + id / ${N}.) * 7.3; vP = position.xy; vI = i; vA = smoothstep(0., .06, k) * pow(1. - k, 1.6);
        ${path}
        vec4 e = viewMatrix * vec4(c, 1.); e.xy += position.xy * r; vD = -e.z; gl_Position = projectionMatrix * e;
      }`,
    fragmentShader: `varying vec2 vP; varying float vA, vI, vD; uniform vec3 sun, fogColor;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float no(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      void main() {
        float r = length(vP), w = no(vP * 1.7 + vI * 3.1) * .65 + no(vP * 4.3 + vI) * .35; float a = smoothstep(1., .15, r + (w - .5) * .9) * vA * ${thick}; if (a < .004) discard;
        vec3 nr = normalize(vec3(vP, sqrt(max(0., 1. - r * r)) + .3)); float l = .5 + .5 * dot(nr, normalize((viewMatrix * vec4(sun, 0.)).xyz));
        gl_FragColor = vec4(mix(mix(vec3(${dark}), vec3(${light}), l * (.7 + .6 * w)), fogColor, smoothstep(900., 3800., vD) * .7), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.name = 'smoke'; o.frustumCulled = false; o.raycast = () => {}; return o;
}

// ---------- flags ----------
// The flags of the head offices are flat boxes, merged with everything else of their paint. Their triangles are taken out of there and a cloth hangs in their
// place, turned into the wind (as boxes some stuck through the next pole). [pole x, y, side the flag was on (dx, dy), bottom, top, end]; one that moved is left alone
const FLAGS = [...[262, 266, 270].map((x, i) => [x, 223, 1, 0, i === 1 ? 25.5 : 22.5, i === 1 ? 29 : 25.8, i === 1 ? 5.25 : 5.05]), ...[312, 315.5, 319].map(x => [x, 396, 0, -1, 21.4, 24.8, 5.25])];
const CLOTH = `float u = position.x, a = u * 1.5 - uT * 5.5; transformed.z += (.3 * sin(a) + .16 * sin(a * 1.7 + position.y * .8 + 1.)) * u / 5. * 1.6; transformed.y -= .02 * u * u * (1.2 + .8 * sin(uT * .7));`;
function flags(scene) {
  const v = new THREE.Vector3(), boxes = FLAGS.map(([x, y, dx, dy, z0, z1, far]) => new THREE.Box3(new THREE.Vector3(x - .07, z0, -y - .07), new THREE.Vector3(x + .07, z1, -y + .07)).expandByPoint(v.set(x + dx * far, z0, -(y + dy * far))));
  const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.index && !Array.isArray(o.material)) meshes.push(o); });
  for (const o of meshes) {
    const g = o.geometry, p = g.attributes.position; if (!g.boundingBox) g.computeBoundingBox(); const all = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    boxes.forEach((b, i) => {
      if (!all.intersectsBox(b)) return; const got = new THREE.Box3(), taken = [], [x, y, dx, dy] = FLAGS[i];
      for (let k = 0; k < p.count; k += 3) if ([0, 1, 2].every(j => b.containsPoint(v.fromBufferAttribute(p, k + j).applyMatrix4(o.matrixWorld)))) { taken.push(k, k + 1, k + 2); [0, 1, 2].forEach(j => got.expandByPoint(v.fromBufferAttribute(p, k + j).applyMatrix4(o.matrixWorld))); }
      if (Math.abs(got.max.y - got.min.y - 3.1) > .15) return; taken.forEach(k => p.setXYZ(k, 0, 0, 0)); p.needsUpdate = true;            // anything else in there (other lands' buildings stand here too) is not a flag
      const from = dx ? got.min.x - x : got.min.z + y, to = dx ? got.max.x - x : got.max.z + y, h = got.max.y - got.min.y, c = new THREE.PlaneGeometry(to - from, h, Math.ceil((to - from) * 3), 4); c.translate((from + to) / 2, h / 2, 0);
      const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.side = THREE.DoubleSide;
      const f = new THREE.Mesh(c, bend(m, 'cloth', CLOTH)); f.position.set(x, got.min.y, -y); f.rotation.y = -Math.atan2(WIND.y, WIND.x); f.castShadow = f.receiveShadow = true; f.userData = { ...o.userData }; o.parent.add(f);
    });
  }
}

// ---------- wheat in the wind: slow waves of light and dark over the sown plots (js/ground.js draws them) ----------
function wheat() {
  const m = M.fields, was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uT = time; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('diffuseColor.rgb = gC;', `
    vec2 gF = vec2(vG.x * ${WIND.x} + vG.y * ${WIND.y}, vG.y * ${WIND.x} - vG.x * ${WIND.y});
    gC *= 1. + .22 * (texture2D(gNoise, vec2(gF.x / 620. - uT * .022, gF.y / 1500.)).r - .5) * gDry * smoothstep(0., .03, gC.g - gC.r); diffuseColor.rgb = gC;`); };
  m.customProgramCacheKey = () => key + 'wind'; m.needsUpdate = true;
}

// ---------- shadows of the movers ----------
let copy = null, stale = true, redrawn = false;
const fbo = (t) => { renderer.initRenderTarget(t); return renderer.properties.get(t).__webglFramebuffer; };
function blit(from, to) {
  const g = renderer.getContext(), w = to.width, a = fbo(from), b = fbo(to); renderer.state.bindFramebuffer(g.DRAW_FRAMEBUFFER, b); g.bindFramebuffer(g.READ_FRAMEBUFFER, a);   // three does not keep track of the reading side
  g.blitFramebuffer(0, 0, w, w, 0, 0, w, w, g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.READ_FRAMEBUFFER, null);
}
// runs inside the drawing of the scene: after three has drawn the shadow map (when it was asked to) and before the first thing that uses it
function shade() {
  const map = parts.sun.shadow.map; if (!map || !(stale || redrawn)) return; const to = renderer.getRenderTarget(), clear = renderer.autoClear;
  if (!copy) copy = new THREE.WebGLRenderTarget(map.width, map.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  redrawn ? blit(map, copy) : blit(copy, map); stale = redrawn = false;
  for (const c of casters) { const m = c.userData.of; c.visible = m.visible; c.count = m.count; }
  renderer.autoClear = false; renderer.setRenderTarget(map); renderer.render(cast, parts.sun.shadow.camera); renderer.setRenderTarget(to); renderer.autoClear = clear;
}

// ---------- called by main.js ----------
// after props.init()
let dust = null;
export function init(scene, camera, level, r) {
  renderer = r; flags(scene); dust = smoke(16, 4, FROM_HEAP, '.55, .45, .30', '.93, .84, .66', .5); dust.name = 'dust'; dust.visible = false;
  for (const s of [smoke(), dust]) { s.material.uniforms.sun.value.copy(parts.sun.position).sub(parts.sun.target.position); s.material.uniforms.fogColor.value = scene.fog.color; scene.add(s); }
  ['pointerdown', 'pointerup', 'click', 'wheel', 'keydown', 'change', 'touchmove'].forEach(e => window.addEventListener(e, wake, { capture: true, passive: true })); window.addEventListener('resize', wake);
  time.value = 40; if (!can) return;                                           // on Low the smoke stands still, but it is there
  wheat();
  props.movers.filter(p => !p.userData.place.work).forEach((p, i) => {
    const r = p.userData.place.route; if (r) cars.push(car(between(p, r), i)); else folk.push(walker(p, i));
  });
  const first = new THREE.Mesh(new THREE.PlaneGeometry(0, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); first.name = 'shade'; first.frustumCulled = false; first.renderOrder = -99; first.raycast = () => {}; first.onBeforeRender = shade; scene.add(first);
}

// props.sync() also asks for close and far versions to be chosen again, and while that happens no close version gets built. So it is called once a second,
// when nothing waits to be built; in between only the place is written
let looked = 0;
function put(p, again) {
  const e = p.userData.entry; if (again && e.q && e.ok) { props.sync(p); return; }
  p.updateWorldMatrix(false, false); if (!e.c) return; e.c.setFromMatrixPosition(p.matrixWorld); if (e.q && e.ok) props.write(e);   // also one the pool has no place for yet: after a change of land it is drawn from there
}
// once a drawn frame, before props.update(). dt in seconds; frames do not run while the tab is hidden
export function tick(dt) {
  if (work && props.dirty) work.show(on); if (!on) { if (dust) dust.visible = false; return; } T += dt; time.value = T + 40; stale = true;
  const again = T - looked > 1 && !props.busy; if (again) looked = T;
  for (const c of cars) { drive(c, T); put(c.p, again); } for (const w of folk) { walk(w, T); put(w.p, again); } if (!work) return; work.run(T, put, again); const d = work.dust; dust.visible = d.k > .02; uAt.value.set(d.x, d.z + .5, -d.y, d.k);
}
// after props.update(): the steps go to the places the pool has given the people. redraw = the shadow map is drawn anew in this frame
const G = [0, 0, 0, 0];
export function follow(redraw) {
  if (!can) return; adopt(); redrawn ||= redraw;
  for (const w of folk) { const d = w.p.userData.place; step(w.p, ...(work?.people.move?.(d.model, d.variant, d.variant === 'carrying' ? 'carry' : 'walk', G, on ? { t: T + w.t0, l: w.l, go: w.go } : { go: 1 }) ? G : [w.gx, w.gy])); } if (work) { for (const c of cars) step(c.p, 0, on ? c.v * T : 0); for (const w of work.live) if (w.p) step(w.p, ...w.gait); }
}
function step(p, a, b, c = 0, d = 0) { const e = p.userData.entry; if (e.q) for (const m of e.q.meshes) { const g = m.geometry.attributes.gait; if (g) { g.setXYZW(e.i, a, b, c, d); g.needsUpdate = true; } } }
export const test = { cars, folk, drive, walk, walker, car: (p, i) => car(between(p, p.userData.place.route), i), clock: () => T, go: (t) => { T = t; }, get work() { return work; } };   // for scripts/mill-check/motion-check.mjs and work-check.mjs
