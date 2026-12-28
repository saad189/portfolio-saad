// Movement check in the page: every land (and highway options 1, 3 and 5), many moments. Exit code 1 when something drives or walks through a thing, backwards, or jumps.
import { open } from './browser.mjs';
const s = await open({ q: 'medium' }); let bad = 0;
try {
  const run = (name) => s.p.evaluate((name) => {
    const { cars, folk, drive, walk } = __motion.test, V = __camera.position.constructor, out = new Map(), say = (k, t) => { if (!out.has(k)) out.set(k, t); };
    const flat = /grass|wheat|vegetables|paddyheap|gate|weighbridge|mosque|shed|shop|house/, tree = /lamp|shisham|eucalyptus|palm/, vis = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const quad = (e, pad, r) => { e.p.updateWorldMatrix(true, false); const b = e.p.geometry.boundingBox || (e.p.geometry.computeBoundingBox(), e.p.geometry.boundingBox), k = r ? [[-r, -r], [r, -r], [r, r], [-r, r]] : [[b.min.x - pad, b.min.z - pad], [b.max.x + pad, b.min.z - pad], [b.max.x + pad, b.max.z + pad], [b.min.x - pad, b.max.z + pad]]; return k.map(([x, z]) => new V(x, 1, z).applyMatrix4(e.p.matrixWorld)); };
    const apart = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1].x - P[i].x, nz = P[i + 1].z - P[i].z, d = Q => Q.map(p => p.x * nx + p.z * nz), a = d(A), b = d(B); if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return true; } return false; };
    const all = __props.entries.filter(e => vis(e.p) && e.ok && !flat.test(e.model)), still = all.filter(e => !e.mover).map(e => ({ e, q: quad(e, 0, tree.test(e.model) ? .8 : 0), c: e.c.clone(), r: e.r }));
    const live = [...cars, ...folk].filter(m => vis(m.p) && m.p.userData.entry.ok), hold = live.map(m => [m, m.p.position.clone(), m.p.rotation.y, m.p.scale.clone()]);
    let gap = 1e9, vmin = 1e9, vmax = 0, near = 1e9, n = 0, turn = 0; const dt = .1, was = new Map();
    for (let t = 0; t < 400; t += dt) {
      for (const m of live) {
        const car = cars.includes(m); car ? drive(m, t) : walk(m, t); const e = m.p.userData.entry, p = m.p.position, id = e.key + ' ' + m.r.a, w = was.get(m);
        if (w) { const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz), v = d / dt, h = m.p.rotation.y, f = -(dx * Math.sin(h) + dz * Math.cos(h)), da = Math.abs(m.p.rotation.y - w.h); 
          if (car) { if (v < 200) { vmin = Math.min(vmin, v); vmax = Math.max(vmax, v); } else if (Math.max(m.p.scale.x, w.s) > .05) say(id + 'pop', `${id} jumps at size ${m.p.scale.x}`); if (Math.abs(m.p.scale.x - w.s) > .05) say(id + 'grow', id + ' grows fast'); }
          else { if (v > 5) say(id + 'v', `${id} runs at ${v}`); if (da > .01 && da < 6 && d > .02) say(id + 'spin', `${id} turns while it walks ${d}`); if (da < 6) turn = Math.max(turn, da / dt); }
          if (v < 200 && d > 1e-4 && f / d < .999) say(id + 'back', `${id} moves ${(f / d).toFixed(2)} against where it looks at ${t.toFixed(1)}`); if (Math.abs(p.y - w.y) > 1e-6) say(id + 'y', id + ' changes height'); }
        was.set(m, { x: p.x, z: p.z, y: p.y, h: m.p.rotation.y, s: m.p.scale.x });
      }
      if (Math.round(t / dt) % 3) continue;                              // things in the way: every 0.3 s (13 ft of road)
      const qs = live.map(m => ({ m, e: m.p.userData.entry, q: quad(m.p.userData.entry, cars.includes(m) ? 1 : -.1, cars.includes(m) ? 0 : .55), c: new V().setFromMatrixPosition(m.p.matrixWorld) })); n++;
      qs.forEach((a, i) => { const hit = (b) => { if (a.c.distanceTo(b.c) < a.e.r + b.e.r + 2 && Math.abs(a.c.y - b.c.y) < 6 && !apart(a.q, b.q)) say(a.e.key + b.e.key + a.m.r.a, `${a.e.key} (${a.m.r.a}) goes through ${b.e.key} at ${b.c.x.toFixed(0)},${(-b.c.z).toFixed(0)}, moment ${t.toFixed(1)}`); };
        still.forEach(hit); qs.slice(i + 1).forEach(b => { hit(b); if (!cars.includes(a.m) && !cars.includes(b.m)) near = Math.min(near, a.c.distanceTo(b.c)); if (cars.includes(a.m) && cars.includes(b.m) && a.m.r.a[0] === b.m.r.a[0]) { gap = Math.min(gap, a.c.distanceTo(b.c)); } }); });
    }
    hold.forEach(([m, p, r, k]) => { m.p.position.copy(p); m.p.rotation.y = r; m.p.scale.copy(k); m.p.updateWorldMatrix(true, false); });
    return { name, cars: live.filter(m => cars.includes(m)).length, folk: live.filter(m => folk.includes(m)).length, 'things near': still.length, moments: n, 'least gap in a lane ft': Math.round(gap), 'speed ft/s': vmin.toFixed(1) + '-' + vmax.toFixed(1), 'people closest ft': +near.toFixed(1), 'fastest turn rad/s': +turn.toFixed(1), bad: [...out.values()] };
  }, name);
  const rows = [], add = async (n) => { await s.calm(); const r = await run(n); r.bad.forEach(b => { bad++; console.log('  FAULT', n, b); }); r.bad = r.bad.length; rows.push(r); };
  for (const l of ['current', 'extended', 'super', 'ultra', 'superultra']) { await s.land(l); await s.p.waitForTimeout(1600); await add(l); if (l === 'ultra') { for (const o of [1, 3, 5]) { await s.sel('frontSel', o); await s.p.waitForTimeout(1600); await add('ultra highway ' + o); } await s.sel('frontSel', 0); } }
  await s.land('superultra'); await s.sel('drySel', 1); await s.p.waitForTimeout(1600); await add('superultra dry');
  console.table(rows); console.log('page errors', s.errors.length);
} finally { await s.b.close(); } process.exit(bad ? 1 : 0);
