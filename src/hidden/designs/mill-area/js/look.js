// Light, sky, shadows, effects and the drawing itself (WP4, WP5b). Everything that makes the picture is here; main.js only calls it.
// High and Medium go through a composer: scene → ambient occlusion (N8AO) → tone mapping + SMAA. Low, and any page whose effects do not load, draws straight to the screen.
// If frames stay slow the page steps down by itself (see STEPS); it never climbs back up, that is what the Quality menu is for.
// scripts/mill-check/ui-check.mjs prints how light the trees are at the overview: before this light the median was 65 of 255 with a fifth under 30.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { props } from './props.js';

export const SELECT = new THREE.Color();  // colour of the selection box, set per drawing path
export const parts = {};                  // the lights and effects, for the test scripts: hemi, sun, dome, composer, ao, tone

// Punjab winter afternoon, sun from the south-west. HAZE is the colour on the screen; the sky's colours are light in the scene, before tone mapping
const SUN = new THREE.Vector3(-330, 420, 380), HAZE = new THREE.Color(.75, .755, .735), SKY = { low: [.38, .60, .90], high: [.14, .32, .70], cloud: [1.1, 1.05, .97], glow: [.5, .36, .2] };
const EXPOSURE = 1.15;                   // tone mapping is Khronos Neutral: it keeps paints, whites and the blue of the sky as they are, where ACES bleached them
const HAZE_LIT = HAZE.clone().addScalar(.04).multiplyScalar(1 / EXPOSURE);   // the haze before tone mapping, which only takes .04 off anything this dark (up to .76)
// pixel ratio at most, shadow map, ambient occlusion. Several samples per pixel were tried: they look no better than SMAA alone and cost 2-5 ms
const LEVEL = { high: { ratio: 1.75, shadow: 4096, ao: 'Medium' }, medium: { ratio: 1.5, shadow: 2048, ao: 'Performance' }, low: { ratio: 1, shadow: 2048 } };
let renderer, scene, camera, sun, composer = null, level = 'medium';

// the renderer is made before anything else. The canvas's own antialiasing is only of use when the scene is drawn straight to it
export function create(wrap, lv) {
  level = lv; renderer = new THREE.WebGLRenderer({ antialias: lv === 'low', preserveDrawingBuffer: true });
  const phone = Math.min(window.innerWidth, window.innerHeight) < 600;   // few pixels in all, but fine ones: 1 looks blocky there
  ratio(lv === 'low' && phone ? 1.5 : LEVEL[lv].ratio);
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;                          // the soft kind ignores shadow.radius
  renderer.shadowMap.autoUpdate = false;                                 // drawn again only when render(true) asks for it
  renderer.toneMappingExposure = EXPOSURE;
  wrap.appendChild(renderer.domElement);
  return renderer;
}
const ratio = (most) => renderer.setPixelRatio(Math.min(window.devicePixelRatio, most));

export function init(sc, cam) {
  scene = sc; camera = cam;
  scene.fog = new THREE.Fog(0, 1400, 4200); straight();
  relight(); scene.environmentIntensity = 0.5;
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0xb59c68, 1.0);
  sun = new THREE.DirectionalLight(0xffe8ca, 3.9);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(LEVEL[level].shadow);
  Object.assign(sun.shadow.camera, { near: 50, far: 1600 });
  sun.shadow.bias = -0.0003; sun.shadow.radius = 1.6;
  shadowBox(430, 290);
  scene.add(hemi, sun, sun.target, dome());
  Object.assign(parts, { hemi, sun });
}

// drawing straight to the screen: three adds the fog after tone mapping, so it takes the haze as it looks on the screen
function straight() { renderer.toneMapping = THREE.NeutralToneMapping; scene.fog.color.copy(HAZE); SELECT.set(0xffc400); }

// the sky behind everything: haze at and below the horizon, exactly the fog's colour, so the fields run into it; blue above, thin high cloud, a little warmth round the sun
function dome() {
  const v = (a) => ({ value: new THREE.Vector3(...a) });
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { haze: { value: HAZE_LIT }, low: v(SKY.low), high: v(SKY.high), cloud: v(SKY.cloud), glow: v(SKY.glow), sun: { value: SUN.clone().normalize() } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = (projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.)).xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 haze, low, high, cloud, glow, sun;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
      void main() {
        vec3 d = normalize(vD); float h = max(d.y, 0.);
        vec3 c = mix(mix(haze, low, smoothstep(0., .22, h)), high, smoothstep(.12, .85, h));
        vec2 p = d.xz / (h + .16) * vec2(1.1, 2.6); p += noise(p * .7) * 1.3;
        float n = noise(p) * .5 + noise(p * 2.3 + 7.) * .28 + noise(p * 5.1 + 3.) * .15 + noise(p * 11.) * .07;
        c = mix(c, cloud, .6 * smoothstep(.48, .8, n) * smoothstep(.03, .25, h));
        c += glow * pow(max(dot(d, sun), 0.), 10.) * smoothstep(0., .2, h);
        gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) * .006, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); o.name = 'sky'; o.frustumCulled = false; o.userData.keep = true; o.renderOrder = 1; o.raycast = () => {};   // after the solid things: only where they leave sky
  parts.dome = o; return o;
}

