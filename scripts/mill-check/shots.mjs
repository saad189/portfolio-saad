// Pictures of the compound: every land, front option, mill front, highway option, cut-away and a few eye-level views.
//   lockf -k <render.lock> node scripts/mill-check/shots.mjs <folder> [name filter, a regular expression] [high|medium|low]
import { open } from './browser.mjs';
const [out, only = '.', q = ''] = process.argv.slice(2); if (!out) throw new Error('give the folder for the pictures');
const s = await open({ q });
try {
  await s.p.addStyleTag({ content: '#hint,#needle,#hud,#hudShow,#info{display:none!important}' });
  const want = (n) => new RegExp(only).test(n);
  const shot = async (name, prep, where, back) => {                                      // where: a view name, or [camera, target] in world feet (x, height, -y)
    // the menus fly the camera, and a view resets the cut-away
    if (!want(name)) return; if (typeof where === 'string') await s.view(where); await prep?.(); if (typeof where === 'string') { if (!/^cut/.test(name)) await s.view(where); } else { await s.p.waitForTimeout(1500); await s.cam(...where); } await s.calm(); await s.p.screenshot({ path: `${out}/${name}.png` }); console.log(name); await back?.();
  };
  const cut = (n) => () => s.p.evaluate(n => document.querySelector(`[data-cut="${n}"]`).click(), n), land = (k) => () => s.land(k);
  for (const k of ['current', 'extended', 'super', 'ultra', 'superultra']) { await shot('land-' + k, land(k), 'overview'); await shot('top-' + k, land(k), 'top'); }
  for (const k of ['ultra', 'superultra']) await shot(`land-${k}-dry`, async () => { await s.land(k); await s.sel('drySel', 1); }, 'overview', () => s.sel('drySel', 0));
  for (let i = 1; i <= 7; i++) await shot('highway-' + i, async () => { await s.land('ultra'); await s.sel('frontSel', i); }, [[262, 170, -800], [262, 0, -510]], () => s.sel('frontSel', 0));
  await s.land('current');
  for (let i = 0; i <= 6; i++) await shot('front-' + i, () => s.sel('frontSel', i), [[60, 150, -700], [100, 0, -470]], () => s.sel('frontSel', 0));
  for (let i = 0; i <= 2; i++) await shot('mill-front-' + i, () => s.sel('millSel', i), [[60, 150, -640], [100, 0, -420]], () => s.sel('millSel', 0));
  for (let i = 1; i <= 3; i++) await shot('cut-' + i, cut(i), 'overview', cut(0));
  await shot('eye-road', null, 'gate'); await shot('eye-yard', null, [[222, 6, -470], [215, 8, -250]]); await shot('farmer', null, 'farmer');
} finally { await s.b.close(); }
