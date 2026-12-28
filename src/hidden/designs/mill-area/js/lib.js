// Shared helpers: textures, materials, geometry builders, labels, tagging.
// Units: 1 three.js unit = 1 ft. Plan (x east, y north) -> three (x, up, -y).
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const P = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
export const LABELS = [];      // CSS2D labels {obj, tier}
export const PICK = [];        // tagged groups (clickable)
export const FREE = [];        // kept-free overlays
export const T = {};           // textures
export const M = {};           // materials
export const PLACED = [];      // markers left by place(); js/props.js draws them
export const CYCLE = 240;      // seconds after which all that moves on the roads and at work (js/motion.js, js/work.js) starts again
export const MISSING = new Set();   // catalogue models that failed to load: the builders fall back to the old block shapes

export function rng(seed = 7) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// ---------- textures ----------
function canvasTex(pw, ph, tileW, tileH, draw, seed = 3) {
  const c = document.createElement('canvas');
  c.width = pw; c.height = ph;
  const g = c.getContext('2d');
  draw(g, pw, ph, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / tileW, 1 / tileH);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function speckle(g, w, h, r, n, a = 0.08, s = 2) {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${a * (0.4 + r())})`;
    g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s);
  }
}
function cladding(base, rib, tileW = 3) {
  return canvasTex(96, 64, tileW, 10, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const n = tileW; // one rib per foot
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * w / n;
      g.fillStyle = rib; g.fillRect(x - 3, 0, 6, h);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 5, 0, 2, h);
    }
  });
}
// Normal, roughness and metal maps (row 0 at the bottom) from rectangles [x, y, w, h, height, roughness, metal] in feet; later ones lie on top
function relief(tileW, tileH, rects, S = 24) {
  const w = Math.round(tileW * S), h = Math.round(tileH * S), H = new Float32Array(w * h), nm = new Uint8Array(w * h * 4), rm = new Uint8Array(w * h * 4).fill(255);
  for (const [x, y, rw, rh, z, ro = 0.9, me = 0] of [[0, 0, tileW, tileH, 0], ...rects]) {
    const x1 = Math.min(w, Math.round((x + rw) * S)), y1 = Math.min(h, Math.round((y + rh) * S));
    for (let j = Math.max(0, Math.round(y * S)); j < y1; j++) for (let i = Math.max(0, Math.round(x * S)); i < x1; i++) { const k = j * w + i; H[k] = z; rm[k * 4 + 1] = ro * 255; rm[k * 4 + 2] = me * 255; }
  }
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
    const a = (H[j * w + (i + w - 1) % w] - H[j * w + (i + 1) % w]) * S / 4, b = (H[(j + h - 1) % h * w + i] - H[(j + 1) % h * w + i]) * S / 4, l = 127.5 / Math.hypot(a, b, 1);
    nm[k] = a * l + 127.5; nm[k + 1] = b * l + 127.5; nm[k + 2] = l + 127.5; nm[k + 3] = 255;
  }
  const tex = (d) => { const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tileW, 1 / tileH); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const rough = tex(rm); return { normalMap: tex(nm), roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: 1 };
}
// A wall with one window per tileW × tileH ft: the picture holds 2 × 2 windows that differ a little (blinds, reflections, stains), the relief one.
// t.userData = { tile, relief }: box() fits whole windows to a wall with tile, wallOf() makes the material
function facade({ wall, glass, frame, trim, tileW, tileH, winW, winH, sill, band, grille, seed = 5 }) {
  const S = 32, W = 2 * tileW, H = 2 * tileH, x0 = (tileW - winW) / 2, y1 = sill + winH, F = 0.2, B = 0.13, edge = x0 > 0.55;   // S = pixels per foot
  const nx = Math.max(2, Math.round(winW / 2.2)), pw = (winW - 2 * F - (nx - 1) * B) / nx, tall = winH > 4.4, hs = tall ? [winH * 0.68 - F, winH * 0.32 - F - B] : [winH - 2 * F], panes = [];
  hs.forEach((h, j) => { for (let i = 0; i < nx; i++) panes.push([x0 + F + i * (pw + B), sill + F + j * (hs[0] + B), pw, h]); });
  const t = canvasTex(Math.round(W * S), Math.round(H * S), W, H, (g, w, h, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 2600, 0.05);
    for (let i = 0; i < 26; i++) { const q = (1 + r() * 2.5) * S, x = q + r() * (w - 2 * q), y = q + r() * (h - 2 * q), a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, `rgba(${r() < .5 ? '70,58,44' : '255,250,240'},.055)`); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
    const R = (x, y, rw, rh, c) => { g.fillStyle = c; g.fillRect(x, y, rw, rh); }, down = (x, ya, rw, yb, ca, cb) => { const q = g.createLinearGradient(0, ya, 0, yb); q.addColorStop(0, ca); q.addColorStop(1, cb); R(x, Math.min(ya, yb), rw, Math.abs(yb - ya), q); };
    for (let n = 0; n < 4; n++) {
      g.setTransform(S, 0, 0, -S, (n % 2) * tileW * S, h - (n >> 1) * tileH * S);                 // feet, y up, from the tile's lower left corner
      if (trim) R(0, 0, tileW, 0.9, trim);                                                        // floor-line band
      if (band) R(0, y1 + 0.25, tileW, 0.25, band);
      if (edge) { R(x0 - .35, sill, winW + .7, winH + .35, 'rgba(255,255,255,.26)'); R(x0 - .4, sill - .3, winW + .8, .3, 'rgba(255,255,255,.4)'); }   // surround, sill
      for (const x of [x0 - .1, x0 + winW - .25]) for (let k = 0; k < 3; k++) down(x + (r() - .5) * .4, sill - .3, .06 + r() * .12, sill - .3 - (0.3 + r() * 0.6) * (sill - .4), 'rgba(62,50,38,.15)', 'rgba(62,50,38,0)');   // rain marks under the sill's ends
      R(x0, sill, winW, winH, frame);
      const blind = r() < 0.45 ? 0.25 + r() * 0.5 : 0, far = r() * 0.2;
      for (const [x, y, w1, h1] of panes) {
        down(x, y, w1, y + h1, glass[1], glass[0]); R(x, y, w1, h1, 'rgba(196,220,234,.2)'); R(x, y, w1, h1, `rgba(16,24,32,${far * 0.35 + r() * 0.08})`);
        g.save(); g.beginPath(); g.rect(x, y, w1, h1); g.clip();
        if (blind) R(x, y1 - blind * winH, w1, winH, 'rgba(222,212,192,.42)');
        g.fillStyle = 'rgba(214,232,244,.13)'; const a = x0 + winW * (0.2 + far); g.beginPath(); g.moveTo(a, sill); g.lineTo(a + winW * .22, sill); g.lineTo(a + winW * .55, y1); g.lineTo(a + winW * .33, y1); g.fill();   // the sky in the glass
        down(x, y + h1, w1, y + h1 - 0.45, 'rgba(8,12,16,.5)', 'rgba(8,12,16,0)'); R(x, y, .09, h1, 'rgba(8,12,16,.35)'); g.restore();                // shade of the reveal
      }
      if (grille) for (let x = x0 + .4; x < x0 + winW - .2; x += .42) R(x, sill + .1, .06, winH - .2, 'rgba(30,30,30,.75)');
      down(x0, y1, winW, y1 - 0.3, 'rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }, seed);
  t.userData = { tile: { w: tileW, h: tileH, winW, winH, sill }, relief: relief(tileW, tileH, [...(trim ? [[0, 0, tileW, .9, .1]] : []), ...(edge ? [[x0 - .35, sill, winW + .7, winH + .35, .12], [x0 - .4, sill - .3, winW + .8, .3, .25]] : []),
    [x0, sill, winW, winH, -.22, .5, .2], ...panes.map(p => [...p, -.3, .07, .4])]) };
  return t;
}
// the offset keeps a wall in front of a column or slab edge that ends flush with it
const wallOf = (t) => { const m = new THREE.MeshStandardMaterial({ map: t, ...t.userData.relief, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.userData.tile = t.userData.tile; return m; };

export function initTextures() {
  T.concrete = canvasTex(256, 256, 12, 12, (g, w, h, r) => {
    g.fillStyle = '#c4beb3'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 2600, 0.07);
    g.strokeStyle = 'rgba(95,88,80,.55)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  });
  T.road = canvasTex(256, 256, 12, 12, (g, w, h, r) => {
    g.fillStyle = '#a9a59d'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 3200, 0.09);
    g.strokeStyle = 'rgba(70,66,60,.5)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  }, 11);
  T.asphalt = canvasTex(256, 256, 10, 10, (g, w, h, r) => {
    g.fillStyle = '#4b4d51'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 4000, 0.12);
  });
  T.soil = canvasTex(256, 256, 24, 24, (g, w, h, r) => {
    g.fillStyle = '#b7a17d'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 5000, 0.10, 3);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,95,60,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 30, 4 + r() * 16, r() * 3, 0, 7); g.fill(); }
  });
  T.gravel = canvasTex(256, 256, 8, 8, (g, w, h, r) => {
    g.fillStyle = '#9d968a'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 6000, 0.18, 3);
  });
  T.grass = canvasTex(256, 256, 12, 12, (g, w, h, r) => {
    g.fillStyle = '#6e9a48'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = r() < .5 ? 'rgba(40,80,20,.18)' : 'rgba(170,210,110,.15)'; g.fillRect(r() * w, r() * h, 1, 3); }
  });
  T.crop = canvasTex(256, 256, 20, 20, (g, w, h, r) => {
    g.fillStyle = '#8b6f4a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) { const y = (i + .5) * h / 10; g.fillStyle = '#5e8f37'; g.fillRect(0, y - 7, w, 14); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(30,60,10,.25)'; g.fillRect(r() * w, r() * h, 1, 2); }
  });
  T.brick = canvasTex(192, 96, 4, 2, (g, w, h, r) => {
    g.fillStyle = '#cbbba1'; g.fillRect(0, 0, w, h);
    const rows = 8, per = 6, bh = h / rows, bw = w / per;
    for (let j = 0; j < rows; j++) for (let i = -1; i < per; i++) {
      const off = j % 2 ? bw / 2 : 0, l = 150 + r() * 40;
      g.fillStyle = `rgb(${l},${l * 0.48},${l * 0.34})`;
      g.fillRect(i * bw + off + 1, j * bh + 1, bw - 2, bh - 2);
    }
  });
  T.roof = canvasTex(64, 96, 6, 3, (g, w, h) => {
    g.fillStyle = '#c9ced2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const y = (i + .5) * h / 6; g.fillStyle = '#9ea5ab'; g.fillRect(0, y - 3, w, 6); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y - 6, w, 2); }
  });
  T.roofWhite = canvasTex(64, 96, 6, 3, (g, w, h) => {
    g.fillStyle = '#eceeef'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const y = (i + .5) * h / 6; g.fillStyle = '#c7ccd0'; g.fillRect(0, y - 3, w, 6); }
  });
  T.cladWhite = cladding('#eef0ef', '#d3d8da');
  T.cladGrey = cladding('#dfe4e7', '#bcc4ca');
  T.cladGreen = cladding('#3f7d5b', '#2e6247');
  T.cladBlue = cladding('#3c6e9e', '#2c5680');
  T.louvre = canvasTex(64, 64, 2, 2, (g, w, h) => {
    g.fillStyle = '#2f6b4f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#1c4433'; g.fillRect(0, i * h / 6, w, 4); }
  });
  T.shutter = canvasTex(64, 64, 4, 2, (g, w, h) => {
    g.fillStyle = '#9aa3a9'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { g.fillStyle = '#7d868c'; g.fillRect(0, i * h / 12, w, 2); }
  });
  {                                                                                                   // M.glass: a framed pane every 4 × 4.5 ft; box() fits whole panes to a window
    const w = 4, h = 4.5, F = 0.13, S = 32;
    T.glass = canvasTex(4 * w * S, 2 * h * S, 4 * w, 2 * h, (g, W, H, r) => {
      g.fillStyle = '#3f474d'; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 8; k++) { const x = (k % 4 * w + F) * S, y = ((k >> 2) * h + F) * S, pw = (w - 2 * F) * S, ph = (h - 2 * F) * S, q = g.createLinearGradient(0, y, 0, y + ph), a = r() * .22; q.addColorStop(0, '#5a7d94'); q.addColorStop(1, '#a3c0cf'); g.fillStyle = q; g.fillRect(x, y, pw, ph); g.fillStyle = `rgba(14,22,30,${a})`; g.fillRect(x, y, pw, ph);
        g.fillStyle = 'rgba(214,232,244,.13)'; g.beginPath(); g.moveTo(x + pw * (.1 + a), y + ph); g.lineTo(x + pw * (.35 + a), y + ph); g.lineTo(x + pw * (.75 + a), y); g.lineTo(x + pw * (.5 + a), y); g.fill(); g.fillStyle = 'rgba(8,12,16,.4)'; g.fillRect(x, y, pw, 5); g.fillRect(x, y, 3, ph); }
    });
    T.glass.userData = { tile: { w, h }, relief: relief(w, h, [[0, 0, w, h, 0, .5, .3], [F, F, w - 2 * F, h - 2 * F, -.08, .07, .4]]) };
  }
  T.roller = canvasTex(256, 128, 8, 4, (g, w, h, r) => {                                              // roller shutter: 4 in slats, a little grime
    g.fillStyle = '#a2abb1'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { const y = i * h / 12; g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, y + 2, w, 3); g.fillStyle = 'rgba(40,46,52,.55)'; g.fillRect(0, y + h / 12 - 2, w, 2); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(84,64,44,${.03 + r() * .07})`; g.fillRect(r() * w, 0, 1 + r() * 5, h); } speckle(g, w, h, r, 500, .05);
  });
  T.roller.userData.relief = relief(1, 1 / 3, [[0, 0, 1, .05, -.05, .5, .5], [0, .05, 1, .06, 0, .45, .5], [0, .11, 1, .13, .03, .45, .5], [0, .24, 1, .06, 0, .45, .5], [0, .3, 1, .04, -.05, .5, .5]], 60);
  T.paddy = canvasTex(256, 256, 16, 16, (g, w, h, r) => {
    g.fillStyle = '#d4a53c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) { g.strokeStyle = `rgba(150,105,25,${.15 + r() * .2})`; g.beginPath(); const y = i * 4 + r() * 2; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + r() * 6 - 3, 2 * w / 3, y + r() * 6 - 3, w, y); g.stroke(); }
    speckle(g, w, h, r, 2000, .08);
  });
  T.hatch = canvasTex(64, 64, 8, 8, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(30,150,90,.9)'; g.lineWidth = 7;
    for (let k = -w; k < 2 * w; k += 21) { g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
  });
  T.office = facade({ wall: '#f1eee8', glass: ['#3e5d73', '#7d9bb0'], frame: '#2c3338', tileW: 10, tileH: 12, winW: 8, winH: 7, sill: 3, trim: '#d8d2c8' });
  T.house = facade({ wall: '#efe6d6', glass: ['#4d6170', '#93a9b8'], frame: '#6b4a32', tileW: 12, tileH: 11, winW: 5, winH: 5, sill: 3, trim: '#cdbfa6', grille: true });
  T.flats = facade({ wall: '#e9e2d6', glass: ['#455b6b', '#8aa1b1'], frame: '#5b5e60', tileW: 10, tileH: 10, winW: 4.5, winH: 5, sill: 3, trim: '#c9bfae', grille: true });
  T.flour = facade({ wall: '#d9783a', glass: ['#38505e', '#6f8c9c'], frame: '#a8323e', tileW: 12, tileH: 13, winW: 4, winH: 5, sill: 4, trim: '#b8404b' });
  T.annex = facade({ wall: '#e08a4c', glass: ['#38505e', '#6f8c9c'], frame: '#a8323e', tileW: 10, tileH: 11, winW: 5, winH: 5.5, sill: 3, trim: '#b8404b' });
  T.lab = facade({ wall: '#f4f5f6', glass: ['#3c5a70', '#86a3b6'], frame: '#2f6fa8', tileW: 8, tileH: 12, winW: 4, winH: 4, sill: 4, band: '#2f6fa8' });
  T.cabin = facade({ wall: '#e7e3dc', glass: ['#3c5a70', '#86a3b6'], frame: '#444', tileW: 7, tileH: 10, winW: 4, winH: 3.5, sill: 3.5 });
  T.solar = canvasTex(128, 64, 6, 3.3, (g, w, h) => {
    g.fillStyle = '#c8ccd2'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#1d2b4a'); grd.addColorStop(1, '#2d4572');
    g.fillStyle = grd; g.fillRect(2, 2, w - 4, h - 4);
    g.strokeStyle = 'rgba(180,200,230,.35)';
    for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * w / 12, 2); g.lineTo(i * w / 12, h - 2); g.stroke(); }
    for (let j = 1; j < 6; j++) { g.beginPath(); g.moveTo(2, j * h / 6); g.lineTo(w - 2, j * h / 6); g.stroke(); }
  });
  T.truckArt = canvasTex(256, 128, 1, 1, (g, w, h, r) => {
    const c = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#3a86ff', '#ff006e', '#8338ec', '#06d6a0'];
    for (let i = 0; i < 9; i++) { g.fillStyle = c[i % c.length]; g.fillRect(0, i * h / 9, w, h / 9 + 1); }
    for (let i = 0; i < 40; i++) { g.fillStyle = c[Math.floor(r() * c.length)]; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 7, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 16; i++) g.fillRect(i * 16 + 4, h - 10, 8, 6);
  });
  T.truckArt.repeat.set(1, 1);
  // see-through railing (posts every 4 ft, top + mid rail, toe board), tinted by material colour
  T.railing = canvasTex(128, 112, 4, 3.5, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 6, h); g.fillRect(0, 0, w, 6); g.fillRect(0, h * 0.48, w, 4); g.fillRect(0, h - 12, w, 12);
  });
  T.railDeco = canvasTex(128, 112, 4, 3.5, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.lineWidth = 5;
    g.fillRect(0, 0, 6, h); g.fillRect(0, 0, w, 7); g.fillRect(0, h - 10, w, 10);
    g.beginPath(); g.moveTo(w / 2, h * 0.22); g.lineTo(w * 0.72, h * 0.5); g.lineTo(w / 2, h * 0.78); g.lineTo(w * 0.28, h * 0.5); g.closePath(); g.stroke();
  });
  T.grating = canvasTex(64, 64, 1, 1, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 3, h);
    for (let j = 0; j < 2; j++) g.fillRect(0, j * 32, w, 3);
  });
  T.ladder = canvasTex(48, 32, 1.5, 1, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); g.fillRect(0, h / 2 - 2, w, 4);
  });
  T.panels = canvasTex(128, 160, 4, 5, (g, w, h, r) => {
    g.fillStyle = '#5f9d6c'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 500, 0.05);
    g.strokeStyle = '#3f6f4a'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(6, 6, w - 12, 10);
  });
  T.jute = canvasTex(128, 48, 2.8, 1.0, (g, w, h, r) => {
    g.fillStyle = '#b08d5a'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 900, 0.10);
    for (let i = 0; i < w; i += 4) { g.fillStyle = 'rgba(90,65,35,.18)'; g.fillRect(i, 0, 1, h); }
    g.fillStyle = 'rgba(60,40,20,.55)'; g.font = 'bold 14px sans-serif'; g.fillText('MRM', w * 0.36, h * 0.62);
    g.strokeStyle = 'rgba(70,50,25,.6)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
  }, 17);
  T.cladOrange = cladding('#e08a4c', '#c8733a');
  T.orangeWall = canvasTex(512, 704, 16, 22, (g, w, h, r) => {                              // rendered brick bays of 8 ft: pilaster, plinth band, high-level louvred vent
    g.fillStyle = '#dc8044'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 2600, 0.05);
    for (const x of [0, 256]) {
      g.fillStyle = 'rgba(255,225,190,.13)'; g.fillRect(x, 0, 40, h); g.fillStyle = '#b8404b'; g.fillRect(x, h - 40, 256, 40);
      g.fillRect(x + 82, 48, 132, 72); for (let i = 0; i < 7; i++) { g.fillStyle = '#33261f'; g.fillRect(x + 90, 56 + i * 8, 116, 6); g.fillStyle = '#7a4a34'; g.fillRect(x + 90, 61 + i * 8, 116, 2); }
      for (let i = 0; i < 7; i++) { const y = 120, l = 50 + r() * 150, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(62,44,32,.22)'); q.addColorStop(1, 'rgba(62,44,32,0)'); g.fillStyle = q; g.fillRect(x + 84 + r() * 122, y, 2 + r() * 7, l); }
      const q = g.createLinearGradient(0, h - 40, 0, h - 130); q.addColorStop(0, 'rgba(92,66,44,.3)'); q.addColorStop(1, 'rgba(92,66,44,0)'); g.fillStyle = q; g.fillRect(x, h - 130, 256, 90);
    }
  }, 31);
  T.orangeWall.userData = { tile: { w: 8, h: 22 }, relief: relief(8, 22, [[0, 0, 1.25, 22, .2], [0, 0, 8, 1.25, .3], [2.55, 18.2, 4.15, 2.3, .15], ...Array.from({ length: 7 }, (_, i) => [2.8, 18.5 + i * .25, 3.65, .13, -.15])]) };
  T.stone = canvasTex(128, 128, 4, 4, (g, w, h, r) => {
    g.fillStyle = '#9a8f80'; g.fillRect(0, 0, w, h);
    let y = 0; while (y < h) { const rh = 10 + r() * 14; let x = -r() * 20; while (x < w) { const rw = 18 + r() * 30, l = 140 + r() * 60; g.fillStyle = `rgb(${l},${l * 0.93},${l * 0.84})`; g.fillRect(x + 1, y + 1, rw - 2, rh - 2); x += rw; } y += rh; }
  }, 23);
  T.silo = cladding('#d5dade', '#aab2b8', 3);
  T.sign = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#fbf7ef'; x.fillRect(0, 0, 1024, 128); x.strokeStyle = '#b8404b'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 118);
    x.fillStyle = '#b8404b'; x.font = 'bold 74px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AL-SADIQ FLOUR MILLS', 512, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  T.gateSign = (() => {                                                                              // v38: two lines, sized to fit between the pillars
    const W = 2048, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#1f5e3a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e8c35a'; x.lineWidth = 12; x.strokeRect(6, 6, W - 12, H - 12);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const fit = (txt, size, maxW) => { x.font = `bold ${size}px Georgia, serif`; const w = x.measureText(txt).width; if (w > maxW) x.font = `bold ${Math.floor(size * maxW / w)}px Georgia, serif`; };
    fit('MASHALLAH RICE MILL', 84, W * 0.7); x.fillText('MASHALLAH RICE MILL', W / 2, 80);
    x.fillStyle = '#e8c35a'; x.fillRect(W * 0.3, 127, W * 0.4, 3); x.fillStyle = '#ffffff';
    fit('AL-SADIQ FLOUR MILLS', 84, W * 0.7); x.fillText('AL-SADIQ FLOUR MILLS', W / 2, 182);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  T.beige = facade({ wall: '#d9c8ad', glass: ['#30495b', '#7894a8'], frame: '#3a3f44', tileW: 8, tileH: 11, winW: 6.4, winH: 7.5, sill: 1.5 });
  T.timber = canvasTex(64, 64, 2, 2, (g, w, h, r) => { g.fillStyle = '#8a5a36'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,35,18,${0.1 + r() * 0.2})`; g.fillRect(r() * w, 0, 1 + r() * 2, h); } }, 41);
  T.hq = facade({ wall: '#dccbb0', glass: ['#2f4a5e', '#6f8da3'], frame: '#3a3f44', tileW: 6, tileH: 12, winW: 3.2, winH: 8.5, sill: 1.2 });
  T.ops = facade({ wall: '#d9d6d0', glass: ['#34505f', '#7f9bad'], frame: '#2c3338', tileW: 8, tileH: 12, winW: 7.4, winH: 4.5, sill: 3.5, band: '#5b6168' });
  T.hqSign = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 512, 256); x.fillStyle = '#f7f3ea';
    x.font = 'bold 64px Georgia, serif'; x.textAlign = 'center'; x.fillText('HEAD OFFICE', 256, 96);
    x.font = '30px Georgia, serif'; x.fillText('MashAllah Rice Mill', 256, 160); x.fillText('Al-Sadiq Flour Mills', 256, 204);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  T.officeSign = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
    x.clearRect(0, 0, 512, 96); x.fillStyle = '#f4efe4'; x.font = 'bold 34px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HEAD OFFICE  ·  RECEPTION', 256, 50, 490);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  T.decal = (() => {                                                                                 // stains for decal(): four soft pictures in one sheet, clear at every edge
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), r = rng(29), N = 512;
    const blob = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.6})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
    const cell = (i, draw) => { g.save(); g.translate((i % 2) * N, (i >> 1) * N); g.beginPath(); g.rect(0, 0, N, N); g.clip(); draw(); g.restore(); };
    cell(0, () => { for (const x of [130, 185, 327, 382]) for (let y = 40; y < 472; y += 5) { const e = Math.min(1, (y - 40) / 110, (472 - y) / 110); g.fillStyle = `rgba(38,34,30,${e * (0.1 + r() * 0.13)})`; g.fillRect(x - 17 + r() * 3, y, 30 + r() * 4, 3.4); } });   // tracks
    cell(1, () => { for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() ** 2 * 170, q = 14 + r() * 58; blob(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, q, q * (0.6 + r() * 0.5), '24,21,20', 0.16 + r() * 0.22); } });   // oil
    cell(2, () => { for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 165, q = 24 + r() * 58; blob(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, q, q * (0.5 + r() * 0.6), r() < .5 ? '176,150,112' : '150,124,88', 0.07 + r() * 0.1); } });   // dust
    cell(3, () => { for (let i = 0; i < 9000; i++) { const a = r() * 6.28, d = r() ** 0.8 * 225; g.fillStyle = `rgba(${182 + r() * 40 | 0},${142 + r() * 40 | 0},${72 + r() * 40 | 0},${(1 - d / 235) * 0.75})`; g.fillRect(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 3 + r() * 3, 2 + r() * 2); } });   // paddy
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  T.hedge = (() => {                                                                                 // clipped hedge: leaves over dark gaps, the same leaves in the relief
    const w = 8, h = 4, r = rng(53), leaves = Array.from({ length: 1500 }, () => [r() * w, r() * h, .13 + r() * .16, r()]);
    const t = canvasTex(512, 256, w, h, (g, W, H) => {
      g.fillStyle = '#2f4f22'; g.fillRect(0, 0, W, H); const S = W / w;
      leaves.forEach(([x, y, s, l]) => { for (const dx of [0, x < 1 ? w : -w]) for (const dy of [0, y < 1 ? h : -h]) { g.fillStyle = `hsl(${88 + l * 22},${36 + l * 14}%,${25 + l * 19}%)`; g.beginPath(); g.ellipse((x + dx) * S, H - (y + dy) * S, s * S, s * S * .55, l * 40, 0, 7); g.fill(); } });
    });
    t.userData.relief = relief(w, h, leaves.map(([x, y, s, l]) => [x - s * .7, y - s * .5, s * 1.4, s, .02 + l * .07, 1]), 32); return t;
  })();
  T.bags = canvasTex(128, 48, 2.6, 0.9, (g, w, h) => {
    g.fillStyle = '#efeee6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2e7d4f'; g.fillRect(w * 0.3, h * 0.25, w * 0.4, h * 0.5);
    g.fillStyle = '#c0392b'; g.fillRect(w * 0.36, h * 0.38, w * 0.28, h * 0.12);
    g.strokeStyle = 'rgba(80,80,70,.45)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
  });
}

export function initMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  Object.assign(M, {
    concrete: std({ map: T.concrete }),
    road: std({ map: T.road }),
    asphalt: std({ map: T.asphalt, roughness: 0.95 }),
    soil: std({ map: T.soil, roughness: 1 }),
    gravel: std({ map: T.gravel, roughness: 1 }),
    grass: std({ map: T.grass, roughness: 1 }),
    crop: std({ map: T.crop, roughness: 1 }),
    fields: std({ roughness: 1 }),                                                                    // painted by ground.js
    brick: std({ map: T.brick }),
    plaster: std({ color: 0xece6db }),
    roof: std({ map: T.roof, metalness: 0.35, roughness: 0.55 }),
    roofWhite: std({ map: T.roofWhite, metalness: 0.2, roughness: 0.6 }),
    cladWhite: std({ map: T.cladWhite, metalness: 0.15, roughness: 0.6 }),
    cladGrey: std({ map: T.cladGrey, metalness: 0.2, roughness: 0.6 }),
    cladGreen: std({ map: T.cladGreen, metalness: 0.3, roughness: 0.55 }),
    cladBlue: std({ map: T.cladBlue, metalness: 0.3, roughness: 0.55 }),
    trimRed: std({ color: 0xb3262d, metalness: 0.2, roughness: 0.5 }),
    trimGreen: std({ color: 0x2f6b4f, metalness: 0.2, roughness: 0.5 }),
    louvre: std({ map: T.louvre, metalness: 0.2 }),
    shutter: std({ map: T.shutter, metalness: 0.5, roughness: 0.45 }),                                // front.js and ultra.js make shop fronts from it; shutter() itself uses roller
    roller: std({ map: T.roller, ...T.roller.userData.relief }),
    steel: std({ color: 0x7c858c, metalness: 0.6, roughness: 0.4 }),
    steelDark: std({ color: 0x5b666c, metalness: 0.3, roughness: 0.5 }),
    steelGreen: std({ color: 0x3f8a5a, metalness: 0.35, roughness: 0.45 }),
    steelBlue: std({ color: 0x2f6db0, metalness: 0.35, roughness: 0.45 }),
    stainless: std({ color: 0xdfe3e6, metalness: 0.9, roughness: 0.22 }),
    yellow: std({ color: 0xf2c230, roughness: 0.5 }),
    rail: std({ color: 0xe8b62c, metalness: 0.3, roughness: 0.5 }),
    slab: std({ color: 0xb9b6b0 }),
    glass: wallOf(T.glass),
    office: wallOf(T.office),
    house: wallOf(T.house),
    flats: wallOf(T.flats),
    flour: wallOf(T.flour),
    annex: wallOf(T.annex),
    flourTrim: std({ color: 0xb8404b }),
    lab: wallOf(T.lab),
    cabin: wallOf(T.cabin),
    paddy: std({ map: T.paddy, roughness: 1 }),
    husk: std({ color: 0xa57b45, roughness: 1 }),
    chimney: std({ color: 0x9a948c }),
    solar: std({ map: T.solar, metalness: 0.5, roughness: 0.25 }),
    whitePaint: std({ color: 0xf4f4f0 }), roadPaint: std({ color: 0xdcd8cc, roughness: 0.95 }),
    tarp: std({ color: 0x2b6cb3, roughness: 0.7 }),
    trunk: std({ color: 0x6b5138 }),
    leaf: std({ color: 0xffffff }),
    ghost: new THREE.MeshStandardMaterial({ color: 0xbdb6d6, transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.9 }),
    ghostEdge: new THREE.LineBasicMaterial({ color: 0x6d5fa8, transparent: true, opacity: 0.8 }),
    hatch: new THREE.MeshBasicMaterial({ map: T.hatch, transparent: true, opacity: 0.3, depthWrite: false }),
    freeEdge: new THREE.LineBasicMaterial({ color: 0x1e9a5a }),
    truckArt: std({ map: T.truckArt }),
    cab: std({ color: 0xd8362f, roughness: 0.5 }),
    tyre: std({ color: 0x1d1d1f }),
  });
  const see = (map, color) => new THREE.MeshStandardMaterial({ map, color, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.3, roughness: 0.5 });
  Object.assign(M, {
    railBlue: see(T.railing, 0x2f73b8), railGreen: see(T.railing, 0x3f8a5a), railYellow: see(T.railing, 0xe8b62c),
    railDeco: see(T.railDeco, 0xe0782c), grating: see(T.grating, 0x2f5f8f), ladder: see(T.ladder, 0x3f8a5a),
    panels: std({ map: T.panels, metalness: 0.3, roughness: 0.5 }),
    cream: std({ color: 0xe8dcc4, metalness: 0.2, roughness: 0.6 }),
    machine: std({ color: 0xe9e6dc, metalness: 0.25, roughness: 0.5 }),
    machineBlue: std({ color: 0x2f6db0, metalness: 0.3, roughness: 0.5 }),
    machineGreen: std({ color: 0x4f9a6a, metalness: 0.3, roughness: 0.5 }),
    motor: std({ color: 0x3b4c5c, metalness: 0.5, roughness: 0.4 }),
    bags: std({ map: T.bags }),
    pallet: std({ color: 0x9a7a52 }),
    boilerShell: std({ color: 0x8c9399, metalness: 0.6, roughness: 0.35 }),
    pedestal: std({ map: T.concrete, color: 0xd8d4cc }),
    kurta: std({ color: 0xf6f7f8 }), skin: std({ color: 0xb98a68 }),
    kurta2: std({ color: 0x8fa7b8 }), kurta3: std({ color: 0xc9b38a }),
    jute: std({ map: T.jute, roughness: 1 }),
    tarpGreen: std({ color: 0x2f7d4a, roughness: 0.7 }),
    vent: std({ color: 0x2a2d30, roughness: 0.9 }),
    tractorRed: std({ color: 0xc8262b, metalness: 0.3, roughness: 0.45 }),
    trolley: std({ color: 0x2c5fa8, metalness: 0.3, roughness: 0.55 }),
    wood: std({ color: 0x8a6a45 }),
    stone: std({ map: T.stone, roughness: 0.9 }),
    hedge: std({ map: T.hedge, normalMap: T.hedge.userData.relief.normalMap, roughness: 1 }),
    flowers: std({ color: 0xd94f7a, roughness: 1 }),
    water: std({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, color: 0x5b7f95, metalness: 0.3, roughness: 0.15 }),
    orangeWall: wallOf(T.orangeWall),
    cladOrange: std({ map: T.cladOrange, metalness: 0.15, roughness: 0.6 }),
    sign: std({ map: T.sign, roughness: 0.6 }),
    gateSign: std({ map: T.gateSign, roughness: 0.6, side: THREE.DoubleSide }),
    canopyWhite: std({ color: 0xf2f3f1, roughness: 0.5 }), canopyBand: std({ color: 0x2b7a4b, roughness: 0.5 }),
    floorSlab: std({ map: T.concrete, color: 0xd9d6d0 }),
    labBench: std({ color: 0xdfe6ea, roughness: 0.4 }),
    hq: wallOf(T.hq), ops: wallOf(T.ops), beige: wallOf(T.beige), timber: std({ map: T.timber, roughness: 0.7 }),
    stoneDark: std({ map: T.stone, color: 0x7d7a76, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), plasterBeige: std({ color: 0xd9c8ad, roughness: 0.9 }),
    bedSoil: std({ color: 0x5b4330, roughness: 1 }), straw: std({ color: 0xc9b27a, roughness: 1 }), polytunnel: new THREE.MeshStandardMaterial({ color: 0xf2f4f2, transparent: true, opacity: 0.55, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false }),
    plant: std({ color: 0xffffff, roughness: 0.9 }),
    hqSign: new THREE.MeshStandardMaterial({ map: T.hqSign, transparent: true, roughness: 0.6 }),
    glassRail: new THREE.MeshStandardMaterial({ color: 0xbcd6e3, transparent: true, opacity: 0.35, metalness: 0.2, roughness: 0.1, depthWrite: false }),
    officeSign: new THREE.MeshStandardMaterial({ map: T.officeSign, transparent: true, roughness: 0.6 }),
    fin: std({ color: 0xb9bec4, metalness: 0.6, roughness: 0.35 }),
    darkMetal: std({ color: 0x4a5258, metalness: 0.3, roughness: 0.45 }),
    cushion: std({ color: 0x5a6f82, roughness: 0.9 }), bedding: std({ color: 0xe8e2d4, roughness: 0.9 }),
    paver: std({ color: 0xc7ab98, roughness: 0.95 }), kerb: std({ color: 0xa7a59f, roughness: 0.85 }),   // v37: footpath tuff tiles + kerb stones
    tile: std({ color: 0xcfc8bc, roughness: 0.7 }), partition: std({ color: 0xf1eee8, roughness: 0.85 }),
    brickFace: std({ map: T.brick, color: 0xd28a6a }),
    decal: std({ map: T.decal, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, roughness: 1 }),
  });
  // status palette (for "colour by status")
  M.status = {
    existing: std({ color: 0x8ea3b5 }),
    new: std({ color: 0xe58a3a }),
    relocated: std({ color: 0xc9a227 }),
    free: std({ color: 0x5bbf86 }),
    review: std({ color: 0xa392d6 }),
    infra: std({ color: 0x9d998f }),
  };
}

// ---------- geometry ----------
// Box whose UVs are in feet on every face (so tiled textures keep real scale).
export function worldBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]);
  }
  return g;
}
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };

// whole windows on each side of a facade box: the picture is stretched a little to a round number of them (floors given = that many rows)
function fitWindows(g, w, h, d, { w: tw, h: th }, floors) {
  const uv = g.attributes.uv, n = floors || Math.round(h / th), kv = n ? n * th / h : 1;
  [d, d, 0, 0, w, w].forEach((L, f) => { if (!L) return; const m = Math.round(L / tw), ku = m ? Math.min(m * tw / L, 1.95 / kv) : 1; for (let k = f * 4; k < f * 4 + 4; k++) uv.setXY(k, m ? (uv.getX(k) - L / 2) * ku + m * tw / 2 : uv.getX(k), uv.getY(k) * kv); });
  return g;
}
// axis-aligned box from a plan rectangle
export function box(parent, x1, y1, x2, y2, h, mat, z0 = 0, cast = true, floors = 0) {
  const g = worldBox(x2 - x1, h, y2 - y1); if (mat.userData && mat.userData.tile) fitWindows(g, x2 - x1, h, y2 - y1, mat.userData.tile, floors);
  const o = mesh(g, mat, cast);
  o.position.set((x1 + x2) / 2, z0 + h / 2, -(y1 + y2) / 2);
  parent.add(o); return o;
}
export const boxR = (parent, r, h, mat, z0 = 0, cast = true) => box(parent, r.x1, r.y1, r.x2, r.y2, h, mat, z0, cast);

// polygon slab (plan points), extruded up by h from z0
export function slab(parent, pts, h, mat, z0 = 0, holes = [], cast = false) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  holes.forEach(hp => s.holes.push(new THREE.Path(hp.map(([x, y]) => new THREE.Vector2(x, y)))));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const o = mesh(g, mat, cast); o.position.y = z0; parent.add(o); return o;
}
// rounded rectangle outline (plan coords, counter-clockwise), R = corner radius, n = segments per corner
export function roundRectPts(r, R, n = 8) {
  const pts = [], c = [[r.x2 - R, r.y1 + R, -Math.PI / 2], [r.x2 - R, r.y2 - R, 0], [r.x1 + R, r.y2 - R, Math.PI / 2], [r.x1 + R, r.y1 + R, Math.PI]];
  c.forEach(([cx, cy, a0]) => { for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * i / n; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } });
  return pts;
}
export const rectPts = (r) => [[r.x1, r.y1], [r.x2, r.y1], [r.x2, r.y2], [r.x1, r.y2]];
export const slabR = (parent, r, h, mat, z0 = 0) => slab(parent, rectPts(r), h, mat, z0);

// a box placed along a plan segment (walls, kerbs, fences)
export function segBox(parent, a, b, thick, h, mat, z0 = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  const o = mesh(worldBox(L, h, thick), mat);
  o.position.set((a[0] + b[0]) / 2, z0 + h / 2, -(a[1] + b[1]) / 2);
  o.rotation.y = Math.atan2(dy, dx);
  parent.add(o); return o;
}

// cylinder (vertical) at plan point
export function cyl(parent, x, y, r, h, mat, z0 = 0, seg = 24, rTop = r) {
  const g = new THREE.CylinderGeometry(rTop, r, h, seg), uv = g.attributes.uv, side = (seg + 1) * 2, R = Math.max(r, rTop);   // UVs in feet, as on worldBox
  for (let i = 0; i < uv.count; i++) i < side ? uv.setXY(i, uv.getX(i) * 2 * Math.PI * R, uv.getY(i) * Math.hypot(h, r - rTop)) : uv.setXY(i, uv.getX(i) * 2 * R, uv.getY(i) * 2 * R);
  const o = mesh(g, mat);
  o.position.set(x, z0 + h / 2, -y); parent.add(o); return o;
}

// round basin: a rim round open water, which stands clear of the stone (flat on top of it the two flicker from far away). h = top of the rim over z0
export function basin(parent, x, y, r, h, mat, water, z0 = 0, seg = 32, wall = 0.6) {
  const i = r - wall, g = new THREE.LatheGeometry([[r, 0], [r, h], [r, h], [i, h], [i, h], [i, h - 1.2]].map(p => new THREE.Vector2(...p)), seg), uv = g.attributes.uv, at = [0, h, h, h + wall, h + wall, h + wall + 1.2];
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2 * Math.PI * r, at[k % 6]);          // in feet, as on cyl()
  const o = mesh(g, mat); o.position.set(x, z0, -y); parent.add(o);
  const w = new THREE.Mesh(new THREE.CircleGeometry(i, seg), water); w.rotation.x = -Math.PI / 2; w.position.set(x, z0 + h - 0.35, -y); w.receiveShadow = true; parent.add(w);
}
// the same as a rectangle
export function trough(parent, x1, y1, x2, y2, h, mat, water, z0 = 0, wall = 0.4) {
  [[x1, y1, x2, y1 + wall], [x1, y2 - wall, x2, y2], [x1, y1 + wall, x1 + wall, y2 - wall], [x2 - wall, y1 + wall, x2, y2 - wall]].forEach(q => box(parent, ...q, h, mat, z0)); box(parent, x1 + wall, y1 + wall, x2 - wall, y2 - wall, 0.1, water, z0 + h - 0.35, false);
}

// Pre-engineered gable shed. r = plan rect; ridge runs along the long side unless o.axis given. o.pipes: false = no downpipes
export function gableShed(parent, r, o = {}) {
  const g = new THREE.Group();
  const W0 = r.x2 - r.x1, D0 = r.y2 - r.y1;
  const axis = o.axis || (D0 >= W0 ? 'y' : 'x');
  const W = axis === 'y' ? W0 : D0, L = axis === 'y' ? D0 : W0;   // across, along
  const eave = o.eave ?? 24, rise = o.rise ?? W * 0.1, plinth = o.plinth ?? 7, oh = o.overhang ?? 2;
  const wallMat = o.wall || M.cladWhite, roofMat = o.roof || M.roofWhite, trim = o.trim || M.trimRed;
  // plinth + cladding
  // hollow brick plinth (four walls) so the floor and machinery inside stay visible in cut-away
  const pm = o.plinthMat || M.brick, t = 0.9, keep = [];
  [[0, (L + 0.6) / 2 - t / 2, W + 0.6, t], [0, -(L + 0.6) / 2 + t / 2, W + 0.6, t], [(W + 0.6) / 2 - t / 2, 0, t, L + 0.6], [-(W + 0.6) / 2 + t / 2, 0, t, L + 0.6]].forEach(([px, pz, sx, sz]) => {
    const pw = mesh(worldBox(sx, plinth, sz), pm); pw.position.set(px, plinth / 2, pz); g.add(pw); keep.push(pw);
  });
  const wg = worldBox(W, eave - plinth, L); if (wallMat.userData.tile) fitWindows(wg, W, eave - plinth, L, wallMat.userData.tile);
  wg.setIndex([...wg.index.array].filter((_, i) => i < 12 || i > 23)); wg.clearGroups();                // four walls only: no lid, and no floor hanging at plinth height
  const w = mesh(wg, wallMat); w.position.y = plinth + (eave - plinth) / 2; g.add(w);
  // gable triangles
  const tri = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise)]);
  const tg = new THREE.ShapeGeometry(tri);
  // roof parts (gable triangles, sheets, gutters, fascia, ridge, rafters) live in their own sub-group so an option can swap the roof
  const rg = new THREE.Group(); g.add(rg); g.userData.roof = rg;
  [1, -1].forEach(s => { const t = mesh(tg, wallMat); t.position.set(0, eave, s * L / 2); if (s < 0) t.rotation.y = Math.PI; rg.add(t); });
  // louvre bands on long walls
  if (o.louvre !== false) [1, -1].forEach(s => {
    const lv = mesh(worldBox(0.3, 2.5, L * 0.92), M.louvre); lv.position.set(s * (W / 2 + 0.15), eave - 3, 0); g.add(lv);
  });
  // roof panels
  const a = Math.atan2(rise, W / 2), run = W / 2 + oh, sw = run / Math.cos(a) + 0.3;
  [1, -1].forEach(s => {
    const rp = mesh(worldBox(sw, 0.35, L + 2 * oh), roofMat);
    rp.position.set(s * run / 2, eave + rise - run * Math.tan(a) / 2 + 0.35, 0);
    rp.rotation.z = -s * a; rg.add(rp);
    // eave gutter
    const gy = eave + rise - run * Math.tan(a) + 0.1, gt = mesh(worldBox(0.6, 0.8, L + 2 * oh), trim); gt.position.set(s * run, gy, 0); rg.add(gt);
    // downpipes from the gutter to the ground, about every 30 ft; one that would run through a door or a canopy is left out
    const np = Math.max(2, Math.round(L / 30) + 1);
    if (o.pipes !== false) for (let i = 0; i < np; i++) {
      const wx = W / 2 + 0.62, dx = run - wx, top = gy - 1.6 - dx * 0.4, neck = worldBox(0.36, Math.hypot(dx, gy - top), 0.36), pipe = worldBox(0.4, top, 0.4), shoe = worldBox(0.7, 0.4, 0.4);
      neck.rotateZ(-Math.atan2(dx, gy - top)); neck.translate(wx + dx / 2, (gy + top) / 2, 0); pipe.translate(wx, top / 2, 0); shoe.translate(wx + 0.25, 0.4, 0);
      const dp = mesh(mergeGeometries([neck, pipe, shoe]), trim); if (s < 0) dp.rotation.y = Math.PI; dp.position.z = (L / 2 - 1.2) * (2 * i / (np - 1) - 1);
      dp.userData.trim = new THREE.Box3(new THREE.Vector3(wx - 0.12, 0.8, -0.2), new THREE.Vector3(wx + 0.2, top, 0.2)); rg.add(dp);
    }
    // ridge cap: a folded sheet over each side
    const rs = mesh(worldBox(1.7, 0.12, L + 2 * oh + 0.3), trim); rs.position.set(s * 0.8 * Math.cos(a), eave + rise - 0.8 * Math.sin(a) + 0.62, 0); rs.rotation.z = -s * a; rg.add(rs);
    // drip strip between the brick plinth and the sheets
    if (plinth > 2) { const ds = mesh(worldBox(0.4, 0.3, L + 0.8), trim); ds.position.set(s * (W / 2 + 0.2), plinth + 0.1, 0); g.add(ds); const de = mesh(worldBox(W + 0.8, 0.3, 0.4), trim); de.position.set(0, plinth + 0.1, s * (L / 2 + 0.2)); g.add(de); }
    // gable fascia (both ends)
    [1, -1].forEach(e => { const f = mesh(worldBox(sw, 0.9, 0.35), trim); f.position.set(s * run / 2, eave + rise - run * Math.tan(a) / 2 + 0.2, e * (L / 2 + oh)); f.rotation.z = -s * a; rg.add(f); });
  });
  const rc = mesh(worldBox(0.4, 0.3, L + 2 * oh + 0.4), trim); rc.position.y = eave + rise + 0.75; rg.add(rc);
  // corner trims
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const c = mesh(worldBox(0.5, eave - plinth, 0.5), trim); c.position.set(sx * W / 2, plinth + (eave - plinth) / 2, sz * L / 2); g.add(c); });
  if (o.cut) { g.children.forEach(c => { if (!keep.includes(c) && c !== rg) c.userData.cut = true; }); rg.children.forEach(c => { c.userData.cut = true; }); }
  // portal frames (stay visible in cut-away)
  if (o.frames) {
    const n = Math.max(2, Math.round(L / o.frames));
    for (let i = 0; i <= n; i++) {
      const zl = -L / 2 + 0.8 + (L - 1.6) * i / n;
      [1, -1].forEach(s => {
        const cx = s * (W / 2 - 0.7);
        const col = mesh(worldBox(0.9, eave, 1.3), M.steelDark); col.position.set(cx, eave / 2, zl); g.add(col);
        strut(rg, [cx, -zl, eave - 0.6], [0, -zl, eave + rise - 0.9], 1.1, M.steelDark);
      });
    }
    strut(rg, [0, L / 2 - 0.1, eave + rise - 0.9], [0, 0.1 - L / 2, eave + rise - 0.9], 0.5, M.steelDark);
    [1, -1].forEach(s => strut(g, [s * (W / 2 - 0.7), L / 2 - 0.1, eave - 0.5], [s * (W / 2 - 0.7), 0.1 - L / 2, eave - 0.5], 0.5, M.steelDark));
  }
  g.position.set((r.x1 + r.x2) / 2, 0, -(r.y1 + r.y2) / 2);
  if (axis === 'x') g.rotation.y = Math.PI / 2;
  parent.add(g);
  g.userData.dims = { eave, rise, plinth };
  return g;
}

// roller shutter + canopy on a wall. face: 'E','W','N','S'; (x,y) is the point on the wall line.
export function shutter(parent, x, y, face, w = 14, h = 16, canopy = true, cut = false) {
  const g = new THREE.Group();
  const add = (sx, sy, sz, m, px, py, pz) => { const o = mesh(worldBox(sx, sy, sz), m); o.position.set(px, py, pz); g.add(o); return o; };
  add(w, h, 0.4, M.roller, 0, h / 2, 0.25);                                                 // slats, guide rails, bottom bar, box for the roll
  [1, -1].forEach(s => add(0.6, h, 0.7, M.steelDark, s * (w / 2 + 0.3), h / 2, 0.35)); add(w, 0.45, 0.6, M.steelDark, 0, 0.35, 0.3);
  add(w + 1.2, 1.3, 1.1, M.steelDark, 0, h + 0.65, 0.55);
  if (canopy) {
    const m = canopy.isMaterial ? canopy : M.trimRed; add(w + 4, 0.2, 5, m, 0, h + 2.4, 2.6).rotation.x = 0.12; add(w + 4, 0.7, 0.15, m, 0, h + 1.95, 5.05); [1, -1].forEach(s => add(0.12, 0.45, 4.9, m, s * (w / 2 + 1.94), h + 2.2, 2.6).rotation.x = 0.12);   // sheet with a turned-down edge
    [1, -1].forEach(s => { strut(g, [s * (w / 2 + 1.2), 0.3, h - 0.6], [s * (w / 2 + 1.2), -4.4, h + 1.9], 0.22, M.steelDark); strut(g, [s * (w / 2 + 1.2), 0, h + 2.45], [s * (w / 2 + 1.2), -4.8, h + 1.95], 0.22, M.steelDark); });   // brackets
  }
  g.position.copy(P(x, y, 0));
  g.rotation.y = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 }[face];
  if (cut) g.children.forEach(c => { c.userData.cut = true; });
  parent.add(g); return g;
}

// one-way arrow painted on the road, 13 ft long and slim like the real ones (wide ones look like scraps of paper from the overview). heading 0 = north, PI / 2 = west; z = top of the paving
let _arrow = null;
export function roadArrow(parent, x, y, heading = 0, z = 0.3) {
  _arrow ??= new THREE.ShapeGeometry(new THREE.Shape([[-.45, -6.5], [.45, -6.5], [.45, 1.2], [1.7, 1.2], [0, 6.5], [-1.7, 1.2], [-.45, 1.2]].map(([a, b]) => new THREE.Vector2(a, b)))).rotateX(-Math.PI / 2);
  const o = mesh(_arrow, M.roadPaint, false); o.position.copy(P(x, y, z)); o.rotation.y = heading; parent.add(o); return o;
}
// dark charcoal sheet for the parking sheds: the roof picture (surfaces.js), darker. Ask for it in an area's build(), after the pictures are on
let _dark = null;
export const darkSheet = () => _dark ??= Object.assign(M.roof.clone(), { color: M.roof.color.clone().multiplyScalar(0.17), onBeforeCompile: M.roof.onBeforeCompile, customProgramCacheKey: M.roof.customProgramCacheKey });
// a flag flying east from its pole at (x, y), z = its lower edge. stripes: [[from, to, material] …] along its length in ft
export function flag(parent, x, y, z, h, stripes) {
  const L = stripes[stripes.length - 1][1];
  for (const [a, b, mat] of stripes) {
    const n = Math.max(2, Math.round((b - a) * 2)), g = new THREE.BoxGeometry(b - a, h, 0.07, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + (a + b) / 2, k = u / L; p.setXYZ(i, u, p.getY(i) - 0.35 * k * k, p.getZ(i) + 0.42 * k * Math.sin(u * 1.9 + x)); }
    g.computeVertexNormals(); const o = mesh(g, mat); o.position.copy(P(x + 0.15, y, z + h / 2)); parent.add(o);
  }
}

// the four walls of a plan rectangle: which way each looks (three.js x, z)
const OUT = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
// a strip along one wall of plan rect r, from a to b (feet along the wall), sticking out by `out`. It gives way: mergeByMaterial() leaves it out where
// something else already stands (a sign, a door, a canopy, a neighbour's wall)
function strip(parent, r, side, a, b, z, h, out, mat, cut, gives = true) {
  const [ox, oz] = OUT[side], q = ox ? [ox > 0 ? r.x2 : r.x1 - out, r.y1 + a, ox > 0 ? r.x2 + out : r.x1, r.y1 + b] : [r.x1 + a, oz > 0 ? r.y1 - out : r.y2, r.x1 + b, oz > 0 ? r.y1 : r.y2 + out];
  const o = box(parent, ...q, h, mat, z); if (cut) o.userData.cut = true;
  if (gives) { const t = new THREE.Box3().setFromObject(o).translate(o.position.clone().negate()).expandByScalar(-0.04), k = Math.min(0.3, out * 0.7); if (ox > 0) t.min.x += k; if (ox < 0) t.max.x -= k; if (oz > 0) t.min.z += k; if (oz < 0) t.max.z -= k; o.userData.trim = t; }
  return o;
}
// Sunshade ledge above and sill below every window of a facade wall, where box() draws the windows.
//   sunshade(g, r, 'SW', M.beige, z0, floors, floorH, { cut: true, mat: M.slab, out: 1.5 })
//   r = plan rect of the outside of the walls, sides = the walls that get them, wallMat = the facade material on them, z0 = foot of the wall. A wall without windows gets none
export function sunshade(parent, r, sides, wallMat, z0, floors, floorH, o = {}) {
  const w = wallMat.userData.tile; if (!w || !w.winW) return;
  const out = o.out ?? 1.5, mat = o.mat || M.slab;
  for (const s of sides) {
    const L = OUT[s][0] ? r.y2 - r.y1 : r.x2 - r.x1, n = Math.round(L / w.w), step = L / n, ky = floorH / w.h, ww = w.winW * step / w.w, lw = step - ww < 2 ? step : ww + 1;   // close windows share one long ledge
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * step, z = z0 + f * floorH;
      strip(parent, r, s, c - lw / 2, c + lw / 2, z + (w.sill + w.winH) * ky + 0.35, 0.35, out, mat, o.cut);
      strip(parent, r, s, c - Math.min(step, ww + 0.8) / 2, c + Math.min(step, ww + 0.8) / 2, z + w.sill * ky - 0.3, 0.28, 0.4, mat, o.cut);
    }
  }
}
// what makes a box a building: ledges and sills, a coping on the parapet, a plinth. o.shade: false or a list of sides ('SE'); o.skip: walls that are not there
function dress(g, r, floors, fh, wallOn, o, par, pm, cut) {
  const H = floors * fh, mat = pm === M.plaster || pm === M.plasterBeige ? M.slab : pm, there = [...'SNWE'].filter(k => !(o.skip || '').includes(k));
  for (const k of there) {
    const m = wallOn(k), L = OUT[k][0] ? r.y2 - r.y1 : r.x2 - r.x1, w = m.userData.tile;
    if (o.shade !== false && (o.shade || 'SNWE').includes(k)) sunshade(g, r, k, m, 0, floors, fh, { cut, mat });
    if (par >= 1) { const e = OUT[k][0] ? 0.7 : -0.2, q = strip(g, r, k, e, L - e, H + par, 0.25, 0.9, mat, cut, false); q.position.x -= OUT[k][0] * 0.7; q.position.z -= OUT[k][1] * 0.7; }   // 0.7 over the wall, 0.2 out
    if ((w || m === M.plaster || m === M.plasterBeige) && m !== M.orangeWall) strip(g, r, k, -0.1, L + 0.1, 0, Math.min(1.5, w && w.sill ? w.sill * fh / w.h - 0.4 : 1.5), 0.12, mat, cut, false);
  }
}
// flat-roof block: floors × floorH, facade material on walls, slab roof, parapet (o: roof, parapet, parapetMat, bands, shade)
export function block(parent, r, floors, floorH, wallMat, o = {}) {
  const g = new THREE.Group();
  const H = floors * floorH, roof = o.roof || M.slab, part = (m, keep) => { const b = box(g, r.x1, r.y1, r.x2, r.y2, H, m, 0, true, floors), i = [...b.geometry.index.array]; b.geometry.setIndex(i.filter((_, k) => keep(k / 6 | 0))); };
  part(wallMat, f => f < 2 || f > 3); part(roof, f => f === 2);                                       // two plain meshes, so both merge with the area
  const par = o.parapet ?? 3, pm = o.parapetMat || M.plaster, t = 0.7;
  if (par > 0) {
    box(g, r.x1, r.y1, r.x2, r.y1 + t, par, pm, H); box(g, r.x1, r.y2 - t, r.x2, r.y2, par, pm, H);
    box(g, r.x1, r.y1, r.x1 + t, r.y2, par, pm, H); box(g, r.x2 - t, r.y1, r.x2, r.y2, par, pm, H);
  }
  if (o.bands) for (let f = 1; f < floors; f++) {
    const e = 0.5; box(g, r.x1 - e, r.y1 - e, r.x2 + e, r.y2 + e, 0.8, o.bands, f * floorH - 0.4);
  }
  dress(g, r, floors, floorH, () => wallMat, o, par, pm, false);
  parent.add(g); g.userData.H = H; return g;
}

// multi-storey RC block built floor by floor so cut-away shows each floor:
// slabs + perimeter columns stay, facade walls / bands / parapet / roof / ledges are cut. o as for block(), + sides, skip, colSpacing
export function floorsBlock(parent, r, floors, fh, wallMat, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  const H = floors * fh, t = 0.8, cut = (m) => { m.userData.cut = true; return m; };
  for (let f = 0; f < floors; f++) { const s = box(g, r.x1 + t, r.y1 + t, r.x2 - t, r.y2 - t, 0.8, M.floorSlab, f * fh, false); if (f > 0) s.userData.upper = true; }
  cut(box(g, r.x1 + .05, r.y1 + .05, r.x2 - .05, r.y2 - .05, 0.9, o.roof || M.slab, H - 0.9));
  const sp = o.colSpacing || 16;
  const colsAlong = (a, b) => { const n = Math.max(1, Math.round((b - a) / sp)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
  const col = (x, y) => { for (let f = 0; f < floors; f++) { const c = box(g, x - .55, y - .55, x + .55, y + .55, fh, M.plaster, f * fh); if (f > 0) c.userData.upper = true; } };   // just inside the wall's face, or the two flicker
  colsAlong(r.x1 + 0.6, r.x2 - 0.6).forEach(x => [r.y1 + 0.6, r.y2 - 0.6].forEach(y => col(x, y)));
  colsAlong(r.y1 + 0.6, r.y2 - 0.6).forEach(y => [r.x1 + 0.6, r.x2 - 0.6].forEach(x => col(x, y)));
  const wallOn = (k) => (o.sides && o.sides[k]) || wallMat;
  const sides = { S: [r.x1, r.y1, r.x2, r.y1 + t], N: [r.x1, r.y2 - t, r.x2, r.y2], W: [r.x1, r.y1, r.x1 + t, r.y2], E: [r.x2 - t, r.y1, r.x2, r.y2] };
  Object.entries(sides).forEach(([k, [a, b, c, d]]) => { if (o.skip && o.skip.includes(k)) return; cut(box(g, a, b, c, d, H, wallOn(k), 0, true, floors)); });
  const par = o.parapet ?? 3, pm = o.parapetMat || M.plaster;
  if (par > 0) Object.entries(sides).forEach(([k, [a, b, c, d]]) => { if (o.skip && o.skip.includes(k)) return; cut(box(g, a, b, c, d, par, pm, H)); });
  if (o.bands) for (let f = 1; f < floors; f++) cut(box(g, r.x1 - .5, r.y1 - .5, r.x2 + .5, r.y2 + .5, 0.8, o.bands, f * fh - 0.4));
  dress(g, r, floors, fh, wallOn, o, par, pm, true);
  g.userData.H = H; return g;
}

// ghost (under review) massing with edges
export function ghost(parent, r, h, z0 = 0) {
  const o = box(parent, r.x1, r.y1, r.x2, r.y2, h, M.ghost, z0, false);
  o.renderOrder = 2;
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), M.ghostEdge); o.add(e);
  return o;
}

// hatched "kept free" overlay
export function freeZone(parent, r, text) {
  const pts = Array.isArray(r) ? r : rectPts(r);
  const o = slab(parent, pts, 0.05, M.hatch, 0.6);
  o.renderOrder = 3;
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => P(x, y, 0.75))), M.freeEdge);
  parent.add(line);
  FREE.push(o, line);
  if (text) {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const l = label(parent, text, cx, cy, 2, 'free', 2); FREE.push(l);
  }
  return o;
}

// ---------- labels & tagging ----------
export function label(parent, html, x, y, h = 0, cls = '', tier = 1) {
  const el = document.createElement('div');
  el.className = 'lbl ' + cls; el.innerHTML = html;
  const o = new CSS2DObject(el); o.position.copy(P(x, y, h));
  o.userData.tier = tier; parent.add(o); LABELS.push(o); return o;
}

// info: {name, status, size, area, notes, round}
export function tag(group, r, info) {
  if (r) {
    const w = +(r.x2 - r.x1).toFixed(1), d = +(r.y2 - r.y1).toFixed(1);
    info.size ??= `${w} × ${d} ft`;
    info.area ??= Math.round(w * d).toLocaleString() + ' sq ft';
  }
  group.userData.info = info; PICK.push(group); return group;
}

// ---------- props: catalogue models ----------
// place() leaves an empty marker (plan feet) where a catalogue model stands; js/props.js draws it. How to use it: top of js/props.js.
export function place(parent, model, x, y, z = 0, o = {}) {
  const p = new THREE.Object3D();                                                         // not a Group: mergeByMaterial removes empty groups
  p.position.set(x, z, -y); p.rotation.y = o.heading || 0;
  Array.isArray(o.scale) ? p.scale.set(...o.scale) : p.scale.setScalar(o.scale || 1);
  p.userData.place = { model, variant: o.variant, seed: o.seed || 1, height: o.height, near: o.near, tint: o.tint, route: o.route, walk: o.walk, idle: o.idle, work: o.work };
  parent.add(p); PLACED.push(p); return p;
}
// arm of a boom barrier along x at y, from its post at x0 to x1, n stripes, shown down. It is kept apart so that js/work.js can lift it for a vehicle.
// north: along y instead, from y = x0 to x1 at x = y
export function boom(parent, x0, x1, y, n, north = false) {
  const a = new THREE.Group(), s = (x1 - x0) / n, mid = (x0 + x1) / 2; a.name = 'boom'; a.position.copy(P(x0, y, 3.8)); a.userData.boom = { x: north ? y : mid, y: north ? mid : y, way: Math.sign(s), north, half: Math.abs(x1 - x0) / 2 };
  if (north) { const t = new THREE.Group(); t.rotation.y = Math.PI / 2; t.position.copy(P(y, 0)); a.position.set(x0, 3.8, 0); parent.add(t); parent = t; }
  for (let i = 0; i < n; i++) box(a, Math.min(i * s, i * s + s), -.25, Math.max(i * s, i * s + s), .25, 0.4, i % 2 ? M.whitePaint : M.trimRed, -.2);
  mergeByMaterial(a, true); a.children.forEach(o => { o.userData.keep = true; o.castShadow = false; }); parent.add(a); return a;   // no shadow: those of still things are only drawn now and then, it would stay when the arm goes up
}
// flat stain on the ground: kind 'tracks' | 'oil' | 'dust' | 'paddy'; w × d ft, z = top of the ground there. Tracks run along d (north at heading 0)
const DECALS = ['tracks', 'oil', 'dust', 'paddy'];
export function decal(parent, x, y, w, d, kind = 'dust', heading = 0, z = 0.3) {
  const i = DECALS.indexOf(kind); if (i < 0) throw new Error('decal: unknown kind ' + kind);
  const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv; g.rotateX(-Math.PI / 2);
  for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + i % 2) / 2, (uv.getY(k) + 1 - (i >> 1)) / 2);
  const o = mesh(g, M.decal, false); o.renderOrder = -1; o.position.set(x, z + 0.04, -y); o.rotation.y = heading; parent.add(o); return o;
}
// a fixed 0…1 per spot, so a prop keeps its look when others are added before it
const spot = (x, y, k = 0) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const one = (list, v) => list[Math.floor(v * list.length)];

const PAVED = 0.3;                                                                        // ft: the top of nearly all the paving. Vehicles stand on it unless the caller gives o.z
// The builders below keep their old arguments; the optional last one, o, goes to place() (variant, seed, heading, z, near, route, walk …).
export function truck(parent, x, y, heading = 0, load = false, o = {}) {
  if (MISSING.has('truck')) return _old_truck(parent, x, y, heading, load);
  return place(parent, 'truck', x, y, o.z ?? PAVED, { heading, variant: load ? 'tarpaulin' : 'empty', seed: 1 + Math.floor(spot(x, y) * 3), ...o });
}
const CAR_PAINT = [0xdedcd5, 0xa9aeb1, 0x5c6167, 0x1b1c1e, 0x7c1219, 0x1f4a8a];             // the car model's seeds 1–6
export function car(parent, x, y, heading = 0, color = 0xdedede, o = {}) {
  if (MISSING.has('car')) return _old_car(parent, x, y, heading, color);
  // nearest paint: the mix of the colour counts as much as how light it is, so a dark navy goes to the blue and not to the black
  const rgb = (c) => [c >> 16 & 255, c >> 8 & 255, c & 255], off = (c) => { const a = rgb(c), b = rgb(color), A = Math.max(...a, 1), B = Math.max(...b, 1); return a.reduce((s, v, i) => s + (v / A - b[i] / B) ** 2, ((A - B) / 255) ** 2); };
  const seed = 1 + CAR_PAINT.reduce((b, c, i) => off(c) < off(CAR_PAINT[b]) ? i : b, 0);
  return place(parent, 'car', x, y, o.z ?? PAVED, { heading, variant: seed % 2 ? 'sedan' : 'hatchback', seed, tint: seed === 4 ? 0xb0c2ec : undefined, ...o });   // a pickup is 17 ft long: ask for it with o.variant. The tint takes the brown of the road dust off the black
}
// simple person: raking → worker, kurta2 → worker, otherwise a man in a pose of his own. o.model 'woman' | 'guard' for the others
export function person(parent, x, y, z = 0, cloth = M.kurta, rake = false, o = {}) {
  const model = o.model || (rake || cloth === M.kurta2 ? 'worker' : 'man');
  if (MISSING.has(model)) return _old_person(parent, x, y, z, cloth, rake);
  const variant = o.model ? undefined : rake ? 'raking' : model === 'worker' ? 'standing' : one(['standing', 'talking', 'standing', 'walking'], spot(x, y));
  return place(parent, model, x, y, z, { heading: rake ? -1.25 : spot(x, y, 1) * Math.PI * 2, variant, seed: 1 + Math.floor(spot(x, y, 2) * 3), ...o });
}
// tractor with trolley; (x, y) is the rear axle of the tractor as before, the model's centre is further back. The catalogue has no tipping trolley: tipTrolley() makes it from blocks
export function tractor(parent, x, y, heading = 0, trolley = true, tip = 0, o = {}) {
  if (MISSING.has('tractor')) return _old_tractor(parent, x, y, heading, trolley, tip);
  tip = trolley ? tip : 0; if (tip) tipTrolley(parent, x, y, o.z ?? PAVED, heading, tip);
  const b = tip ? -4 : trolley ? 5.77 : -2;                                              // tipping: a little forward, so the raised trolley ends where the old one did
  return place(parent, 'tractor', x + Math.sin(heading) * b, y - Math.cos(heading) * b, o.z ?? PAVED, { heading, variant: trolley && !tip ? 'with paddy trolley' : 'tractor only', seed: tip ? 1 : 1 + Math.floor(spot(x, y) * 2), ...o });
}
// the catalogue trolley (size, colours, place behind the tractor) with its bed raised and the tail board open
function tipTrolley(parent, x, y, z, heading, tip) {
  const g = new THREE.Group(), bed = new THREE.Group(); g.position.copy(P(x, y, z)); g.rotation.y = heading; bed.position.set(0, 3.4, 15); bed.rotation.x = tip; g.add(bed); parent.add(g);
  const add = (to, w, h, d, m, px, py, pz) => { const o = mesh(worldBox(w, h, d), m); o.position.set(px, py, pz); to.add(o); };
  [-1, 1].forEach(s => {
    add(g, 0.26, 0.45, 11.8, M.tractorRed, s * 1.5, 3.1, 9.7); strut(g, [s * 1.5, -4.1, 3], [0, -1.2, 1.62], 0.24, M.tractorRed);                         // frame, drawbar
    const w = mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.86, 20), M.tyre), hub = mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.9, 16), M.yellow); [w, hub].forEach(o => { o.rotation.z = Math.PI / 2; o.position.set(s * 2.72, 1.55, 10.55); g.add(o); });
    add(bed, 0.12, 2.1, 12, M.trolley, s * 3.42, 1.1, -5.4); [0, 2.15].forEach(h => add(bed, 0.26, 0.16, 12.1, h ? M.yellow : M.tractorRed, s * 3.44, h, -5.4));
    for (let i = 0; i <= 8; i++) add(bed, 0.17, 2.1, 0.17, M.yellow, s * 3.51, 1.1, 0.5 - i * 1.475);
  });
  add(g, 5.2, 0.26, 0.26, M.steelDark, 0, 1.55, 10.55); strut(g, [0, -5.6, 2.9], [0, -15 + 8 * Math.cos(tip), 3.4 + 8 * Math.sin(tip)], 0.35, M.steelDark, true);   // axle, tipping ram
  add(bed, 6.84, 0.16, 12, M.steelDark, 0, 0, -5.4); add(bed, 6.84, 2.1, 0.12, M.trolley, 0, 1.1, -11.4); add(bed, 7, 0.16, 0.26, M.yellow, 0, 2.15, -11.4);
  add(bed, 6.6, 1.3, 7.5, M.paddy, 0, 0.7, -3.2);                                       // what is left of the load has slid to the back
}
export function waterTank(parent, x, y, roofH, color = 0x1e1f22, o = {}) {
  if (MISSING.has('watertank')) return _old_waterTank(parent, x, y, roofH, color);
  return place(parent, 'watertank', x, y, roofH, { variant: color === 0x1e1f22 ? 'black' : 'white', ...o });
}
export function acUnit(parent, x, y, roofH, o = {}) {
  if (MISSING.has('acunit')) return _old_acUnit(parent, x, y, roofH);
  return place(parent, 'acunit', x, y, roofH, o);
}
// trees: list of [x, y, scale, kind] kind 0 = round (shisham / neem), 1 = tall (eucalyptus). As tall as the old shapes were
export function trees(parent, list, seed = 9) {
  const gone = ([, , , kind]) => MISSING.has(kind === 1 ? 'eucalyptus' : 'shisham'), old = list.filter(gone); if (old.length) _old_trees(parent, old, seed);   // only the kind that did not load
  const r = rng(seed), c = new THREE.Color();
  list.forEach(([x, y, size = 1, kind = 0]) => {
    if (gone([x, y, size, kind])) { r(); r(); r(); r(); if (kind !== 1) r(); return; }     // same draws, so nothing else moves
    const sc = size * (0.8 + r() * 0.4), tall = kind === 1, jig = (k) => 0.92 + spot(x, y, k) * 0.16;
    c.setHSL(0.24 + r() * 0.06, 0.38 + r() * 0.15, 0.84 + r() * 0.12); if (!tall) r();         // the old draws in the old order, so nothing else moves; the colour only tints the leaves
    const w = jig(1) * (tall ? 1.2 : 1);
    place(parent, tall ? 'eucalyptus' : 'shisham', x, y, 0, { variant: tall ? 'tall' : size < 0.6 ? 'young' : 'mature', seed: 1 + Math.floor(spot(x, y) * 3), heading: spot(x, y, 2) * Math.PI * 2, height: (tall ? 29.3 : 23) * sc * jig(3), scale: [w, 1, w], tint: c.getHex() });
  });
}

// ---------- old block shapes (fallback when a model does not load; removed at the end) ----------
function _old_truck(parent, x, y, heading = 0, load = false) {
  const g = new THREE.Group();
  const add = (w, h, d, m, px, py, pz) => { const o = mesh(m === M.truckArt ? new THREE.BoxGeometry(w, h, d) : worldBox(w, h, d), m); o.position.set(px, py, pz); g.add(o); return o; };
  add(7.5, 1.2, 30, M.steelDark, 0, 2.6, 0);                // chassis
  add(7.8, 6.5, 7, M.cab, 0, 6.4, -11.5);                   // cab
  add(7.9, 1.6, 7.2, M.truckArt, 0, 10.2, -11.5);           // decorated crown
  add(8, 5.5, 21, M.truckArt, 0, 6.0, 3.5);                 // body
  if (load) add(7.6, 2.2, 20, M.tarp, 0, 9.8, 3.5);
  const wg = new THREE.CylinderGeometry(1.6, 1.6, 1.2, 14); wg.rotateZ(Math.PI / 2);
  [-11, 4, 9].forEach(z => [-3.6, 3.6].forEach(xx => { const t = mesh(wg, M.tyre); t.position.set(xx, 1.6, z); g.add(t); }));
  g.position.copy(P(x, y, 0)); g.rotation.y = heading; parent.add(g); return g;
}
function _old_car(parent, x, y, heading = 0, color = 0xdedede) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.35 });
  const b = mesh(worldBox(6, 2.4, 14.5), m); b.position.y = 2; g.add(b);
  const c = mesh(worldBox(5.4, 1.8, 7.5), M.glass); c.position.set(0, 4, 0.5); g.add(c);
  g.position.copy(P(x, y, 0)); g.rotation.y = heading; parent.add(g); return g;
}

// ---------- steelwork & plant helpers ----------
const _up = new THREE.Vector3(0, 1, 0);
// member between two points given as [x, y, h] (plan coords + height)
export function strut(parent, a, b, t, mat, round = false) {
  const A = P(...a), B = P(...b), L = A.distanceTo(B);
  const o = mesh(round ? new THREE.CylinderGeometry(t / 2, t / 2, L, 10) : worldBox(t, L, t), mat);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(_up, B.clone().sub(A).normalize());
  parent.add(o); return o;
}
// vertical see-through panel (railing, ladder) along a plan segment
export function panel(parent, a, b, z, h, mat) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = new THREE.PlaneGeometry(L, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * h);
  const o = new THREE.Mesh(g, mat); o.castShadow = true;
  o.position.set((a[0] + b[0]) / 2, z + h / 2, -(a[1] + b[1]) / 2);
  o.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]);
  parent.add(o); return o;
}
// railing on chosen edges of a rect: edges string from 'SENW'
export function railRect(parent, x1, y1, x2, y2, z, mat = M.railBlue, edges = 'SENW', h = 3.5) {
  if (edges.includes('S')) panel(parent, [x1, y1], [x2, y1], z, h, mat);
  if (edges.includes('N')) panel(parent, [x1, y2], [x2, y2], z, h, mat);
  if (edges.includes('W')) panel(parent, [x1, y1], [x1, y2], z, h, mat);
  if (edges.includes('E')) panel(parent, [x2, y1], [x2, y2], z, h, mat);
}
// horizontal grating platform with edge beams
export function platform(parent, x1, y1, x2, y2, z, beam = M.steelBlue, rail = 'SENW') {
  const g = new THREE.PlaneGeometry(x2 - x1, y2 - y1), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x2 - x1), uv.getY(i) * (y2 - y1));
  const o = new THREE.Mesh(g, M.grating); o.rotation.x = -Math.PI / 2; o.position.set((x1 + x2) / 2, z, -(y1 + y2) / 2); o.castShadow = true; o.receiveShadow = true; parent.add(o);
  box(parent, x1, y1, x2, y1 + 0.5, 0.8, beam, z - 0.8); box(parent, x1, y2 - 0.5, x2, y2, 0.8, beam, z - 0.8);
  box(parent, x1, y1, x1 + 0.5, y2, 0.8, beam, z - 0.8); box(parent, x2 - 0.5, y1, x2, y2, 0.8, beam, z - 0.8);
  if (rail) railRect(parent, x1, y1, x2, y2, z, M.railBlue, rail);
  return o;
}
// stair flight from a to b ([x, y, h] centre of bottom and top), width w
export function stairFlight(parent, a, b, w = 3, mat = M.steelBlue) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * w / 2, ny = dx / L * w / 2;
  [1, -1].forEach(s => {
    strut(parent, [a[0] + s * nx, a[1] + s * ny, a[2]], [b[0] + s * nx, b[1] + s * ny, b[2]], 0.45, mat);
    strut(parent, [a[0] + s * nx, a[1] + s * ny, a[2] + 3.2], [b[0] + s * nx, b[1] + s * ny, b[2] + 3.2], 0.15, mat);
    strut(parent, [a[0] + s * nx, a[1] + s * ny, a[2]], [a[0] + s * nx, a[1] + s * ny, a[2] + 3.2], 0.15, mat);
  });
  const n = Math.max(2, Math.round((b[2] - a[2]) / 0.7)), ang = Math.atan2(dy, dx);
  for (let i = 1; i < n; i++) {
    const t = i / n, tr = mesh(worldBox(0.9, 0.12, w), M.steelDark, false);
    tr.position.copy(P(a[0] + dx * t, a[1] + dy * t, a[2] + (b[2] - a[2]) * t)); tr.rotation.y = ang; parent.add(tr);
  }
}
// rectangular frustum (hopper): top wT×dT at z0+h, bottom wB×dB at z0
export function hopper(parent, x, y, z0, wT, dT, wB, dB, h, mat = M.cream) {
  const v = (sx, sy, top) => [x + sx * (top ? wT : wB) / 2, z0 + (top ? h : 0), -(y + sy * (top ? dT : dB) / 2)];
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], pos = [], uvs = [];
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = c[i], [bx, by] = c[(i + 1) % 4];
    const q = [v(ax, ay, false), v(bx, by, false), v(bx, by, true), v(ax, ay, true)];
    [0, 1, 2, 0, 2, 3].forEach(k => pos.push(...q[k]));
    [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(u => uvs.push(...u));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat); o.material.side = THREE.DoubleSide; o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
// vertical cylindrical vessel with conical bottom (stainless soak tank etc.)
export function coneTank(parent, x, y, zCone, r, hCyl, hCone, mat = M.stainless, dome = true) {
  cyl(parent, x, y, r, hCyl, mat, zCone + hCone, 28);
  const c = mesh(new THREE.CylinderGeometry(r, 0.7, hCone, 28), mat); c.position.copy(P(x, y, zCone + hCone / 2)); parent.add(c);
  cyl(parent, x, y, 0.5, 1.5, M.steelDark, zCone - 1.5, 10);
  if (dome) { const d = mesh(new THREE.SphereGeometry(r, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat); d.scale.y = 0.22; d.position.copy(P(x, y, zCone + hCone + hCyl)); parent.add(d); }
  cyl(parent, x, y, r + 0.12, 0.4, M.steelDark, zCone + hCone, 28);
}
// bucket elevator: casing from z0 to h, head box with grating platform + railing, flanges every 8 ft, side ladder
export function elevator(parent, x, y, h, o = {}) {
  const w = o.w ?? 2.2, d = o.d ?? 3.4, mat = o.mat || M.steelGreen;
  box(parent, x - 2, y - 2.5, x + 2, y + 2.5, 2.5, M.pedestal);
  box(parent, x - w / 2, y - d / 2, x + w / 2, y + d / 2, h - 2.5, mat, 2.5);
  for (let z = 10; z < h - 4; z += 8) box(parent, x - w / 2 - .2, y - d / 2 - .2, x + w / 2 + .2, y + d / 2 + .2, 0.35, mat, z);
  box(parent, x - 1.8, y - 2.4, x + 1.8, y + 2.4, 3.6, M.steelBlue, h);
  const pw = o.platform ?? 3.6;
  platform(parent, x - pw, y - pw, x + pw, y + pw, h - 0.2, M.steelBlue, 'SENW');
  panel(parent, [x + w / 2 + 0.6, y - 0.75], [x + w / 2 + 0.6, y + 0.75], 3, h - 3, M.ladder);
  return h + 3.6;
}
// simple person for scale (≈5.9 ft)
function _old_person(parent, x, y, z = 0, cloth = M.kurta, rake = false) {
  const b = mesh(new THREE.CapsuleGeometry(0.75, 3.4, 4, 10), cloth); b.position.copy(P(x, y, z + 0.75 + 1.7 + 0.4)); parent.add(b);
  const hd = mesh(new THREE.SphereGeometry(0.42, 12, 8), M.skin); hd.position.copy(P(x, y, z + 5.45)); parent.add(hd);
  if (rake) { strut(parent, [x + 0.6, y, z + 3.8], [x + 4.5, y + 1.5, z + 0.2], 0.12, M.wood); strut(parent, [x + 4.5, y + 0.2, z + 0.2], [x + 4.5, y + 2.8, z + 0.2], 0.25, M.wood); }
}
// tractor (Massey-240 style) with optional tipping trolley; heading as for truck()
function _old_tractor(parent, x, y, heading = 0, trolley = true, tip = 0) {
  const g = new THREE.Group();
  const add = (w, h, d, m, px, py, pz) => { const o = mesh(worldBox(w, h, d), m); o.position.set(px, py, pz); g.add(o); return o; };
  add(2.6, 2.2, 5.5, M.tractorRed, 0, 3.6, -3.5);                     // bonnet
  add(3.2, 1.2, 3, M.steelDark, 0, 3.2, -0.3);                        // gearbox / seat base
  add(1.6, 1.4, 1.2, M.tyre, 0, 4.6, 0.6);                            // seat
  add(5.4, 0.3, 2.6, M.tractorRed, 0, 5.2, 0.4);                      // mudguards
  cylAt(g, 0.18, 2.2, M.steelDark, -0.9, 6, -5.5);                    // exhaust
  const rw = new THREE.CylinderGeometry(2.4, 2.4, 1.4, 18); rw.rotateZ(Math.PI / 2);
  const fw = new THREE.CylinderGeometry(1.25, 1.25, 0.8, 14); fw.rotateZ(Math.PI / 2);
  [-2.5, 2.5].forEach(sx => { const r = mesh(rw, M.tyre); r.position.set(sx, 2.4, 0.4); g.add(r); const f = mesh(fw, M.tyre); f.position.set(sx * 0.7, 1.25, -5.6); g.add(f); });
  if (trolley) {
    const t = new THREE.Group(); t.position.set(0, 2.4, 9.5); g.add(t);
    const bed = new THREE.Group(); bed.position.set(0, 0, 5); bed.rotation.x = tip; t.add(bed);
    const b2 = (w, h, d, m, px, py, pz) => { const o = mesh(worldBox(w, h, d), m); o.position.set(px, py, pz); bed.add(o); };
    b2(7, 0.4, 12, M.trolley, 0, 0.6, -5); b2(0.3, 2.6, 12, M.trolley, 3.4, 2.1, -5); b2(0.3, 2.6, 12, M.trolley, -3.4, 2.1, -5); b2(7, 2.6, 0.3, M.trolley, 0, 2.1, -10.9);
    b2(6.4, 2.0, 11, M.paddy, 0, 1.8, -5);
    const tw = new THREE.CylinderGeometry(1.4, 1.4, 1, 14); tw.rotateZ(Math.PI / 2);
    [-3, 3].forEach(sx => { const w = mesh(tw, M.tyre); w.position.set(sx, -1, 0); t.add(w); });
    const hitch = mesh(worldBox(0.4, 0.4, 4), M.steelDark); hitch.position.set(0, -0.6, -2); t.add(hitch);
  }
  g.position.copy(P(x, y, 0)); g.rotation.y = heading; parent.add(g); return g;
}
function cylAt(g, r, h, m, x, y, z) { const o = mesh(new THREE.CylinderGeometry(r, r, h, 8), m); o.position.set(x, y, z); g.add(o); }
// what is shown, hidden or clicked on its own: such a group is merged on its own and never into the one around it
const UNIT_FLAGS = ['info', 'back', 'backOff', 'superOff', 'option', 'optionOff', 'fronts', 'frontOrig', 'frontVar', 'mills', 'hw', 'superOnly', 'extOnly', 'ultraOff', 'ultraOnly', 'dx', 'idle'];
const isUnit = (o) => UNIT_FLAGS.some(k => o.userData[k] !== undefined && o.userData[k] !== false);
// ledges, sills and downpipes (userData.trim = the box to keep clear, in their own frame) that would run through something else in the group are taken out
function giveWay(group) {
  group.updateWorldMatrix(true, true);
  const trims = [], b = new THREE.Box3(), v = [0, 1, 2].map(() => new THREE.Vector3()), tri = new THREE.Triangle();
  group.traverse(o => { if (o.userData.trim) trims.push({ o, w: o.userData.trim.clone().applyMatrix4(o.matrixWorld), inv: o.matrixWorld.clone().invert() }); });
  if (trims.length) group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.trim || o.renderOrder) return;
    const g = o.geometry, p = g.attributes.position, ix = g.index; if (!g.boundingBox) g.computeBoundingBox();
    b.copy(g.boundingBox).applyMatrix4(o.matrixWorld); const near = trims.filter(t => !t.hit && t.w.intersectsBox(b)); if (!near.length) return;
    for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) {
      v.forEach((q, j) => q.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld)); b.setFromPoints(v);
      for (const t of near) if (!t.hit && t.w.intersectsBox(b)) { tri.a.copy(v[0]).applyMatrix4(t.inv); tri.b.copy(v[1]).applyMatrix4(t.inv); tri.c.copy(v[2]).applyMatrix4(t.inv); t.hit = t.o.userData.trim.intersectsTriangle(tri); }
    }
  });
  trims.forEach(t => { if (t.hit) t.o.parent.remove(t.o); });
}
// In the last merge all plain paints (solid, no picture) become one material: a small colour table with one cell per paint and its roughness and
// metalness, and the mesh points at its cell. So steel, trims, white paint, furniture … of one building are one draw
const PAINT = { K: 16, cells: new Map(), mat: null }; let last = false;
function paint(m, g) {
  if (!m.isMeshStandardMaterial || m.map || m.normalMap || m.roughnessMap || m.transparent || m.side || m.alphaTest || m.vertexColors || m.flatShading || m.polygonOffset || m.emissive.getHex() || Object.hasOwn(m, 'onBeforeCompile')) return m;
  const { K, cells } = PAINT, c = m.color.getHex(), key = [c, m.roughness, m.metalness].join();
  if (!PAINT.mat) {
    const t = () => { const q = new THREE.DataTexture(new Uint8Array(K * K * 4).fill(255), K, K); q.needsUpdate = true; return q; }, map = t(), rm = t(); map.colorSpace = THREE.SRGBColorSpace;
    PAINT.mat = new THREE.MeshStandardMaterial({ name: 'paint', map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 });
  }
  if (!cells.has(key)) { if (cells.size === K * K) return m; const i = cells.size * 4; cells.set(key, cells.size); PAINT.mat.map.image.data.set([c >> 16, c >> 8 & 255, c & 255], i); PAINT.mat.roughnessMap.image.data.set([255, Math.round(m.roughness * 255), Math.round(m.metalness * 255)], i); }
  const i = cells.get(key), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % K + 0.5) / K, (Math.floor(i / K) + 0.5) / K);
  return PAINT.mat;
}
// merge static meshes by material (fewer draw calls); keeps cut-away flag separate. Areas call it on their own groups, main.js once on the whole scene
export function mergeByMaterial(group, inner = false) {
  if (group.isScene) last = true;
  if (!inner) giveWay(group);
  // sub-groups with a flag or click target of their own are merged on their own first
  const subs = []; group.traverse(o => { if (o !== group && o.isGroup && isUnit(o)) subs.push(o); });
  const inSub = (o) => { for (let p = o.parent; p && p !== group; p = p.parent) if (isUnit(p)) return true; return false; };
  subs.filter(sg => !inSub(sg)).forEach(sg => mergeByMaterial(sg, true));
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), buckets = new Map(), done = [];
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.keep || o.renderOrder > 0 || o.children.length || (group.isScene && (isUnit(o) || FREE.includes(o))) || inSub(o)) return;
    let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed();
    Object.keys(g.attributes).forEach(k => { if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); });
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    let cut = !!o.userData.cut, upper = !!o.userData.upper, upper2 = !!o.userData.upper2;     // upper2 (v21): 2nd floor and above of a G+2 building
    let sup = !!o.userData.superOnly, ext = !!o.userData.extOnly, uoff = !!o.userData.ultraOff, uon = !!o.userData.ultraOnly;   // v40: land-mode flags; v48: + Ultra off / only
    let dx = o.userData.dx || '';                                                         // v61: Ultra drying-floor option ('on' / 'off')
    for (let p = o.parent; p && p !== group.parent && !dx; p = p.parent) dx = p.userData.dx || '';
    for (let p = o.parent; p && p !== group.parent; p = p.parent) { cut = cut || !!p.userData.cut; upper = upper || !!p.userData.upper; upper2 = upper2 || !!p.userData.upper2; sup = sup || !!p.userData.superOnly; ext = ext || !!p.userData.extOnly; uoff = uoff || !!p.userData.ultraOff; uon = uon || !!p.userData.ultraOnly; }
    const mat = last ? paint(o.material, g) : o.material, key = mat.uuid + (o.castShadow ? 'c' : 'n') + (cut ? 'x' : '') + (upper ? 'u' : '') + (upper2 ? '2' : '') + (sup ? 's' : '') + (ext ? 'e' : '') + (uoff ? 'o' : '') + (uon ? 'U' : '') + (dx ? 'd' + dx : '');
    if (!buckets.has(key)) buckets.set(key, { mat, cast: o.castShadow, cut, upper, upper2, sup, ext, uoff, uon, dx, geos: [] });
    buckets.get(key).geos.push(g); done.push(o);
  });
  done.forEach(o => o.parent.remove(o));
  for (const b of buckets.values()) {
    const m = new THREE.Mesh(mergeGeometries(b.geos), b.mat); m.castShadow = b.cast; m.receiveShadow = true; if (b.mat === M.decal) m.renderOrder = -1; m.userData.cut = b.cut; if (b.dx) m.userData.dx = b.dx; m.userData.upper = b.upper; m.userData.upper2 = b.upper2; if (b.sup) m.userData.superOnly = true; if (b.ext) m.userData.extOnly = true; if (b.uoff) m.userData.ultraOff = true; if (b.uon) m.userData.ultraOnly = true; group.add(m);
  }
  const empties = []; group.traverse(o => { if (o !== group && o.isGroup && o.children.length === 0) empties.push(o); });
  empties.forEach(o => o.parent.remove(o)); if (group.isScene) last = false;
  return group;
}

// ---------- interior furniture (axis-aligned, plan coords; z = floor level) ----------
export function partition(parent, a, b, z, h = 9.4, mat = M.partition) { return segBox(parent, a, b, 0.4, h, mat, z); }
export function desk(parent, x, y, z, face = 'N') {           // desk + chair; 'face' = direction the sitter looks
  const v = face === 'N' || face === 'S';
  box(parent, x - (v ? 2.5 : 1.25), y - (v ? 1.25 : 2.5), x + (v ? 2.5 : 1.25), y + (v ? 1.25 : 2.5), 0.15, M.wood, z + 2.45);
  box(parent, x - (v ? 2.3 : 1.1), y - (v ? 1.1 : 2.3), x + (v ? 2.3 : 1.1), y + (v ? 1.1 : 2.3), 2.45, M.darkMetal, z);
  const d = { N: [0, -2.4], S: [0, 2.4], E: [-2.4, 0], W: [2.4, 0] }[face];
  box(parent, x + d[0] - .8, y + d[1] - .8, x + d[0] + .8, y + d[1] + .8, 1.6, M.cushion, z);
  box(parent, x + d[0] * 1.35 - (v ? .8 : .15), y + d[1] * 1.35 - (v ? .15 : .8), x + d[0] * 1.35 + (v ? .8 : .15), y + d[1] * 1.35 + (v ? .15 : .8), 3.2, M.cushion, z);
  box(parent, x - .7, y - .1, x + .7, y + .1, 1.0, M.darkMetal, z + 2.6);                // monitor
}
export function table(parent, x1, y1, x2, y2, z, seats = true) {
  box(parent, x1, y1, x2, y2, 0.2, M.wood, z + 2.4); box(parent, x1 + 1, y1 + 1, x2 - 1, y2 - 1, 2.4, M.darkMetal, z);
  if (!seats) return;
  const along = (x2 - x1) >= (y2 - y1);
  if (along) for (let x = x1 + 1.5; x < x2 - 0.5; x += 2.6) [y1 - 1.1, y2 + 1.1].forEach(y => box(parent, x - .7, y - .7, x + .7, y + .7, 1.6, M.cushion, z));
  else for (let y = y1 + 1.5; y < y2 - 0.5; y += 2.6) [x1 - 1.1, x2 + 1.1].forEach(x => box(parent, x - .7, y - .7, x + .7, y + .7, 1.6, M.cushion, z));
}
// back: the side it leans on, 'N' 'S' 'E' 'W'. Seat cushions on a dark base, arms at the ends
export function sofa(parent, x1, y1, x2, y2, z, back = 'S') {
  const along = back === 'N' || back === 'S', L = along ? x2 - x1 : y2 - y1, n = Math.max(1, Math.round((L - 1.4) / 2.6)), w = (L - 1.4) / n, at = (a, b, c, d) => back === 'S' ? [x1 + a, y1 + c, x1 + b, y1 + d] : back === 'N' ? [x1 + a, y2 - d, x1 + b, y2 - c] : back === 'W' ? [x1 + c, y1 + a, x1 + d, y1 + b] : [x2 - d, y1 + a, x2 - c, y1 + b], D = along ? y2 - y1 : x2 - x1;
  box(parent, ...at(.2, L - .2, .2, D - .2), 0.6, M.darkMetal, z); box(parent, ...at(0, L, 0, .7), 2.3, M.cushion, z + .5); [0, L - .7].forEach(a => box(parent, ...at(a, a + .7, 0, D), 1.7, M.cushion, z + .4));
  for (let i = 0; i < n; i++) box(parent, ...at(.75 + i * w, .65 + (i + 1) * w, .7, D - .05), 0.8, M.cushion, z + .7);
}
export function bed(parent, x1, y1, x2, y2, z, head = 'S') {
  const [h, p] = head === 'S' ? [y1, 1] : [y2, -1], m = (x1 + x2) / 2, Y = (a, b) => p > 0 ? [h + a, h + b] : [h - b, h - a], row = (a, b, c, d, hh, mat, zz) => { const [q, r] = Y(c, d); box(parent, a, q, b, r, hh, mat, zz); };
  row(x1, x2, 0, .4, 3.6, M.wood, z); row(x1, x2, .4, y2 - y1, .9, M.wood, z + .3); row(x1 + .15, x2 - .15, .4, y2 - y1 - .15, .8, M.whitePaint, z + 1.2); row(x1 + .05, x2 - .05, 2.6, y2 - y1 - .05, .75, M.bedding, z + 1.35);
  [[x1 + .5, m - .25], [m + .25, x2 - .5]].forEach(([a, b]) => row(a, b, .6, 2.1, .4, M.bedding, z + 2));
}
export function counter(parent, x1, y1, x2, y2, z, h = 3, mat = M.labBench) { box(parent, x1, y1, x2, y2, h, mat, z); }

// solar panel array (one box, UVs in feet); rotX tilts the south edge down, rotZ follows a roof slope
// v37: footpath — 5 ft of tuff-tile pavers on a slab raised ≈6 in, kerb stones on the road side(s) ('N' 'S' 'E' 'W'), joints every 5 ft
export function footpath(parent, r, sides = [], info = null) {
  const g = new THREE.Group(); g.name = 'footpath'; parent.add(g);
  box(g, r.x1, r.y1, r.x2, r.y2, 0.5, M.paver, 0, false);
  const k = 0.45;
  sides.forEach(sd => {
    const b = { N: [r.x1, r.y2 - k, r.x2, r.y2], S: [r.x1, r.y1, r.x2, r.y1 + k], E: [r.x2 - k, r.y1, r.x2, r.y2], W: [r.x1, r.y1, r.x1 + k, r.y2] }[sd];
    box(g, b[0], b[1], b[2], b[3], 0.62, M.kerb, 0, false);
  });
  const alongY = (r.y2 - r.y1) > (r.x2 - r.x1);
  if (alongY) for (let y = r.y1 + 5; y < r.y2 - 1; y += 5) box(g, r.x1 + .1, y - .04, r.x2 - .1, y + .04, 0.01, M.kerb, 0.5, false);
  else for (let x = r.x1 + 5; x < r.x2 - 1; x += 5) box(g, x - .04, r.y1 + .1, x + .04, r.y2 - .1, 0.01, M.kerb, 0.5, false);
  if (info) tag(g, r, info);
  return g;
}
export const FOOTPATH_CARD = {
  name: 'Footpaths (v37)', status: 'new', size: '5 ft wide · tuff-tile pavers on a raised kerb', area: '≈775 ft of footpath (Extended Land only)', round: 39,
  notes: 'v37 (Saad): footpaths where people walk next to traffic. 5 ft wide, interlocking tuff tiles on a slab raised ≈6 in above the road, kerb stones on the road side, the street lights stand on them. (v39: the one along the drying yard was taken out again, the yard is back to full width.) (1) Mill front (Extended Land): along the main road past the lawn and the mosque (≈102 ft); the lawn is 5 ft narrower and the mosque moved 5 ft west, so its gateway opens onto the footpath. (2) The second street (Extended Land), both sides: on the houses’ side from the main road to the gate, past the guard post — the 7 houses and the guard post moved 5 ft north (their back courtyards are now ≈3 ft light-and-air gaps; car porch, lawn and house unchanged); on the farms’ side from the main road to the gate, taken from the gravel path in front of the greenhouses (12 → 9 ft). (3) Solar farm (Extended Land): along the main road from the top of the solar farm to the turning circle (≈240 ft); its fence moved 1.6 ft in, no panels lost.',
  finance: { rows: [['Build cost', 'Rs 0.12–0.19 cr'], ['— inside the compound: mill front 102 ft ≈510 sq ft', 'Rs 0.015–0.025 cr'], ['— land behind: second street both sides ≈435 ft + solar farm edge ≈240 ft ≈3,380 sq ft', 'Rs 0.1–0.16 cr'], ['Rates', 'tuff tiles on sand + slab Rs 180–300 per sq ft · kerb stones Rs 500–800 per ft']], note: 'Planning estimate at Dec 2026 prices (±40 % until quotations).' },
};

export function solarArray(parent, cx, cy, z, len, depth, rotX = 0, rotZ = 0) {
  const g = new THREE.BoxGeometry(len, 0.25, depth), uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len, uv.getY(k) * depth);
  const o = new THREE.Mesh(g, M.solar); o.position.copy(P(cx, cy, z)); o.rotation.set(rotX, 0, rotZ); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}

// rows of panels low over a flat roof (one big tilted sheet would sink into it). roof = its height
export function solarRows(parent, x1, y1, x2, y2, roof) {
  const n = Math.max(1, Math.round((y2 - y1) / 12)), p = (y2 - y1) / n; for (let i = 0; i < n; i++) solarArray(parent, (x1 + x2) / 2, y1 + (i + .5) * p, roof + 0.5 + p * .075, x2 - x1, p * .75, 0.2, 0);
}
// what lies on a flat canopy, seen from above: ribbed sheets inside a dark gutter
export function canopyTop(parent, x1, y1, x2, y2, z) { box(parent, x1 + .5, y1 + .5, x2 - .5, y2 - .5, 0.06, M.steelDark, z, false); box(parent, x1 + 1.3, y1 + 1.3, x2 - 1.3, y2 - 1.3, 0.16, M.roof, z, false); }

// instanced plants: list of [x, y, z, sx, sy, sz, hexColor]; shape: 'ball' | 'cone' | 'box'
export function plants(parent, list, shape = 'ball') {
  if (!list.length) return;
  const geo = shape === 'cone' ? new THREE.ConeGeometry(1, 1, 6) : shape === 'box' ? new THREE.BoxGeometry(1, 1, 1) : new THREE.IcosahedronGeometry(1, 0);
  if (shape === 'cone' || shape === 'box') geo.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(geo, M.plant, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  list.forEach(([x, y, z, sx, sy, sz, col], i) => { m.compose(p.set(x, z, -y), q, s.set(sx, sy, sz)); im.setMatrixAt(i, m); im.setColorAt(i, c.set(col)); });
  im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}

// a named crop on four rows, L ft long: a tile of the catalogue, its height and tint, and what tells the crop apart (fruit, heads, thin leaves) as small shapes.
// [tile, height, tint, [shape, colour, how many per row and 10 ft, height over the ground, across, high, off the row]]
const CROPS = {
  cabbage: ['cabbage', 1], tomato: ['tomato', 1], okra: ['okra', 1], beans: ['okra', 1.25, 0xe2f0c4, ['cone', '#a9bf62', 9, 2.4, .07, .9, .55]],
  cauliflower: ['cabbage', .9, 0xe4efda, ['ball', '#ece2bd', 6, 1, .31, .25, .04]], lettuce: ['cabbage', .62, 0xe2ff9a],
  spinach: ['seedlings', 1.15, 0xa9c98e], coriander: ['seedlings', .9, 0xd8f58e], mint: ['seedlings', .75, 0x9fdcae], methi: ['seedlings', 1, 0xc6dc9a, ['ball', '#eef0d2', 9, 1.2, .07, .07, .2]],
  saag: ['seedlings', 1.9, 0xa4cc86, ['ball', '#f0cf34', 14, 1.7, .1, .08, .25]], ginger: ['seedlings', 2.5, 0xd0e58a], turmeric: ['seedlings', 2.1, 0xb4de90, ['ball', '#f2efe0', 5, 1.3, .14, .22, .1]],
  carrot: ['seedlings', .95, 0xc2ee8a, ['cone', '#e8842c', 12, .5, .1, .16, .05]], onion: ['', 1, 0, ['cone', '#7fa866', 22, .5, .07, 1.15, .16], ['ball', '#b5688a', 11, .56, .13, .1, .05]],
  chilli: ['tomato', .5, 0xdaf0c0, ['cone', '#c9281c', 16, 1.1, .07, .42, .5]], aubergine: ['okra', .62, 0xcfdcc8, ['ball', '#4b2560', 9, 1.3, .15, .27, .5]], capsicum: ['tomato', .6, 0xe0f5c8, ['ball', '#d9a21c', 8, 1.2, .19, .21, .5], ['ball', '#4f9a35', 5, 1, .19, .21, .5]],
  cucumber: ['okra', .75, 0xd8f0c0, ['ball', '#6fa84a', 9, 1.3, .11, .42, .5]], strawberry: ['seedlings', .8, 0xa8d08a, ['ball', '#d42f34', 18, .82, .1, .12, .3]],
};
// (x, y): the middle; k: how much the rows are spread (1 = 2.5 ft apart); flat: rows run east-west; fruit collects the small shapes of many calls for fruits()
export function crop(parent, name, x, y, z, L, fruit, { k = 1, up = 1, flat = false, turn = 0, rows = [-3.75, -1.25, 1.25, 3.75], seed = 1 } = {}) {
  const [tile, h, tint, ...more] = CROPS[name];
  // the height stretches the soil too: its ridges stay level with the beds
  if (tile) place(parent, 'vegetables', x, y, z + Math.min(.2, .52 * (1 - h * up)), { variant: tile, seed: 1, heading: (flat ? Math.PI / 2 : 0) + turn * Math.PI, scale: [k, h * up, L / 10], ...(tint && { tint }) });
  more.forEach(([shape, col, per, at, w, high, off], j) => rows.forEach((r, i) => { const n = Math.round(per * L / 10); for (let q = 0; q < n; q++) {
    const a = ((q + .5) / n - .5) * L, s = spot(x + q, y + i * 7 + j, seed) - .5, t = spot(x + i * 3, y + q, seed + 5) - .5, u = r * k + s * 2 * off, zz = z + .12 + (at - .12) * up * (1 + t * .5);
    fruit[shape].push([flat ? x + a + t * .4 : x + u, flat ? y + u : y + a + t * .4, zz, w, high, w, col]);
  } }));
}
export const fruits = () => ({ ball: [], cone: [] });
export const pick = (parent, f) => { plants(parent, f.ball, 'ball'); plants(parent, f.cone, 'cone'); };

// rooftop water tank on a small steel stand (typical Punjab roof)
function _old_waterTank(parent, x, y, roofH, color = 0x1e1f22) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  box(parent, x - 2.6, y - 2.6, x + 2.6, y + 2.6, 0.4, M.steelDark, roofH + 2);
  [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]].forEach(([a, b]) => box(parent, x + a - .15, y + b - .15, x + a + .15, y + b + .15, 2, M.steelDark, roofH));
  const t = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 4.6, 18), m); t.position.copy(P(x, y, roofH + 4.7)); t.castShadow = true; parent.add(t);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(2.3, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2), m); lid.scale.y = 0.35; lid.position.copy(P(x, y, roofH + 7)); parent.add(lid);
}
function _old_acUnit(parent, x, y, roofH) { box(parent, x - 1.6, y - 0.7, x + 1.6, y + 0.7, 2.2, M.whitePaint, roofH); }

// instanced trees: list of [x, y, scale, kind] kind 0 = round (shisham/neem), 1 = tall (eucalyptus), 2 = palm-ish small
function _old_trees(parent, list, seed = 9) {
  const r = rng(seed), n = list.length;
  const trunkG = new THREE.CylinderGeometry(0.6, 0.9, 1, 6); trunkG.translate(0, 0.5, 0);
  const roundG = new THREE.IcosahedronGeometry(1, 1), tallG = new THREE.ConeGeometry(1, 1, 7);
  const trunks = new THREE.InstancedMesh(trunkG, M.trunk, n);
  const rounds = new THREE.InstancedMesh(roundG, M.leaf, n), talls = new THREE.InstancedMesh(tallG, M.leaf, n);
  [trunks, rounds, talls].forEach(o => { o.castShadow = true; o.receiveShadow = true; });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let ri = 0, ti = 0;
  list.forEach(([x, y, sc = 1, kind = 0], i) => {
    sc *= 0.8 + r() * 0.4;
    const th = kind === 1 ? 26 * sc : 9 * sc;
    m.compose(p.set(x, 0, -y), q.identity(), s.set(sc, th, sc)); trunks.setMatrixAt(i, m);
    c.setHSL(0.24 + r() * 0.06, 0.3 + r() * 0.12, 0.13 + r() * 0.05);
    if (kind === 1) { m.compose(p.set(x, th * 0.55, -y), q, s.set(5 * sc, 30 * sc, 5 * sc)); talls.setMatrixAt(ti, m); talls.setColorAt(ti++, c); }
    else { m.compose(p.set(x, th + 6 * sc, -y), q.setFromEuler(new THREE.Euler(0, r() * 6, 0)), s.set(11 * sc, 8 * sc, 11 * sc)); rounds.setMatrixAt(ri, m); rounds.setColorAt(ri++, c); }
  });
  rounds.count = ri; talls.count = ti;
  parent.add(trunks, rounds, talls);
}
