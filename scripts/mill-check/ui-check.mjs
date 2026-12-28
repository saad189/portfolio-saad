// Clicks a prop of each kind in the browser and checks card, selection box, Colour by status, quality levels and the window.__ hooks.
//   lockf -k <render.lock> node scripts/mill-check/ui-check.mjs <folder for pictures>
import assert from 'node:assert/strict'; import { open } from './browser.mjs';
const out = process.argv[2]; if (!out) throw new Error('give the folder for the pictures');
let s = await open({ q: 'medium' });
try {
  const hooks = ['__view', '__card', '__scene', '__camera', '__controls', '__cam', '__renderer', '__props', '__look', '__level'];
  assert.deepEqual(await s.p.evaluate(h => h.filter(k => window[k] === undefined), hooks), [], 'window hooks missing');
  // look at one marker with a card above it, free of anything in front, and click its middle
  for (const model of ['truck', 'car', 'tractor', 'watertank', 'acunit']) {
    const spot = await s.p.evaluate(async (model) => {
      const { Raycaster } = await import('three');
      const V = __camera.position.constructor, up = (o) => { while (o && !o.userData.info) o = o.parent; return o; }, seen = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
      for (const e of __props.entries.filter(e => e.model === model && seen(e.p) && up(e.p))) {
        const c = e.c.clone(); __cam([c.x + 40, c.y + 45, c.z + 40], c.toArray()); await new Promise(r => setTimeout(r, 120)); __camera.updateMatrixWorld();
        const far = __camera.position.distanceTo(c), ray = new Raycaster(__camera.position, c.clone().sub(__camera.position).normalize(), 0, far - 9); if (ray.intersectObject(__scene, true).some(h => h.object.isMesh && !h.object.isInstancedMesh && seen(h.object))) continue;   // a roof in front
        const v = c.clone().project(__camera), r = __renderer.domElement.getBoundingClientRect(), x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height; if (document.elementFromPoint(x, y)?.closest('#hud,#info,button')) continue;
        return { x, y, want: up(e.p).userData.info.name, c: c.toArray() };
      }
      return null;
    }, model);
    if (!spot) { console.log(`${model}: none with a card in this land`); continue; }
    await s.calm(); await s.p.mouse.click(spot.x, spot.y); await s.p.waitForTimeout(250);
    const got = await s.p.evaluate(() => { const i = document.getElementById('info'), b = __scene.children.find(o => o.type === 'BoxHelper'); if (!b) return { open: !i.hidden, text: i.innerText }; b.geometry.computeBoundingBox(); const q = b.geometry.boundingBox; return { open: !i.hidden, text: i.innerText, size: q.max.clone().sub(q.min).toArray().map(n => +n.toFixed(1)), min: q.min.toArray(), max: q.max.toArray() }; });
    const inBox = got.min && spot.c.every((n, i) => n > got.min[i] - 0.5 && n < got.max[i] + 0.5);
    console.log(`${model}: "${spot.want}", box ${got.size}`); assert(got.open && got.text.includes(spot.want), `${model}: wrong card: ${got.text.slice(0, 120)}`); assert(inBox, `${model}: selection box is elsewhere`);
    if (model === 'truck') await s.p.screenshot({ path: `${out}/ui-select.png` });
  }
  await s.view('overview'); await s.p.click('[data-toggle=status]'); await s.calm(); await s.p.screenshot({ path: `${out}/ui-status.png` }); await s.p.click('[data-toggle=status]');
  // stains keep their look in Colour by status; a lost and restored drawing context comes back with its shadows
  assert.equal(await s.p.evaluate(async () => { const L = await import('./js/lib.js'), o = L.decal(L.PICK[0], 100, 300, 20, 20, 'oil'), b = document.querySelector('[data-toggle=status]'); b.click(); const kept = o.material === L.M.decal; b.click(); o.removeFromParent(); return kept; }), true, 'stains in Colour by status');
  const light = () => s.p.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); const R = __renderer.domElement, c = new OffscreenCanvas(R.width, R.height).getContext('2d', { willReadFrequently: true }); c.drawImage(R, 0, 0); const d = c.getImageData(0, 0, R.width, R.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2]; return n / d.length * 4 / 3; });
  const full = await light(); await s.p.evaluate(async () => { const x = __renderer.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise(r => setTimeout(r, 400)); x.restoreContext(); await new Promise(r => setTimeout(r, 1500)); }); const back = await light();
  console.log('mean brightness before and after a lost drawing context:', full.toFixed(1), back.toFixed(1)); assert(Math.abs(full - back) < 1, 'the picture changed after a lost drawing context'); s.errors.splice(0, s.errors.length, ...s.errors.filter(e => !/context/i.test(e)));
  // how light the trees are at the overview: the acceptance figure for the new light (js/look.js). Not a pass or fail until then
  console.log('trees at the overview, 0-255:', await s.p.evaluate(async () => {
    const R = __renderer.domElement, c = new OffscreenCanvas(R.width, R.height).getContext('2d', { willReadFrequently: true }), grab = async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); c.drawImage(R, 0, 0); return c.getImageData(0, 0, R.width, R.height).data; };
    const m = __props.group.children.filter(o => /shisham|euca/.test(o.name) && o.visible), was = m.map(o => o.material), A = await grab(); m.forEach(o => { o.material = o.material.clone(); o.material.colorWrite = o.material.depthWrite = false; }); const B = await grab(); m.forEach((o, i) => { o.material = was[i]; });   // the shadows stay
    const L = []; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) L.push(.2126 * A[i] + .7152 * A[i + 1] + .0722 * A[i + 2]); L.sort((a, b) => a - b);
    return { 'darkest tenth': Math.round(L[L.length / 10 | 0]), median: Math.round(L[L.length >> 1]), 'under 30': Math.round(L.filter(v => v < 30).length / L.length * 100) + ' %' };
  }));
  await s.p.selectOption('#qualSel', 'low'); await s.p.waitForFunction('window.__level === "low" && window.__ready', null, { timeout: 60000 });
  assert.deepEqual(await s.p.evaluate(() => [__renderer.getPixelRatio(), localStorage.getItem('gx3d.quality'), document.getElementById('qualSel').value]), [1, 'low', 'low'], 'Low from the menu'); await s.view('overview'); await s.calm(); await s.p.screenshot({ path: `${out}/ui-low.png` });
  const u = new URL(s.p.url()); u.search = ''; await s.p.goto(u.href); await s.p.waitForFunction('window.__ready', null, { timeout: 60000 }); assert.equal(await s.p.evaluate('__level'), 'low', 'saved choice');
  console.log('download by kind (KB as sent):', await s.p.evaluate(() => { const t = {}; performance.getEntriesByType('resource').forEach(r => { const h = new URL(r.name).pathname.replace(/.*(models|areas|js|jsm|build)\/.*/, '$1'); t[h] = (t[h] || 0) + r.encodedBodySize / 1024; }); return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v)])); }));
  assert.deepEqual(s.errors, [], 'page errors'); console.log('ok, no page errors');
} finally { await s.b.close(); }
