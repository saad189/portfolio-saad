// Opens the served compound in headless Chromium with the graphics card on. Run every script that uses it through the render lock: one browser at a time.
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR || '/Users/saadahmed/.npm/_npx/e41f203b7505f1fb/node_modules/')('playwright');
export const URL0 = process.env.MILL_URL || 'http://127.0.0.1:4391/hidden/designs/mill-area/';
export async function open({ w = 1440, h = 900, dpr = 1, q = '' } = {}) {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/Users/saadahmed/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell', args: ['--use-angle=metal', '--enable-gpu'] });
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }), p = await c.newPage(), errors = [];
  p.on('pageerror', e => { errors.push(e.message); console.log('PAGE ERROR', e.message); }); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) { errors.push(m.text()); console.log('CONSOLE', m.text()); } });
  const t = Date.now(); try { await p.goto(URL0 + (q && '?q=' + q)); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); } catch (e) { await b.close(); throw e; }
  const land = async k => { await p.evaluate(k => document.querySelector(`[data-land=${k}]`).click(), k); }, sel = (id, v) => p.evaluate(([i, v]) => { const s = document.getElementById(i); s.value = v; s.dispatchEvent(new Event('change')); }, [id, String(v)]);
  const view = v => p.evaluate(v => window.__view(v, true), v), cam = (a, t) => p.evaluate(([a, t]) => window.__cam(a, t), [a, t]);
  const calm = async () => { await p.waitForTimeout(250); await p.waitForFunction('!window.__props.busy'); await p.waitForTimeout(150); };   // close versions built, shadows drawn
  return { b, p, errors, land, sel, view, cam, calm, ready: Date.now() - t };
}