// the light of the whole sky, drawn once on the graphics card: a physical sky without its sun (that is the DirectionalLight) over sunlit fields, which light walls from below.
// main.js calls it again when the browser has lost and restored the drawing context
export function relight() {
  const s = new THREE.Scene(), sky = new Sky(), u = sky.material.uniforms; sky.scale.setScalar(4000);
  u.sunPosition.value.copy(SUN).normalize(); u.turbidity.value = 5; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004;
  sky.material.fragmentShader = sky.material.fragmentShader.replace('* sundisk', '* 0.');
  const land = new THREE.Mesh(new THREE.CircleGeometry(3900, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(.34, .29, .17) })); land.rotation.x = -Math.PI / 2; land.position.y = -60;
  s.add(sky, land); const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(s, 0.04, 1, 8000).texture; g.dispose();
}

// awaited together with the models, before the areas are built
export async function load() {
  const want = LEVEL[level]; if (!want.ao) return;
  try {
    const [P, { N8AOPostPass }] = await Promise.all([import('postprocessing'), import('n8ao')]), s = renderer.getSize(new THREE.Vector2());
    const c = new P.EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType }), ao = new N8AOPostPass(scene, camera, s.x, s.y);
    Object.assign(ao.configuration, { aoRadius: 8, distanceFalloff: 1, intensity: 2.6, halfRes: true, color: new THREE.Color(.05, .035, .02) }); ao.setQualityMode(want.ao);
    ao.autoDetectTransparency = false;                                   // else it finds the glass by itself and draws every see-through thing twice more, 6 ms a frame. Setting transparencyAware to false does not stop it
    c.addPass(new P.RenderPass(scene, camera)); c.addPass(ao);
    const tone = new P.ToneMappingEffect({ mode: P.ToneMappingMode.NEUTRAL }); c.addPass(new P.EffectPass(camera, tone, new P.SMAAEffect()));
    renderer.toneMapping = THREE.NoToneMapping; scene.fog.color.copy(HAZE_LIT); SELECT.setRGB(4, 2.4, 0); composer = c; Object.assign(parts, { composer, ao, tone });
  } catch (err) { console.warn('effects not loaded, drawing without them:', err); }
}

// the sun's shadow box: a square of 2 × half ft around plan (220, y). main.js sets it per land
export function shadowBox(half, y) {
  sun.target.position.set(220, 0, -y); sun.position.copy(sun.target.position).add(SUN);
  sun.shadow.normalBias = 1.3 * half / sun.shadow.mapSize.x;             // ft, about 0.6 of a shadow pixel
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); sun.shadow.camera.updateProjectionMatrix();
}

export function resize(w, h) { renderer.setSize(w, h); composer?.setSize(w, h); }

// ---------- stepping down ----------
const STEPS = {
  high: [() => { ratio(LEVEL.medium.ratio); parts.ao.setQualityMode(LEVEL.medium.ao); }, () => { parts.ao.enabled = false; }, () => ratio(1)],
  medium: [() => { parts.ao.enabled = false; }, () => ratio(1)], low: [],
};
const SLOW = 33, SPAN = 3000; let times = [], since = 0, before = 0, long = 0;     // ms: the middle frame of a span is over SLOW → one step
// frames that built a model, came after a pause (hidden tab: one long gap, not three in a row) or fell in the first 3 s say nothing about the page's speed
function watch(now) {
  const dt = now - before; before = now; if (!composer || !STEPS[level].length || !window.__ready) return;
  long = dt > 500 ? long + 1 : 0;
  if (!since || (long && long < 3)) { since = now + (since ? 0 : SPAN); times = []; return; } if (now < since || now - props.built < 100) return;
  times.push(dt); if (now - since < SPAN) return;
  const mid = times.sort((a, b) => a - b)[times.length >> 1]; since = now; times = [];
  if (mid > SLOW) { STEPS[level].shift()(); const s = renderer.getSize(new THREE.Vector2()); composer.setSize(s.x, s.y); parts.steps = (parts.steps || 0) + 1; }
}

// leaves let the sun through, which the catalogue's materials do not: each new leaf material (the pool makes them as they are needed) is lightened once
const LEAVES = 1.6; let pooled = 0;
function lighten() {
  const c = props.group.children; if (c.length === pooled) return; pooled = c.length;
  for (const { material: m } of c) if (m.alphaTest && m.vertexColors) m.color.setScalar(LEAVES);
}

// once a frame. shadows = something was shown, hidden or moved, so the shadow map must be drawn again
export function render(shadows) {
  const d = camera.position.distanceTo(camera.userData.target), low = THREE.MathUtils.smoothstep(camera.position.y, 60, 400);   // from low down the far trees fade with the land (ground.js); v34: no haze when zoomed far out
  scene.fog.near = THREE.MathUtils.lerp(500, Math.max(1100, d + 500), low); scene.fog.far = THREE.MathUtils.lerp(3600, Math.max(4200, d * 2.2 + 2600), low);
  if (shadows) renderer.shadowMap.needsUpdate = true;
  watch(performance.now()); lighten();
  composer ? composer.render() : renderer.render(scene, camera);
}
