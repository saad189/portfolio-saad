// Surfaces of the compound (WP3a): the catalogue's drawn pictures (../../mill-models/models/_surfaces.js), colour + normal + roughness, put on the
// shared M.* materials at true size in feet. The pictures are shared with the catalogue models, so they are drawn and kept once.
import { M } from './lib.js';
import { props } from './props.js';
import { parts } from './look.js';
import { SURFACES, surf, setSize, freeNoise, grime } from '../../mill-models/models/_surfaces.js';

// average colour of each picture (linear light): a paint is divided by it, so a wall keeps the owner's colour on average
const MEAN = { brick: [.404, .142, .084], plasterWhite: [.754, .736, .693], concrete: [.405, .383, .341], slabs: [.447, .406, .335], asphalt: [.121, .112, .098], sheetWhite: [.693, .687, .665], earth: [.443, .302, .161], grass: [.288, .228, .098], wood: [.311, .166, .077] };

// material: [picture, average colour as a flat paint, o]. o.ft = feet per tile if not the picture's own; o.flat = laid from the world position (see lay); o.metal
const USE = {
  brick: ['brick', 0xb87c62, { flat: 1 }], brickFace: ['brick', 0xb0654a, { flat: 1 }],
  plaster: ['plasterWhite', 0xe6dfd2, { flat: 1 }], plasterBeige: ['plasterWhite', 0xd9c8ad, { flat: 1 }], partition: ['plasterWhite', 0xf1eee8, { flat: 1 }], flourTrim: ['plasterWhite', 0xb8404b, { flat: 1 }],
  concrete: ['slabs', 0xbab2a5], road: ['slabs', 0xa39d92], paver: ['slabs', 0xbb9f8c, { ft: 4.5 }], tile: ['slabs', 0xcfc8bc, { ft: 6 }],
  slab: ['concrete', 0xb5b1aa], floorSlab: ['concrete', 0xb9b4ab], pedestal: ['concrete', 0xb9b2a6], kerb: ['concrete', 0xa7a59f], chimney: ['concrete', 0x9a948c],
  asphalt: ['asphalt', 0x57554f], soil: ['earth', 0xb29a74], grass: ['grass', 0x7f8c4e],
  cladWhite: ['sheetWhite', 0xe9ebea, { flat: 1, metal: .15 }], cladGrey: ['sheetWhite', 0xd3d9dd, { flat: 1, metal: .2 }], cladGreen: ['sheetWhite', 0x3b7555, { flat: 1, metal: .25 }], cladBlue: ['sheetWhite', 0x376693, { flat: 1, metal: .25 }], cladOrange: ['sheetWhite', 0xda8447, { flat: 1, metal: .15 }],
  roof: ['sheetWhite', 0xbdc3c8, { flat: 1, metal: .3 }], roofWhite: ['sheetWhite', 0xe2e5e7, { flat: 1, metal: .2 }],
  gravel: ['earth', null, { ft: 7 }], paddy: ['earth', null, { ft: 9 }],   // no colour given: keeps its own picture, takes only the relief
  timber: ['wood', 0x8a5a36], wood: ['wood', 0x8a6a45], pallet: ['wood', 0x9a7a52],
};

// Lays a picture on flat faces from where they stand in the world: u runs level along the face, v up it. Ribs then run down every roof whichever
// way it is built, courses stay level, and walls built in pieces line up. Only for flat faces: on a round one each corner would get its own direction.
function lay(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  {
    vec3 sP = (modelMatrix * vec4(transformed, 1.)).xyz, sN = normalize(mat3(modelMatrix) * normal); float sL = length(sN.xz);
    vec3 sUv = sL < .01 ? vec3(sP.x, -sP.z, 1.) : vec3((sP.x * sN.z - sP.z * sN.x) / sL, (sP.y - sN.y * dot(sP, sN)) / sL, 1.);
    #ifdef USE_MAP
      vMapUv = (mapTransform * sUv).xy;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv = (normalMapTransform * sUv).xy;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv = (roughnessMapTransform * sUv).xy;
    #endif
  }`);
}

// Takes most of the wide light and dark patches out of a picture (8 × 8 cells, blended): repeated over a yard or road they show as a chequer.
// The change over long distances comes from ground.js, where it does not repeat.
function even(d, n, K = 8, keep = .25) {
  const c = n / K, low = new Float32Array(K * K * 3), mean = [0, 0, 0];
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const q = ((y / c | 0) * K + (x / c | 0)) * 3; low[q] += d[i]; low[q + 1] += d[i + 1]; low[q + 2] += d[i + 2]; }
  for (let i = 0; i < low.length; i++) { low[i] /= c * c; mean[i % 3] += low[i] / (K * K); }
  const row = new Float32Array(K * 3 + 3);                                 // the cells of one line, first one again at the end
  for (let y = 0, i = 0; y < n; y++) {
    const fy = y / c - .5 + K, j = Math.floor(fy), v = fy - j, a = (j % K) * K * 3, b = ((j + 1) % K) * K * 3;
    for (let q = 0; q < row.length; q++) { const o = q % (K * 3); row[q] = (1 - keep) * (low[a + o] * (1 - v) + low[b + o] * v - mean[q % 3]); }
    for (let x = 0; x < n; x++, i += 4) {
      const fx = x / c - .5 + K, k = Math.floor(fx), u = fx - k, w = 1 - u, p = (k % K) * 3;
      d[i] -= row[p] * w + row[p + 3] * u; d[i + 1] -= row[p + 1] * w + row[p + 4] * u; d[i + 2] -= row[p + 2] * w + row[p + 5] * u;
    }
  }
}

// main.js calls it once, after initMaterials() and before any area is built. renderer is there for the anisotropy limit
export function apply(level, renderer) {
  const max = renderer.capabilities.getMaxAnisotropy(), low = level === 'low', maps = ['map', 'normalMap', 'roughnessMap'];
  Object.values(M).forEach(m => { if (m && m.map) m.map.anisotropy = max; });
  setSize(low ? 256 : 512, even);
  Object.keys(SURFACES).filter(n => n !== 'plough' && n !== 'rooftile').forEach(n => {   // the models' pictures too, then the noise can go; nothing uses these two
    const s = surf(n); if (low) s.normalMap = null;
  });
  grime();
  for (const [name, [picture, colour, o = {}]] of Object.entries(USE)) {
    const m = M[name], s = surf(picture); if (!m) continue;
    maps.forEach(k => {
      if (k === 'map' && !colour) return; m[k] = s[k]; if (!m[k]) return;
      m[k].anisotropy = max; if (o.ft) { m[k] = m[k].clone(); m[k].repeat.setScalar(1 / o.ft); }   // a clone shares the picture in graphics memory
    });
    if (colour) { m.color.set(colour); ['r', 'g', 'b'].forEach((k, i) => { m.color[k] /= MEAN[picture][i]; }); }
    m.roughness = 1; m.metalness = o.metal ?? 0; if (o.flat) m.onBeforeCompile = lay;
  }
  freeNoise();
  // asks for the shaders of an object; the graphics side makes them while the models are being built, instead of all in the first frame
  props.warm = (object, camera, scene) => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(parts.composer?.inputBuffer ?? null); renderer.compile(object, camera, scene); renderer.setRenderTarget(was); };
}
