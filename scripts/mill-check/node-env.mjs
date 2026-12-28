// Lets Node load the compound's browser modules: finds a three package already on this Mac and fakes the canvas.
// Set THREE_DIR to use another copy (the page itself runs 0.170 from the CDN).
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
export const THREE_DIR = process.env.THREE_DIR || '/Users/saadahmed/Desktop/experiments/bullet-train-doc/node_modules/three';
registerHooks({ resolve(spec, ctx, next) {
  if (spec === 'three') return { url: pathToFileURL(THREE_DIR + '/build/three.module.js').href, shortCircuit: true, format: 'module' };
  if (spec.startsWith('three/addons/')) return { url: pathToFileURL(THREE_DIR + '/examples/jsm/' + spec.slice(13)).href, shortCircuit: true, format: 'module' };
  return next(spec, ctx);
}, load(url, ctx, next) { return next(url, /\/src\/hidden\/designs\/.*\.js$/.test(url) ? { ...ctx, format: 'module' } : ctx); } });
const data = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' ? (x, y, w, h) => data(w, h) : k === 'createImageData' ? (w, h) => data(w || 2, h || 2)
  : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}, set: (t, k, v) => (t[k] = v, true) });
const el = () => ({ style: {}, classList: { add() {}, toggle() {} }, width: 300, height: 150, getContext: () => ctx, appendChild() {}, setAttribute() {}, addEventListener() {} });
globalThis.ImageData = class { constructor(d, w, h) { Object.assign(this, { data: d, width: w, height: h }); } };
globalThis.document = { createElement: el, createElementNS: el, getElementById: () => null, querySelectorAll: () => [] };
