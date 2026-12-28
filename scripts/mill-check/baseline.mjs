// Draw calls, triangles and frame times per land against the plan's budget. Times look.render() at the level's own pixel ratio.
//   lockf -k <render.lock> node scripts/mill-check/baseline.mjs [high|medium|low] [land,land]
import { open } from './browser.mjs';
const q = process.argv[2] || 'medium', lands = (process.argv[3] || 'current,extended,super,ultra,superultra').split(',');
const s = await open({ dpr: 2, q }), rows = {};
try {
  console.log(q, 'ready after', s.ready, 'ms,', await s.p.evaluate(() => Math.round(performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0) / 1024)), 'KB');
  for (const k of lands) for (const eye of [false, true]) {
    await s.land(k); if (eye) await s.cam([222, 6, -470], [215, 8, -250]); else await s.view('overview'); await s.calm();
    rows[k + (eye ? ' eye' : '')] = await s.p.evaluate(() => {
      const R = __renderer, I = R.info, gl = R.getContext(), px = new Uint8Array(4), one = (sh) => { __look.render(sh); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      const count = (sh) => { I.autoReset = false; I.reset(); __look.render(sh); const r = [I.render.calls, I.render.triangles]; I.autoReset = true; return r; }, time = (sh) => { one(sh); one(sh); const t = performance.now(); for (let i = 0; i < 25; i++) one(sh); return +((performance.now() - t) / 25).toFixed(1); };
      const m = count(false), a = count(true), st = __props.stats;
      return { 'main calls': m[0], 'main tris': m[1], 'shadow calls': a[0] - m[0], 'shadow tris': a[1] - m[1], 'ms still': time(false), 'ms with shadows': time(true), props: st.drawn, close: st.close, 'pixel ratio': R.getPixelRatio(), geometries: I.memory.geometries, textures: I.memory.textures };
    });
  }
  console.table(rows);
} finally { await s.b.close(); }
